import { useState } from "react";
import { Link } from "react-router-dom";
import { mdiCalendarOutline, mdiCalendarStar, mdiChartBar, mdiChevronRight, mdiLayersOutline, mdiMapMarkerOutline, mdiPlus } from "@mdi/js";
import { useAuth } from "../lib/auth";
import { api } from "../lib/api";
import { useLoad } from "../lib/useLoad";
import { dedupeById, eventWhen, isPastEvent, matches } from "../lib/format";
import { eventColor } from "../lib/meta";
import StatisticsDialog from "../components/StatisticsDialog";
import { Async, Badge, Button, Empty, Icon, PageHeader, Search, Tabs } from "../components/ui";
import { tr } from "../lib/i18n";

export default function Events() {
  const { churchId } = useAuth();
  const [tab, setTab] = useState("proximos");
  const [q, setQ] = useState("");
  const [stats, setStats] = useState(null);
  const events = useLoad(async () => dedupeById(await api(`/churches/${churchId}/events`)), [churchId]);
  const add = <Link className="btn primary" to="/eventos/novo"><Icon path={mdiPlus} size={18} />{tr("Criar evento")}</Link>;
  return (
    <>
      <PageHeader title={tr("Eventos")} subtitle={tr("Agenda da igreja, escalas e resultados.")}>{add}</PageHeader>
      <Tabs label={tr("Período")} value={tab} onValue={setTab} items={[{ id: "proximos", label: tr("Próximos") }, { id: "realizados", label: tr("Realizados") }]} />
      <Async state={events}>{(all) => {
        const past = tab === "realizados";
        let list = all.filter((e) => isPastEvent(e) === past);
        if (past) list = list.reverse();
        const shown = list.filter((e) => matches(q, e.title, e.location, ...e.ministries.map((m) => m.name)));
        if (!list.length) return <Empty icon={mdiCalendarStar} title={past ? tr("Nenhum evento realizado") : tr("Nenhum evento marcado")} action={past ? null : add} />;
        return (
          <>
            <div className="toolbar"><Search value={q} onValue={setQ} placeholder={tr("Buscar por título, local ou equipe")} /><span className="muted small">{tr("Mostrando {0} de {1}", shown.length, list.length)}</span></div>
            <div className="grid cards">
              {shown.map((e) => {
                const color = eventColor(e);
                return (
                  <article key={e.id} className="card entity" style={{ "--c": color }}>
                    <div className="strip" />
                    {e.coverImageUrl && <img className={`cover ${past ? "faded" : ""}`} src={e.coverImageUrl} alt="" loading="lazy" />}
                    <div className="body">
                      <div><Badge color={past ? undefined : color} icon={mdiCalendarOutline}>{eventWhen(e)}</Badge></div>
                      <h3>{e.title}</h3>
                      {e.location && <div className="meta"><Icon path={mdiMapMarkerOutline} size={16} /><span className="truncate">{e.location}</span></div>}
                      <div className="meta"><Icon path={mdiLayersOutline} size={16} /><span className="truncate">{e.ministries.map((m) => m.name).join(", ")}</span></div>
                      <div className="row between" style={{ marginTop: "auto", paddingTop: 8 }}>
                        {past ? <Button variant="outline" size="sm" icon={mdiChartBar} onClick={() => setStats(e)}>{tr("Resultados")}</Button> : <Badge color={color}>{tr("Em breve")}</Badge>}
                        <Link className="btn link sm" to={`/eventos/${e.id}`} aria-label={tr("Abrir {0}", e.title)}>{tr("Abrir")}<Icon path={mdiChevronRight} size={18} /></Link>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
            {!shown.length && <Empty icon={mdiCalendarStar} title={tr("Nada encontrado")}>{tr("Tente outra busca.")}</Empty>}
          </>
        );
      }}</Async>
      {stats && <StatisticsDialog event={stats} onClose={() => setStats(null)} />}
    </>
  );
}
