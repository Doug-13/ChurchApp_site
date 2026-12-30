import { language, tr } from "./i18n";

// Termos personalizados da igreja (GET /churches/:id/terminology).
// "cell" e "news" são salvos no plural; os demais, no singular.
export const TERM_DEFAULTS = {
  cell: "Células",
  cellMeeting: "Reunião",
  cellLeader: "Líder",
  ministry: "Ministério",
  member: "Membro",
  news: "Avisos",
  schedule: "Escala",
  pastor: "Pastor",
};

// Sugestões e modelos por denominação, como na tela Terminologia do app.
export const TERM_SUGGESTIONS = {
  cell: ["Células", "Grupos", "Grupos Pequenos", "GPs", "Comunidades", "Casas", "Grupos de Comunhão"],
  cellMeeting: ["Reunião", "Encontro", "Culto", "Encontro Semanal", "Celebração"],
  cellLeader: ["Líder", "Pastor", "Anfitrião", "Coordenador", "Discipulador", "Líder de Grupo"],
  ministry: ["Ministério", "Departamento", "Equipe", "Setor", "Área"],
  member: ["Membro", "Congregado", "Irmão", "Participante", "Colaborador"],
  news: ["Avisos", "Informes", "Notícias", "Comunicados", "Recados"],
  schedule: ["Escala", "Escalação", "Serviço", "Voluntariado", "Grade"],
  pastor: ["Pastor", "Apóstolo", "Bispo", "Presbítero", "Reverendo", "Pr.", "Padre"],
};
const preset = (...values) => Object.fromEntries(Object.keys(TERM_DEFAULTS).map((k, i) => [k, values[i]]));
export const TERM_PRESETS = [
  ["Evangélica", TERM_DEFAULTS],
  ["Batista", preset("Grupos Pequenos", "Encontro", "Líder de Grupo", "Departamento", "Membro", "Informes", "Escala", "Pastor")],
  ["Presbiteriana", preset("Grupos de Comunhão", "Encontro", "Anfitrião", "Setor", "Congregado", "Comunicados", "Serviço", "Presbítero")],
  ["Católica", preset("Comunidades", "Celebração", "Coordenador", "Setor", "Participante", "Avisos", "Serviço", "Padre")],
];

function firstWord(text, fn) {
  const [head, ...rest] = String(text).trim().split(" ");
  return [fn(head), ...rest].join(" ");
}
const pluralPt = (w) => {
  if (/s$/i.test(w)) return w;
  if (/ão$/i.test(w)) return w.replace(/ão$/i, "ões");
  if (/m$/i.test(w)) return w.replace(/m$/i, "ns");
  if (/[rz]$/i.test(w)) return `${w}es`;
  if (/[aeou]l$/i.test(w)) return w.replace(/l$/i, "is");
  return `${w}s`;
};

// [singular, plural] dos termos padrão e das sugestões, como em src/i18n/terms.js do app.
// O que não está aqui recebe "s".
const PLURALS = {
  en: [
    ["Cell group", "Cell groups"], ["Group", "Groups"], ["Small group", "Small groups"], ["Fellowship group", "Fellowship groups"], ["Community", "Communities"],
    ["House", "Houses"], ["Meeting", "Meetings"], ["Gathering", "Gatherings"], ["Weekly gathering", "Weekly gatherings"], ["Service", "Services"],
    ["Celebration", "Celebrations"], ["Ministry", "Ministries"], ["Announcement", "Announcements"], ["Bulletin", "Bulletins"], ["News", "News"],
    ["Notice", "Notices"], ["Message", "Messages"], ["Volunteering", "Volunteering"],
  ],
  es: [
    ["Célula", "Células"], ["Grupo pequeño", "Grupos pequeños"], ["Grupo de comunión", "Grupos de comunión"], ["Comunidad", "Comunidades"], ["Reunión", "Reuniones"],
    ["Encuentro semanal", "Encuentros semanales"], ["Celebración", "Celebraciones"], ["Líder", "Líderes"], ["Líder de grupo", "Líderes de grupo"], ["Pastor", "Pastores"],
    ["Anfitrión", "Anfitriones"], ["Coordinador", "Coordinadores"], ["Discipulador", "Discipuladores"], ["Sector", "Sectores"], ["Colaborador", "Colaboradores"],
    ["Turno", "Turnos"], ["Asignación", "Asignaciones"], ["Voluntariado", "Voluntariados"],
  ],
  de: [
    ["Zellgruppe", "Zellgruppen"], ["Gruppe", "Gruppen"], ["Kleingruppe", "Kleingruppen"], ["Gemeinschaftsgruppe", "Gemeinschaftsgruppen"], ["Gemeinschaft", "Gemeinschaften"],
    ["Hauskreis", "Hauskreise"], ["Treffen", "Treffen"], ["Begegnung", "Begegnungen"], ["Wochentreffen", "Wochentreffen"], ["Gottesdienst", "Gottesdienste"],
    ["Feier", "Feiern"], ["Leiter", "Leiter"], ["Gruppenleiter", "Gruppenleiter"], ["Pastor", "Pastoren"], ["Gastgeber", "Gastgeber"],
    ["Koordinator", "Koordinatoren"], ["Mentor", "Mentoren"], ["Dienstbereich", "Dienstbereiche"], ["Abteilung", "Abteilungen"], ["Team", "Teams"],
    ["Bereich", "Bereiche"], ["Gebiet", "Gebiete"], ["Mitglied", "Mitglieder"], ["Gemeindeglied", "Gemeindeglieder"], ["Bruder", "Brüder"],
    ["Teilnehmer", "Teilnehmer"], ["Mitarbeiter", "Mitarbeiter"], ["Ankündigung", "Ankündigungen"], ["Info", "Infos"], ["Neuigkeit", "Neuigkeiten"],
    ["Mitteilung", "Mitteilungen"], ["Nachricht", "Nachrichten"], ["Dienstplan", "Dienstpläne"], ["Einteilung", "Einteilungen"], ["Dienst", "Dienste"],
    ["Ehrenamt", "Ehrenämter"], ["Plan", "Pläne"],
  ],
};
const known = (text, i) => PLURALS[language]?.find((pair) => pair[i].toLowerCase() === String(text).toLowerCase())?.[1 - i];

const IRREGULAR_PT = { irmão: "Irmãos" };
export const plural = (text) =>
  (language === "pt" ? firstWord(text, (w) => IRREGULAR_PT[w.toLowerCase()] || pluralPt(w)) : known(text, 0) || (/s$/i.test(text) ? text : `${text}s`));

export const singular = (text) =>
  (language === "pt" ? firstWord(text, (w) => (/ões$/i.test(w) ? w.replace(/ões$/i, "ão") : w.replace(/s$/i, ""))) : known(text, 1) || String(text).replace(/s$/i, ""));

// Os termos padrão mudam com o idioma; os que a igreja escreveu ficam como estão.
export function buildTerms(raw) {
  const t = { ...TERM_DEFAULTS };
  for (const k of Object.keys(t)) t[k] = tr(raw?.[k]?.trim() || t[k]);
  return {
    ...t,
    cells: t.cell,
    cellOne: singular(t.cell),
    ministries: plural(t.ministry),
    members: plural(t.member),
    meetings: plural(t.cellMeeting),
    newsOne: singular(t.news),
  };
}

// Termo no meio da frase. Em alemão, substantivos mantêm a maiúscula.
export const lower = (s) => (language === "de" ? String(s) : String(s).toLowerCase());
// Em inglês e alemão, o nome do mês tem sempre maiúscula.
export const lowerMonth = (s) => (["pt", "es"].includes(language) ? s.toLowerCase() : s);
