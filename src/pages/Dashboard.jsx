import { Link } from "react-router-dom";
import {
  mdiAccountClockOutline, mdiAccountGroupOutline, mdiBullhornOutline, mdiCakeVariantOutline, mdiCalendarPlus, mdiCalendarStar, mdiCheck,
  mdiHomeGroup, mdiLayersOutline,
} from "@mdi/js";
import { useAuth } from "../lib/auth";
import { api, fetchMembers, fetchMinistries } from "../lib/api";
import { useLoad } from "../lib/useLoad";
import { birthdayParts, eventWhen, formatInstant, isPastEvent } from "../lib/format";
import { eventColor, newsMeta, ROLE_META } from "../lib/meta";
import { lower } from "../lib/terms";
import { Async, Avatar, Badge, Button, Empty, Icon, Loading, Tile, useAction } from "../components/ui";

const Stat = ({ to, icon, color, value, label }) => (
  <Link to={to} className="card stat"><Tile icon={icon} color={color} /><div><b>{value ?? "..."}</b><span>{label}</span></div></Link>
);

function Pending({ state, churchId, onChange }) {
  const [busy, run] = useAction();
  if (!state.data?.length) return null;
  return (
    <section className="card">
      <div className="card-head"><h2>Pedidos de entrada</h2><Link to="/membros?aba=pedidos">Ver todos</Link></div>
      <ul className="list">
        {state.data.slice(0, 5).map(({ user }) => (
          <li key={user.id}>
            <Avatar name={user.name || user.email} url={user.photoUrl} />
            <div className="grow"><div className="strong truncate">{user.name || "Sem nome"}</div><div className="muted small truncate">{user.email}</div></div>
            <Button size="sm" icon={mdiCheck} disabled={busy} onClick={() => run(async () => { await api(`/churches/${churchId}/members/${user.id}/approve`, { method: "PATCH" }); onChange(); }, "Entrada aprovada.")}>Aprovar</Button>
          </li>
        ))}
      </ul>
    </section>
  );
}

export default function Dashboard() {
  const { me, church, churchId, role, terms } = useAuth();
  const members = useLoad(fetchMembers, [churchId]);
  const pending = useLoad(() => api(`/churches/${churchId}/pending`), [churchId]);
  const cells = useLoad(() => api("/cells", { query: { churchId } }), [churchId]);
  const ministries = useLoad(() => fetchMinistries(churchId), [churchId]);
  const events = useLoad(() => api(`/churches/${churchId}/events`), [churchId]);
  const news = useLoad(() => api("/news", { query: { churchId, take: 5 } }), [churchId]);

  const upcoming = events.data?.filter((e) => !isPastEvent(e));
  const now = new Date();
  const birthdays = members.data
    ?.map((m) => ({ ...m, b: birthdayParts(m.birthday) }))
    .filter((m) => m.b?.month === now.getMonth() + 1)
    .sort((a, b) => a.b.day - b.b.day);
  const refresh = () => { pending.reload(); members.reload(); };

  return (
    <div className="stack lg">
      <section className="hero">
        <div className="row wrap between">
          <div className="row">
            <Avatar name={church.name} url={church.logoUrl} size="hero-av" />
            <div><div className="greet">Olá, {(me.name || "").split(" ")[0] || "administrador"}</div><h1>{church.name}</h1></div>
          </div>
          <div className="row tight wrap">
            {church.city && <span className="hero-pill"><i style={{ background: "#7EFFD4" }} />{[church.city, church.state].filter(Boolean).join(" • ")}</span>}
            <span className="hero-pill"><i style={{ background: "#FFD97D" }} />{ROLE_META[role].label}</span>
          </div>
        </div>
      </section>

      <div className="grid stats">
        <Stat to="/membros" icon={mdiAccountGroupOutline} value={members.data?.length} label={terms.members} />
        <Stat to="/membros?aba=pedidos" icon={mdiAccountClockOutline} color="#F5A623" value={pending.data?.length} label="Pedidos de entrada" />
        <Stat to="/celulas" icon={mdiHomeGroup} color="#2DBF8A" value={cells.data?.length} label={terms.cells} />
        <Stat to="/ministerios" icon={mdiLayersOutline} color="#EC4899" value={ministries.data?.length} label={terms.ministries} />
        <Stat to="/eventos" icon={mdiCalendarStar} color="#7C3AED" value={upcoming?.length} label="Próximos eventos" />
      </div>
      {[members, pending, cells, ministries].filter((s) => s.error).slice(0, 1).map((s) => <Async key="e" state={s}>{() => null}</Async>)}

      <Pending state={pending} churchId={churchId} onChange={refresh} />

      <div className="grid two">
        <section className="card">
          <div className="card-head"><h2>Próximos eventos</h2><Link to="/eventos">Ver todos</Link></div>
          <Async state={events}>{() => upcoming.length ? (
            <ul className="list">
              {upcoming.slice(0, 5).map((e) => (
                <li key={e.id}><Tile icon={mdiCalendarStar} color={eventColor(e)} small />
                  <div className="grow"><Link className="strong truncate" style={{ display: "block", color: "inherit", textDecoration: "none" }} to={`/eventos/${e.id}`}>{e.title}</Link><div className="muted small">{[eventWhen(e), e.location].filter(Boolean).join(" • ")}</div></div>
                </li>
              ))}
            </ul>
          ) : <Empty icon={mdiCalendarStar} title="Nenhum evento marcado" action={<Link className="btn primary sm" to="/eventos/novo"><Icon path={mdiCalendarPlus} size={18} />Criar evento</Link>} />}</Async>
        </section>

        <section className="card">
          <div className="card-head"><h2>{terms.news} recentes</h2><Link to="/avisos">Ver todos</Link></div>
          <Async state={news}>{({ data }) => data.length ? data.map((n) => {
            const m = newsMeta(n.type);
            return (
              <div key={n.id} className="news-row" style={{ "--c": m.color }}>
                <span className="bar" /><Tile icon={m.icon} color={m.color} small />
                <div className="grow"><div className="row tight"><Badge color={m.color}>{m.label}</Badge><span className="muted small">{formatInstant(n.publishedAt)}</span></div><div className="title truncate">{n.title}</div></div>
              </div>
            );
          }) : <Empty icon={mdiBullhornOutline} title={`Nada publicado em ${lower(terms.news)}`} action={<Link className="btn primary sm" to="/avisos">Publicar</Link>} />}</Async>
        </section>

        <section className="card">
          <div className="card-head"><h2>Aniversariantes do mês</h2><Link to="/membros?aba=aniversarios">Ver todos</Link></div>
          {!birthdays ? (members.error ? null : <Loading />) : birthdays.length ? (
            <ul className="list">
              {birthdays.slice(0, 6).map((m) => (
                <li key={m.id}><Avatar name={m.name} url={m.photoUrl} /><div className="grow strong truncate">{m.name}</div><Badge color={m.b.day === now.getDate() ? "#E84D4D" : undefined}>{m.b.day === now.getDate() ? "Hoje" : `Dia ${m.b.day}`}</Badge></li>
              ))}
            </ul>
          ) : <Empty icon={mdiCakeVariantOutline} title="Nenhum aniversário neste mês" />}
        </section>
      </div>
    </div>
  );
}
