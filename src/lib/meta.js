import {
  mdiAccount, mdiAccountGroup, mdiAccountGroupOutline, mdiAccountHeartOutline, mdiAccountOutline, mdiAccountStarOutline,
  mdiAccountTie, mdiAlert, mdiAlertCircle, mdiBabyFaceOutline, mdiBookOpenVariant, mdiBullhornOutline, mdiCalendarStar,
  mdiCameraOutline, mdiCashMultiple, mdiClipboardListOutline, mdiCrownOutline, mdiHandHeart, mdiHandshakeOutline, mdiHandsPray,
  mdiHomeGroup, mdiHomeHeart, mdiHumanFemale, mdiHumanMale, mdiInformation, mdiInformationOutline, mdiLayersOutline, mdiMusic,
  mdiMusicClefTreble, mdiPlaylistMusicOutline, mdiSchoolOutline, mdiShieldOutline, mdiTeddyBear,
} from "@mdi/js";
import { tr, untr } from "./i18n";

export const BRAND = "#4158D0";

export const NEWS_TYPES = {
  GENERAL: { icon: mdiBullhornOutline, color: "#2DBF8A", label: tr("Geral") },
  URGENT: { icon: mdiAlertCircle, color: "#E84D4D", label: tr("Urgente") },
  IMPORTANT: { icon: mdiInformation, color: "#4158D0", label: tr("Importante") },
  WARNING: { icon: mdiAlert, color: "#F5A623", label: tr("Atenção") },
  INFO: { icon: mdiInformationOutline, color: "#2E8AE5", label: tr("Informativo") },
  EVENT: { icon: mdiCalendarStar, color: "#7C3AED", label: tr("Evento") },
  SOCIAL_ACTION: { icon: mdiHandHeart, color: "#E85D75", label: tr("Ação social") },
  MEETING: { icon: mdiAccountGroup, color: "#0EA5E9", label: tr("Reunião") },
  LEADERSHIP: { icon: mdiAccountTie, color: "#6246EA", label: tr("Liderança") },
  PRAYER: { icon: mdiHandsPray, color: "#14B8A6", label: tr("Oração") },
  WORSHIP: { icon: mdiMusicClefTreble, color: "#EC4899", label: tr("Louvor") },
  SCALE: { icon: mdiClipboardListOutline, color: "#F97316", label: tr("Escala") },
  TRAINING: { icon: mdiSchoolOutline, color: "#2563EB", label: tr("Treinamento") },
  CHILDREN: { icon: mdiBabyFaceOutline, color: "#06B6D4", label: tr("Infantil") },
  YOUTH: { icon: mdiAccountStarOutline, color: "#8B5CF6", label: tr("Jovens") },
  WOMEN: { icon: mdiHumanFemale, color: "#EC4899", label: tr("Mulheres") },
  MEN: { icon: mdiHumanMale, color: "#2563EB", label: tr("Homens") },
  FINANCE: { icon: mdiCashMultiple, color: "#16A34A", label: tr("Financeiro") },
  VOLUNTEERS: { icon: mdiAccountHeartOutline, color: "#22C55E", label: tr("Voluntários") },
};

const LEGACY_TYPES = { aviso: "GENERAL", evento: "EVENT", "ação social": "SOCIAL_ACTION", "acao social": "SOCIAL_ACTION" };

export function newsMeta(type) {
  const raw = String(type || "").trim();
  return NEWS_TYPES[raw.toUpperCase()] || NEWS_TYPES[LEGACY_TYPES[raw.toLowerCase()]] || NEWS_TYPES.GENERAL;
}

export const ROLE_META = {
  OWNER: { label: tr("Responsável"), icon: mdiCrownOutline, color: "#F5A623", weight: 4 },
  ADMIN: { label: tr("Administrador"), icon: mdiShieldOutline, color: "#4158D0", weight: 3 },
  LEADER: { label: tr("Líder"), icon: mdiAccountStarOutline, color: "#2DBF8A", weight: 2 },
  MEMBER: { label: tr("Membro"), icon: mdiAccountOutline, color: "#9198B5", weight: 1 },
};

export const MINISTRY_TEMPLATES = [
  { key: "louvor", label: tr("Louvor"), icon: "music", path: mdiMusic, color: "#8B5CF6" },
  { key: "ensino", label: tr("Ensino"), icon: "book-open-variant", path: mdiBookOpenVariant, color: "#4F46E5" },
  { key: "familia", label: tr("Família"), icon: "home-heart", path: mdiHomeHeart, color: "#10B981" },
  { key: "infantil", label: tr("Infantil"), icon: "teddy-bear", path: mdiTeddyBear, color: "#F59E0B" },
  { key: "midia", label: tr("Mídia"), icon: "camera-outline", path: mdiCameraOutline, color: "#EF4444" },
  { key: "recepcao", label: tr("Recepção"), icon: "handshake-outline", path: mdiHandshakeOutline, color: "#06B6D4" },
  { key: "intercessao", label: tr("Intercessão"), icon: "hands-pray", path: mdiHandsPray, color: "#EC4899" },
  { key: "jovens", label: tr("Jovens"), icon: "account-group-outline", path: mdiAccountGroupOutline, color: "#14B8A6" },
];
export const ministryIcon = (m) =>
  MINISTRY_TEMPLATES.find((t) => t.icon === m?.icon || t.key === m?.templateKey)?.path || mdiAccountGroupOutline;

// Funções, dias e tipos são gravados em português e traduzidos só na tela.
export const MINISTRY_ROLES = [
  "Líder", "Vice-líder", "Recepção", "Acolhimento", "Estacionamento", "Cantina", "Segurança", "Limpeza", "Diaconia", "Som",
  "Mídia / Projeção", "Transmissão", "Fotografia", "Infantil", "Ensino", "Intercessão", "Voz", "Back vocal", "Guitarra", "Baixo",
  "Bateria", "Teclado",
];
export const EVENT_ROLES = ["Direção", "Abertura", "Palavra", "Oferta", "Louvor", "Mídia", "Som", "Recepção", "Intercessão", "Apoio"];
export const DEFAULT_MINISTRY_ROLE = "Participante";
export const DEFAULT_EVENT_ROLE = "Participação";
const KNOWN_ROLES = [...MINISTRY_ROLES, ...EVENT_ROLES, DEFAULT_MINISTRY_ROLE, DEFAULT_EVENT_ROLE];
export const roleText = (role) => (KNOWN_ROLES.includes(role) ? tr(role) : role);
export const roleValue = (text) => untr(text, KNOWN_ROLES);

export const COLORS = ["#4158D0", "#7C3AED", "#EC4899", "#E84D4D", "#F97316", "#F5A623", "#2DBF8A", "#14B8A6", "#0EA5E9", "#1A2366"];
export const WEEK_DAYS = ["Domingo", "Segunda", "Terça", "Quarta", "Quinta", "Sexta", "Sábado"];
export const CELL_TYPES = ["Jovens", "Adultos", "Casais", "Kids", "Misto"];

export const FOLLOW_UP = {
  NOT_REQUESTED: { label: tr("Não pediu contato"), color: "#9198B5" },
  PENDING: { label: tr("Aguardando contato"), color: "#F5A623" },
  IN_CONTACT: { label: tr("Em contato"), color: "#4158D0" },
  COMPLETED: { label: tr("Concluído"), color: "#2DBF8A" },
  NO_INTEREST: { label: tr("Sem interesse"), color: "#9198B5" },
};

export const eventColor = (ev) => ev?.ministries?.[0]?.color || BRAND;

// ─── Permissões do app ───────────────────────────────────────────────────────
// Espelha src/utils/permissions.js do app: nível mínimo que recebe cada permissão.
// Só entram aqui as chaves que o back-end aceita salvar.
const A = 3;
const L = 2;
const M = 1;
export const PERMISSION_GROUPS = [
  { label: tr("Louvor e repertórios"), icon: mdiPlaylistMusicOutline, items: [
    ["canAccessRepertoires", tr("Acessar repertórios"), M], ["canManageRepertoires", tr("Gerenciar repertórios"), 4], ["canManageSongCatalog", tr("Gerenciar catálogo de músicas"), 4]] },
  { label: tr("Células"), term: "cells", icon: mdiHomeGroup, items: [
    ["canAccessCells", tr("Acessar a lista"), M], ["canViewCellDetails", tr("Ver detalhes"), M], ["canRegisterMeeting", tr("Registrar presença"), L],
    ["canManageCells", tr("Gerenciar"), A], ["canCreateCell", tr("Criar"), A], ["canDeleteCell", tr("Excluir"), A]] },
  { label: tr("Eventos"), icon: mdiCalendarStar, items: [
    ["canViewEvents", tr("Visualizar"), M], ["canCreateEvent", tr("Criar"), L], ["canEditEvent", tr("Editar"), L], ["canDeleteEvent", tr("Excluir"), A],
    ["canManageEventScales", tr("Gerenciar escalas"), A]] },
  { label: tr("Avisos"), term: "news", icon: mdiBullhornOutline, items: [
    ["canViewNews", tr("Visualizar"), M], ["canPublishNews", tr("Publicar"), L], ["canEditNews", tr("Editar"), L], ["canDeleteNews", tr("Excluir"), A]] },
  { label: tr("Membros"), term: "members", icon: mdiAccount, items: [
    ["canViewMembers", tr("Visualizar"), M], ["canManageMembers", tr("Gerenciar"), A], ["canEditMemberRole", tr("Alterar nível de acesso"), A],
    ["canDeleteMember", tr("Excluir"), A], ["canApproveMember", tr("Aprovar cadastros"), A], ["canViewBirthdays", tr("Ver aniversariantes"), M]] },
  { label: tr("Ministérios"), term: "ministries", icon: mdiLayersOutline, items: [
    ["canViewMinistries", tr("Visualizar"), M], ["canManageMinistries", tr("Gerenciar"), A], ["canCreateMinistry", tr("Criar"), A], ["canDeleteMinistry", tr("Excluir"), A]] },
  { label: tr("Administração"), icon: mdiShieldOutline, items: [
    ["canAccessAdmin", tr("Acessar painel admin do app"), L], ["canViewReports", tr("Ver relatórios"), A], ["canAccessSchedules", tr("Acessar escalas"), L],
    ["canManageSchedules", tr("Gerenciar escalas de serviço"), A], ["canManageChurchProfile", tr("Editar perfil da igreja"), 4]] },
];
