import { mdiAccountGroupOutline, mdiEarth, mdiLockOutline } from "@mdi/js";
import { api } from "./api";
import { tr } from "./i18n";

export const REPERTOIRE_STATUS = {
  DRAFT: { label: tr("Rascunho"), color: "#9198B5" },
  IN_PROGRESS: { label: tr("Em definição"), color: "#F5A623" },
  CONFIRMED: { label: tr("Confirmado"), color: "#2DBF8A" },
  ARCHIVED: { label: tr("Arquivado"), color: "#E84D4D" },
};
export const SONG_STATUS = {
  CONFIRMED: { label: tr("Confirmada"), color: "#2DBF8A" },
  STUDYING: { label: tr("Estudando"), color: "#F5A623" },
  REMOVED: { label: tr("Removida"), color: "#E84D4D" },
};
export const VISIBILITY = {
  ALL: { label: tr("Toda a igreja"), icon: mdiEarth, color: "#2DBF8A" },
  MINISTRY: { label: tr("Equipes escolhidas"), icon: mdiAccountGroupOutline, color: "#4158D0" },
  PRIVATE: { label: tr("Somente eu"), icon: mdiLockOutline, color: "#7C3AED" },
};

const NOTES = ["C", "C#", "Db", "D", "D#", "Eb", "E", "F", "F#", "Gb", "G", "G#", "Ab", "A", "A#", "Bb", "B"];
export const TONES = [...NOTES, ...NOTES.map((n) => `${n}m`)];

// As mesmas regras do back-end: o responsável sempre pode; os demais, com a permissão ligada.
const allowed = (me, key) => me.membership?.role === "OWNER" || me.membership?.extraPermissions?.[key] === true;
export const canManageRepertoires = (me) => allowed(me, "canManageRepertoires");
export const canManageSongs = (me) => allowed(me, "canManageSongCatalog");

export function youtubeId(url) {
  const m = /(?:youtu\.be\/|youtube\.com\/(?:watch\?(?:[^#]*&)?v=|embed\/|shorts\/|live\/))([\w-]{6,20})/i.exec(String(url || ""));
  return m?.[1] || null;
}
export const safeUrl = (url) => (/^https?:\/\//i.test(url || "") ? url : null);

// Links próprios da música no repertório e, se não houver, os do catálogo.
export const songLinks = (s) => ((s.links?.length ? s.links : s.song?.links) || []).filter((l) => safeUrl(l?.url));
export const songVideo = (s) => songLinks(s).map((l) => youtubeId(l.url)).find(Boolean) || null;
export const thumb = (id) => `https://img.youtube.com/vi/${id}/mqdefault.jpg`;

const songLine = (s) => `• ${s.title}${s.artist ? ` - ${s.artist}` : ""}${s.tone ? tr(" (Tom: {0})", s.tone) : ""}`;
// Mesmo formato do texto compartilhado pelo app.
export const shareText = (repertoires) =>
  [tr("🎵 Cante com a gente"), ...repertoires.map((r) => [`*${r.title}*`, ...r.songs.filter((s) => s.status !== "REMOVED").map(songLine)].join("\n"))].join("\n\n");

export async function fetchRepertoires(churchId, query = {}) {
  const all = new Map();
  let cursor = null;
  do {
    const page = await api(`/churches/${churchId}/repertoires`, { query: { ...query, take: 50, cursor } });
    for (const r of page.items) all.set(r.id, r);
    cursor = page.nextCursor;
  } while (cursor);
  return [...all.values()];
}
