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

function firstWord(text, fn) {
  const [head, ...rest] = String(text).trim().split(" ");
  return [fn(head), ...rest].join(" ");
}

export const plural = (text) =>
  firstWord(text, (w) => {
    if (/s$/i.test(w)) return w;
    if (/ão$/i.test(w)) return w.replace(/ão$/i, "ões");
    if (/m$/i.test(w)) return w.replace(/m$/i, "ns");
    if (/[rz]$/i.test(w)) return `${w}es`;
    if (/[aeou]l$/i.test(w)) return w.replace(/l$/i, "is");
    return `${w}s`;
  });

export const singular = (text) =>
  firstWord(text, (w) => (/ões$/i.test(w) ? w.replace(/ões$/i, "ão") : w.replace(/s$/i, "")));

export function buildTerms(raw) {
  const t = { ...TERM_DEFAULTS };
  for (const k of Object.keys(t)) if (raw?.[k]?.trim()) t[k] = raw[k].trim();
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

export const lower = (s) => String(s).toLowerCase();
