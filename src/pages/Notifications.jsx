import { useNavigate } from "react-router-dom";
import { mdiAccountPlusOutline, mdiBellOutline, mdiBullhornOutline, mdiCalendarCheckOutline, mdiCalendarStar, mdiCheckAll, mdiHomeGroup } from "@mdi/js";
import { api } from "../lib/api";
import { useLoad } from "../lib/useLoad";
import { Async, Button, Empty, PageHeader, Tile, useAction } from "../components/ui";

const META = {
  EVENT: [mdiCalendarStar, "#7C3AED"], EVENT_INVITE: [mdiCalendarCheckOutline, "#F5A623"], SCHEDULE: [mdiCalendarCheckOutline, "#F5A623"],
  NEWS: [mdiBullhornOutline, "#2DBF8A"], CELL_MEETING: [mdiHomeGroup, "#0EA5E9"], MEMBER_JOIN: [mdiAccountPlusOutline, "#4158D0"],
};
const target = ({ refType, refId }) => ({
  event: `/eventos/${refId}`, news: "/avisos", cell: `/celulas/${refId}`, church_pending: "/membros?aba=pedidos", member: "/membros", church_approved: "/",
})[refType];

function when(iso) {
  const min = Math.floor((Date.now() - new Date(iso)) / 60000);
  if (min < 1) return "agora";
  if (min < 60) return `há ${min} min`;
  if (min < 1440) return `há ${Math.floor(min / 60)} h`;
  return new Date(iso).toLocaleDateString("pt-BR", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" });
}

export default function Notifications() {
  const navigate = useNavigate();
  const [busy, run] = useAction();
  const state = useLoad(() => api("/notifications", { query: { limit: 100 } }), []);
  const changed = () => window.dispatchEvent(new Event("churchapp-read"));
  const open = (n) => {
    if (!n.read) api(`/notifications/${n.id}/read`, { method: "PATCH" }).then(() => { changed(); state.reload(); }, () => {});
    const to = target(n);
    if (to) navigate(to);
  };
  const readAll = () => run(async () => { await api("/notifications/read-all", { method: "PATCH" }); changed(); await state.reload(); }, "Tudo marcado como lido.");
  return (
    <>
      <PageHeader title="Notificações" subtitle="As mesmas que chegam para você no app.">
        <Button variant="outline" icon={mdiCheckAll} loading={busy} disabled={!state.data?.items.some((n) => !n.read)} onClick={readAll}>Marcar tudo como lido</Button>
      </PageHeader>
      <Async state={state}>{({ items }) => items.length ? (
        <div className="card" style={{ overflow: "hidden" }}>
          {items.map((n) => {
            const [icon, color] = META[n.type] || [mdiBellOutline, "#4158D0"];
            return (
              <button key={n.id} type="button" className={`news-row click ${n.read ? "" : "unread"}`} style={{ "--c": n.read ? "transparent" : color }} onClick={() => open(n)}>
                <span className="bar" /><Tile icon={icon} color={color} small />
                <span className="grow"><span className="title" style={{ display: "block" }}>{n.title}{!n.read && <span className="sr-only"> (não lida)</span>}</span>{n.body && <span className="muted small pre" style={{ display: "block" }}>{n.body}</span>}</span>
                <span className="muted small">{when(n.createdAt)}</span>
              </button>
            );
          })}
        </div>
      ) : <Empty icon={mdiBellOutline} title="Nenhuma notificação">Pedidos de entrada, eventos, avisos e respostas da escala aparecem aqui.</Empty>}</Async>
    </>
  );
}
