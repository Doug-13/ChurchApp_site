import { auth } from "./firebase";
import { API_URL } from "./config";

// O Render pode levar quase um minuto para acordar o servidor.
const TIMEOUT_MS = 90_000;

export class ApiError extends Error {
  constructor(message, status) {
    super(message);
    this.status = status;
  }
}

function readMessage(data, status) {
  const msg = data?.message ?? data?.error;
  // Rota que ainda não existe no servidor publicado.
  if (status === 404 && /^Cannot [A-Z]+ \//.test(msg)) return "Esta função depende da próxima atualização do servidor.";
  if (Array.isArray(msg)) return msg.join(" ");
  if (msg && status < 500) return String(msg);
  if (status === 401) return "Sua sessão expirou. Entre novamente.";
  if (status === 429) return "Muitas ações em pouco tempo. Aguarde um minuto e tente de novo.";
  return "O servidor não conseguiu concluir a ação. Tente novamente.";
}

export async function api(path, { method = "GET", body, query } = {}) {
  const user = auth.currentUser;
  if (!user) throw new ApiError("Sua sessão expirou. Entre novamente.", 401);

  const params = new URLSearchParams();
  for (const [k, v] of Object.entries(query || {})) if (v != null && v !== "") params.set(k, v);
  const url = `${API_URL}${path}${params.size ? `?${params}` : ""}`;
  const isForm = body instanceof FormData;

  let res;
  try {
    const token = await user.getIdToken();
    res = await fetch(url, {
      method,
      headers: {
        Accept: "application/json",
        Authorization: `Bearer ${token}`,
        ...(body && !isForm ? { "Content-Type": "application/json" } : {}),
      },
      body: isForm ? body : body ? JSON.stringify(body) : undefined,
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
  } catch {
    throw new ApiError("Não foi possível falar com o servidor. Verifique sua internet e tente novamente.", 0);
  }

  const text = await res.text();
  let data = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = null;
  }
  if (!res.ok) throw new ApiError(readMessage(data, res.status), res.status);
  return data;
}

const IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];

export async function uploadImage(file) {
  if (!IMAGE_TYPES.includes(file.type)) throw new ApiError("Use uma imagem JPG, PNG ou WEBP.", 400);
  if (file.size > 10 * 1024 * 1024) throw new ApiError("A imagem precisa ter até 10 MB.", 400);
  const form = new FormData();
  form.append("file", file);
  const { url } = await api("/files/upload", { method: "POST", body: form });
  return url;
}

// A listagem de ministérios é paginada (até 50 por página).
export async function fetchMinistries(churchId) {
  const all = new Map();
  let cursor = null;
  do {
    const page = await api(`/churches/${churchId}/ministries`, { query: { take: 50, cursor } });
    for (const m of page.items) all.set(m.id, m);
    cursor = page.nextCursor;
  } while (cursor);
  return [...all.values()].sort((a, b) => a.name.localeCompare(b.name, "pt-BR"));
}

export const fetchMembers = () => api("/users/members");
