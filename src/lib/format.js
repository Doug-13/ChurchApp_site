const pad = (n) => String(n).padStart(2, "0");

// Datas "de calendário" (AAAA-MM-DD) são tratadas sem fuso, para não mudarem de dia.
export const toISODate = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const todayISO = () => toISODate(new Date());

export function parseLabel(label, time) {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(label || "");
  if (!m) return null;
  const [h, min] = /^\d{2}:\d{2}$/.test(time || "") ? time.split(":").map(Number) : [23, 59];
  return new Date(+m[1], +m[2] - 1, +m[3], h, min);
}

export function formatDate(label, opts = { day: "2-digit", month: "short", year: "numeric" }) {
  const d = parseLabel(label);
  return d ? d.toLocaleDateString("pt-BR", opts) : label || "";
}

export const formatInstant = (iso) =>
  iso ? new Date(iso).toLocaleDateString("pt-BR", { day: "2-digit", month: "short", year: "numeric" }) : "";

export const formatNumber = (n) => Number(n || 0).toLocaleString("pt-BR");

export function eventWhen(ev) {
  const day = formatDate(ev.dateLabel, { weekday: "short", day: "2-digit", month: "short" });
  return ev.timeLabel ? `${day} às ${ev.timeLabel}` : day;
}

export const isPastEvent = (ev) => {
  const d = parseLabel(ev.dateLabel, ev.timeLabel);
  return !!d && d < new Date();
};

// Aniversário vem como instante em UTC: usa o dia UTC.
export function birthdayParts(iso) {
  if (!iso) return null;
  const d = new Date(iso);
  if (Number.isNaN(+d)) return null;
  return { day: d.getUTCDate(), month: d.getUTCMonth() + 1, year: d.getUTCFullYear() };
}

export const normalize = (s) =>
  String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

export const matches = (q, ...fields) => {
  const term = normalize(q).trim();
  return !term || fields.some((f) => normalize(f).includes(term));
};

export const dedupeById = (list) => [...new Map((list || []).map((x) => [String(x.id), x])).values()];

export const MONTHS = ["Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho", "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"];

export function whatsappLink(phone) {
  const d = String(phone || "").replace(/\D/g, "");
  if (d.length < 10) return null;
  return `https://wa.me/${d.length <= 11 ? `55${d}` : d}`;
}

function csvCell(value) {
  let s = String(value ?? "");
  // Evita que o Excel execute como fórmula um texto digitado por um membro.
  if (/^[=@\t\r]/.test(s) || (/^[+-]/.test(s) && !/^[+-][\d\s().-]+$/.test(s))) s = `'${s}`;
  return `"${s.replace(/"/g, '""')}"`;
}

// Ponto e vírgula e BOM: é o que o Excel em português abre direto.
export function downloadCSV(filename, header, rows) {
  const text = "\ufeff" + [header, ...rows].map((r) => r.map(csvCell).join(";")).join("\r\n");
  const url = URL.createObjectURL(new Blob([text], { type: "text/csv;charset=utf-8" }));
  const a = Object.assign(document.createElement("a"), { href: url, download: filename });
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
