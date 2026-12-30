import { useState } from "react";
import { mdiAccountHeartOutline, mdiAccountMultipleOutline, mdiAccountPlusOutline, mdiChartBar, mdiDownload, mdiHandsPray, mdiPhoneOutline } from "@mdi/js";
import { useAuth } from "../lib/auth";
import { api } from "../lib/api";
import { useLoad } from "../lib/useLoad";
import { downloadCSV, formatDate, formatNumber, MONTHS, todayISO, whatsappLink } from "../lib/format";
import { FOLLOW_UP } from "../lib/meta";
import { lowerMonth } from "../lib/terms";
import BarChart from "../components/BarChart";
import StatisticsDialog from "../components/StatisticsDialog";
import { Async, Badge, Button, Empty, Input, PageHeader, Tile } from "../components/ui";
import { tr } from "../lib/i18n";

const Stat = ({ icon, color, value, label, note }) => <div className="card stat"><Tile icon={icon} color={color} /><div><b>{value}</b><span>{label}</span>{note && <div className="muted small">{note}</div>}</div></div>;
const versus = (current, previous) => {
  if (!previous) return null;
  const p = Math.round(((current - previous) / previous) * 100);
  return p === 0 ? tr("igual ao mês anterior") : tr("{0}{1}% em relação ao mês anterior", p > 0 ? "+" : "", p);
};

export default function Reports() {
  const { churchId } = useAuth();
  const [month, setMonth] = useState(todayISO().slice(0, 7));
  const [stats, setStats] = useState(null);
  const state = useLoad(() => api(`/churches/${churchId}/events/statistics/dashboard`, { query: { month } }), [churchId, month]);
  const name = tr("{0} de {1}", MONTHS[Number(month.slice(5)) - 1], month.slice(0, 4));
  return (
    <>
      <PageHeader title={tr("Relatórios")} subtitle={tr("Presença, visitantes e decisões nos eventos do mês.")}><Input type="month" required aria-label={tr("Mês")} style={{ width: 200 }} value={month} onValue={(v) => /^\d{4}-\d{2}$/.test(v) && setMonth(v)} /></PageHeader>
      <Async state={state}>{(d) => {
        if (!d.reportsCount) return <Empty icon={mdiChartBar} title={tr("Sem resultados em {0}", lowerMonth(name))}>{tr("Abra Eventos, escolha Realizados e registre os resultados de cada evento.")}</Empty>;
        const exportEvents = () => downloadCSV(`eventos-${month}.csv`, [tr("Data"), tr("Evento"), tr("Presentes"), tr("Membros"), tr("Visitantes"), tr("Crianças"), tr("Decisões"), tr("Acompanhamentos")], d.events.map((e) => [formatDate(e.event.dateLabel), e.event.title, e.totalAttendance, e.membersCount, e.visitorsCount, e.childrenCount, e.decisionsCount, e.followUpCount]));
        const exportVisitors = () => downloadCSV(`visitantes-${month}.csv`, [tr("Nome"), tr("Telefone"), "E-mail", tr("Bairro"), tr("Evento"), tr("Primeira visita"), tr("Acompanhamento")], d.visitors.map((v) => [v.name, v.phone, v.email, v.neighborhood, v.event.title, v.firstVisit ? tr("Sim") : tr("Não"), FOLLOW_UP[v.followUpStatus].label]));
        return (
          <div className="stack lg">
            <div className="grid stats">
              <Stat icon={mdiAccountMultipleOutline} value={formatNumber(d.totals.attendance)} label={tr("Presenças")} note={versus(d.totals.attendance, d.previousTotals.attendance)} />
              <Stat icon={mdiChartBar} color="#0EA5E9" value={formatNumber(d.indicators.averageAttendance)} label={tr("Média por evento")} />
              <Stat icon={mdiAccountPlusOutline} color="#F5A623" value={formatNumber(d.totals.visitors)} label={tr("Visitantes")} note={versus(d.totals.visitors, d.previousTotals.visitors)} />
              <Stat icon={mdiHandsPray} color="#14B8A6" value={formatNumber(d.totals.decisions)} label={tr("Decisões")} />
              <Stat icon={mdiPhoneOutline} color="#E84D4D" value={formatNumber(d.indicators.pendingContacts)} label={tr("Contatos pendentes")} />
            </div>
            <section className="card">
              <div className="card-head"><h2>{tr("Presença por evento")}</h2><Button variant="outline" size="sm" icon={mdiDownload} onClick={exportEvents}>{tr("Exportar planilha")}</Button></div>
              <div style={{ padding: "0 20px 16px" }}>
                <BarChart label={tr("Presença por evento em {0}", name)} data={d.events.map((e) => ({ id: e.event.id, title: e.event.title, value: e.totalAttendance, label: formatDate(e.event.dateLabel, { day: "2-digit", month: "2-digit" }), detail: tr("{0}: {1} presentes", formatDate(e.event.dateLabel), formatNumber(e.totalAttendance)) }))} />
              </div>
              <div className="table-wrap"><table>
                <thead><tr><th>{tr("Evento")}</th><th className="num">{tr("Presentes")}</th><th className="num">{tr("Membros")}</th><th className="num">{tr("Visitantes")}</th><th className="num">{tr("Crianças")}</th><th className="num">{tr("Decisões")}</th></tr></thead>
                <tbody>{d.events.map((e) => <tr key={e.event.id} className="click" onClick={() => setStats(e.event)}><td><button type="button" className="link-cell">{e.event.title}</button><div className="muted small">{formatDate(e.event.dateLabel)}</div></td><td className="num strong">{formatNumber(e.totalAttendance)}</td><td className="num">{formatNumber(e.membersCount)}</td><td className="num">{formatNumber(e.visitorsCount)}</td><td className="num">{formatNumber(e.childrenCount)}</td><td className="num">{formatNumber(e.decisionsCount)}</td></tr>)}</tbody>
              </table></div>
            </section>
            <section className="card">
              <div className="card-head"><h2>{tr("Visitantes identificados")}</h2>{d.visitors.length > 0 && <Button variant="outline" size="sm" icon={mdiDownload} onClick={exportVisitors}>{tr("Exportar planilha")}</Button>}</div>
              {d.visitors.length ? (
                <div className="table-wrap"><table>
                  <thead><tr><th>{tr("Nome")}</th><th>{tr("Telefone")}</th><th>{tr("Bairro")}</th><th>{tr("Evento")}</th><th>{tr("Acompanhamento")}</th></tr></thead>
                  <tbody>{d.visitors.map((v) => { const link = whatsappLink(v.phone); return <tr key={v.id}><td className="strong">{v.name}{v.firstVisit && <> <Badge color="#4158D0">{tr("1ª visita")}</Badge></>}</td><td>{link ? <a href={link} target="_blank" rel="noreferrer">{v.phone}</a> : v.phone}</td><td>{v.neighborhood}</td><td>{v.event.title}</td><td><Badge color={FOLLOW_UP[v.followUpStatus].color}>{FOLLOW_UP[v.followUpStatus].label}</Badge></td></tr>; })}</tbody>
                </table></div>
              ) : <Empty icon={mdiAccountHeartOutline} title={tr("Nenhum visitante identificado")}>{tr("Cadastre nome e telefone dos visitantes nos resultados do evento.")}</Empty>}
            </section>
          </div>
        );
      }}</Async>
      {stats && <StatisticsDialog event={stats} onClose={() => setStats(null)} onSaved={state.reload} />}
    </>
  );
}
