// Idiomas do painel, como no app: português (original), inglês, espanhol e alemão.
// A chave é o próprio texto em português; as traduções ficam em ./locales.
// O dicionário é carregado antes das telas (main.jsx) e a troca de idioma recarrega
// a página, por isso as constantes dos módulos podem usar tr() direto.
export const LANGUAGES = [["pt", "Português"], ["en", "English"], ["es", "Español"], ["de", "Deutsch"]];

const KEY = "churchapp-language"; // system | pt | en | es | de
// en-GB mantém dia/mês/ano, como no app.
const TAGS = { pt: "pt-BR", en: "en-GB", es: "es", de: "de-DE" };
const LOADERS = { en: () => import("./locales/en"), es: () => import("./locales/es"), de: () => import("./locales/de") };

const saved = localStorage.getItem(KEY);
export const languageMode = TAGS[saved] ? saved : "system";
const browser = String(navigator.language || "pt").toLowerCase().split("-")[0];
// Navegador em outro idioma abre em inglês.
export let language = TAGS[languageMode] ? languageMode : TAGS[browser] ? browser : "en";
export let localeTag = TAGS[language];
let dict = {};

export async function loadLanguage() {
  if (LOADERS[language]) {
    try {
      dict = (await LOADERS[language]()).default;
    } catch {
      language = "pt";
      localeTag = TAGS.pt;
    }
  }
  document.documentElement.lang = localeTag;
  document.title = `ChurchApp | ${tr("Painel do administrador")}`;
}

export function setLanguage(mode) {
  localStorage.setItem(KEY, mode);
  window.location.reload();
}

export function tr(text, ...args) {
  if (typeof text !== "string") return text;
  const found = Object.hasOwn(dict, text) ? dict[text] : text;
  return args.length ? found.replace(/\{(\d+)\}/g, (all, i) => (i < args.length ? String(args[i] ?? "") : all)) : found;
}

// Volta um texto da tela ao valor em português que é gravado no banco.
export function untr(text, values) {
  const t = String(text ?? "").trim();
  return values.find((v) => tr(v).toLowerCase() === t.toLowerCase()) || t;
}

// Erros e notificações chegam em português, às vezes com nomes no meio ("Novo evento: Culto").
const SERVER_TEMPLATES = [
  "Novo evento: {0}",
  "Novo aviso: {0}",
  "Data: {0}",
  "Você foi escalado: {0}",
  "{0} não poderá mais participar",
  "{0} recusou a escala",
  "{0} confirmou presença",
  "Função: {0}",
  "Motivo: {0}",
  "{0} pediu para entrar em {1}.",
  "{0} entrou em {1}.",
  "Bem-vindo(a) a {0}! Toque para abrir o app.",
  "Hoje tem reunião: {0}",
  "Encontro às {0}. Te esperamos!",
  "Alguns membros não pertencem a esta igreja: {0}",
  "Alguns membros não pertencem a esta célula: {0}",
  "Tipo de arquivo não permitido: {0}",
  "Usuários não pertencem (ativos) à igreja: {0}",
  "Ministérios não encontrados nesta igreja: {0}",
  "Você é o único responsável pela igreja \"{0}\". Promova outra pessoa a responsável antes de excluir sua conta.",
];
let patterns;
function translateLine(line) {
  if (!line || Object.hasOwn(dict, line)) return tr(line);
  patterns ||= SERVER_TEMPLATES.map((key) => {
    const slots = [];
    const source = key.split(/(\{\d\})/).map((part) => {
      if (!/^\{\d\}$/.test(part)) return part.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      slots.push(+part[1]);
      return "(.+?)";
    }).join("");
    return { key, slots, regex: new RegExp(`^${source}$`) };
  });
  for (const { key, slots, regex } of patterns) {
    const m = regex.exec(line);
    if (!m) continue;
    const args = [];
    slots.forEach((slot, i) => { args[slot] = m[i + 1]; });
    return tr(key, ...args);
  }
  return line;
}
export const trServer = (message) =>
  (typeof message === "string" && language !== "pt" ? message.split("\n").map(translateLine).join("\n") : message);
