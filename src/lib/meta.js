import {
  mdiAccount, mdiAccountGroup, mdiAccountGroupOutline, mdiAccountHeartOutline, mdiAccountOutline, mdiAccountStarOutline,
  mdiAccountTie, mdiAlert, mdiAlertCircle, mdiBabyFaceOutline, mdiBookOpenVariant, mdiBullhornOutline, mdiCalendarStar,
  mdiCameraOutline, mdiCashMultiple, mdiClipboardListOutline, mdiCrownOutline, mdiHandHeart, mdiHandshakeOutline, mdiHandsPray,
  mdiHomeGroup, mdiHomeHeart, mdiHumanFemale, mdiHumanMale, mdiInformation, mdiInformationOutline, mdiLayersOutline, mdiMusic,
  mdiMusicClefTreble, mdiPlaylistMusicOutline, mdiSchoolOutline, mdiShieldOutline, mdiTeddyBear,
} from "@mdi/js";

export const BRAND = "#4158D0";

export const NEWS_TYPES = {
  GENERAL: { icon: mdiBullhornOutline, color: "#2DBF8A", label: "Geral" },
  URGENT: { icon: mdiAlertCircle, color: "#E84D4D", label: "Urgente" },
  IMPORTANT: { icon: mdiInformation, color: "#4158D0", label: "Importante" },
  WARNING: { icon: mdiAlert, color: "#F5A623", label: "Atenção" },
  INFO: { icon: mdiInformationOutline, color: "#2E8AE5", label: "Informativo" },
  EVENT: { icon: mdiCalendarStar, color: "#7C3AED", label: "Evento" },
  SOCIAL_ACTION: { icon: mdiHandHeart, color: "#E85D75", label: "Ação social" },
  MEETING: { icon: mdiAccountGroup, color: "#0EA5E9", label: "Reunião" },
  LEADERSHIP: { icon: mdiAccountTie, color: "#6246EA", label: "Liderança" },
  PRAYER: { icon: mdiHandsPray, color: "#14B8A6", label: "Oração" },
  WORSHIP: { icon: mdiMusicClefTreble, color: "#EC4899", label: "Louvor" },
  SCALE: { icon: mdiClipboardListOutline, color: "#F97316", label: "Escala" },
  TRAINING: { icon: mdiSchoolOutline, color: "#2563EB", label: "Treinamento" },
  CHILDREN: { icon: mdiBabyFaceOutline, color: "#06B6D4", label: "Infantil" },
  YOUTH: { icon: mdiAccountStarOutline, color: "#8B5CF6", label: "Jovens" },
  WOMEN: { icon: mdiHumanFemale, color: "#EC4899", label: "Mulheres" },
  MEN: { icon: mdiHumanMale, color: "#2563EB", label: "Homens" },
  FINANCE: { icon: mdiCashMultiple, color: "#16A34A", label: "Financeiro" },
  VOLUNTEERS: { icon: mdiAccountHeartOutline, color: "#22C55E", label: "Voluntários" },
};

const LEGACY_TYPES = { aviso: "GENERAL", evento: "EVENT", "ação social": "SOCIAL_ACTION", "acao social": "SOCIAL_ACTION" };

export function newsMeta(type) {
  const raw = String(type || "").trim();
  return NEWS_TYPES[raw.toUpperCase()] || NEWS_TYPES[LEGACY_TYPES[raw.toLowerCase()]] || NEWS_TYPES.GENERAL;
}

export const ROLE_META = {
  OWNER: { label: "Responsável", icon: mdiCrownOutline, color: "#F5A623", weight: 4 },
  ADMIN: { label: "Administrador", icon: mdiShieldOutline, color: "#4158D0", weight: 3 },
  LEADER: { label: "Líder", icon: mdiAccountStarOutline, color: "#2DBF8A", weight: 2 },
  MEMBER: { label: "Membro", icon: mdiAccountOutline, color: "#9198B5", weight: 1 },
};

export const MINISTRY_TEMPLATES = [
  { key: "louvor", label: "Louvor", icon: "music", path: mdiMusic, color: "#8B5CF6" },
  { key: "ensino", label: "Ensino", icon: "book-open-variant", path: mdiBookOpenVariant, color: "#4F46E5" },
  { key: "familia", label: "Família", icon: "home-heart", path: mdiHomeHeart, color: "#10B981" },
  { key: "infantil", label: "Infantil", icon: "teddy-bear", path: mdiTeddyBear, color: "#F59E0B" },
  { key: "midia", label: "Mídia", icon: "camera-outline", path: mdiCameraOutline, color: "#EF4444" },
  { key: "recepcao", label: "Recepção", icon: "handshake-outline", path: mdiHandshakeOutline, color: "#06B6D4" },
  { key: "intercessao", label: "Intercessão", icon: "hands-pray", path: mdiHandsPray, color: "#EC4899" },
  { key: "jovens", label: "Jovens", icon: "account-group-outline", path: mdiAccountGroupOutline, color: "#14B8A6" },
];
export const ministryIcon = (m) =>
  MINISTRY_TEMPLATES.find((t) => t.icon === m?.icon || t.key === m?.templateKey)?.path || mdiAccountGroupOutline;

export const MINISTRY_ROLES = [
  "Líder", "Vice-líder", "Recepção", "Acolhimento", "Estacionamento", "Cantina", "Segurança", "Limpeza", "Diaconia", "Som",
  "Mídia / Projeção", "Transmissão", "Fotografia", "Infantil", "Ensino", "Intercessão", "Voz", "Back vocal", "Guitarra", "Baixo",
  "Bateria", "Teclado",
];

export const COLORS = ["#4158D0", "#7C3AED", "#EC4899", "#E84D4D", "#F97316", "#F5A623", "#2DBF8A", "#14B8A6", "#0EA5E9", "#1A2366"];
export const WEEK_DAYS = ["Domingo", "Segunda", "Terça", "Quarta", "Quinta", "Sexta", "Sábado"];
export const CELL_TYPES = ["Jovens", "Adultos", "Casais", "Kids", "Misto"];

export const FOLLOW_UP = {
  NOT_REQUESTED: { label: "Não pediu contato", color: "#9198B5" },
  PENDING: { label: "Aguardando contato", color: "#F5A623" },
  IN_CONTACT: { label: "Em contato", color: "#4158D0" },
  COMPLETED: { label: "Concluído", color: "#2DBF8A" },
  NO_INTEREST: { label: "Sem interesse", color: "#9198B5" },
};

export const eventColor = (ev) => ev?.ministries?.[0]?.color || BRAND;

// ─── Permissões do app ───────────────────────────────────────────────────────
// Espelha src/utils/permissions.js do app: nível mínimo que recebe cada permissão.
// Só entram aqui as chaves que o back-end aceita salvar.
const A = 3;
const L = 2;
const M = 1;
export const PERMISSION_GROUPS = [
  { label: "Louvor e repertórios", icon: mdiPlaylistMusicOutline, items: [
    ["canAccessRepertoires", "Acessar repertórios", M], ["canManageRepertoires", "Gerenciar repertórios", 4], ["canManageSongCatalog", "Gerenciar catálogo de músicas", 4]] },
  { label: "Células", term: "cells", icon: mdiHomeGroup, items: [
    ["canAccessCells", "Acessar a lista", M], ["canViewCellDetails", "Ver detalhes", M], ["canRegisterMeeting", "Registrar presença", L],
    ["canManageCells", "Gerenciar", A], ["canCreateCell", "Criar", A], ["canDeleteCell", "Excluir", A]] },
  { label: "Eventos", icon: mdiCalendarStar, items: [
    ["canViewEvents", "Visualizar", M], ["canCreateEvent", "Criar", L], ["canEditEvent", "Editar", L], ["canDeleteEvent", "Excluir", A],
    ["canManageEventScales", "Gerenciar escalas", A]] },
  { label: "Avisos", term: "news", icon: mdiBullhornOutline, items: [
    ["canViewNews", "Visualizar", M], ["canPublishNews", "Publicar", L], ["canEditNews", "Editar", L], ["canDeleteNews", "Excluir", A]] },
  { label: "Membros", term: "members", icon: mdiAccount, items: [
    ["canViewMembers", "Visualizar", M], ["canManageMembers", "Gerenciar", A], ["canEditMemberRole", "Alterar nível de acesso", A],
    ["canDeleteMember", "Excluir", A], ["canApproveMember", "Aprovar cadastros", A], ["canViewBirthdays", "Ver aniversariantes", M]] },
  { label: "Ministérios", term: "ministries", icon: mdiLayersOutline, items: [
    ["canViewMinistries", "Visualizar", M], ["canManageMinistries", "Gerenciar", A], ["canCreateMinistry", "Criar", A], ["canDeleteMinistry", "Excluir", A]] },
  { label: "Administração", icon: mdiShieldOutline, items: [
    ["canAccessAdmin", "Acessar painel admin do app", L], ["canViewReports", "Ver relatórios", A], ["canAccessSchedules", "Acessar escalas", L],
    ["canManageSchedules", "Gerenciar escalas de serviço", A], ["canManageChurchProfile", "Editar perfil da igreja", 4]] },
];
