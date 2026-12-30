import { useState } from "react";
import { mdiAccountHeartOutline, mdiAccountMultipleOutline, mdiAccountPlusOutline, mdiChartBar, mdiDownload, mdiHandsPray, mdiPhoneOutline } from "@mdi/js";
import { useAuth } from "../lib/auth";
import { api } from "../lib/api";
import { useLoad } from "../lib/useLoad";
import { downloadCSV, formatDate, formatNumber, MONTHS, todayISO, whatsappLink } from "../lib/format";
import { FOLLOW_UP } from "../lib/meta";
import BarChart from "../components/BarChart";
import StatisticsDialog from "../components/StatisticsDialog";
import { Async, Badge, Button, Empty, Input, PageHeader, Tile } from "../components/ui";

const Stat = ({ icon, color, value, label, note }) => <div className="card stat"><Tile icon={icon} color={color} /><div><b>{value}</b><span>{label}</span>{note && <div className="muted small">{note}</div>}</div></div>;
const versus = (current, previous) => {
  if (!previous) return null;
  const p = Math.round(((current - previous) / previous) * 100);
  return p === 0 ? "igual ao mês anterior" : `${p > 0 ? "+" : ""}${p}% em relação ao mês anterior`;
};

export default function Reports() {
  const { churchId } = useAuth();
  const [month, setMonth] = useState(todayISO().slice(0, 7));
  const [stats, setStats] = useState(null);
  const state = useLoad(() => api(`/churches/${churchId}/events/statistics/dashboard`, { query: { month } }), [churchId, month]);
  const name = `${MONTHS[Number(month.slice(5)) - 1]} de ${month.slice(0, 4)}`;
  return (
    <>
      <PageHeader title="Relatórios" subtitle="Presença, visitantes e decisões nos eventos do mês."><Input type="month" required aria-label="Mês" style={{ width: 200 }} value={month} onValue={(v) => /^\d{4}-\d{2}$/.test(v) && setMonth(v)} /></PageHeader>
      <Async state={state}>{(d) => {
        if (!d.reportsCount) return <Empty icon={mdiChartBar} title={`Sem resultados em ${name.toLowerCase()}`}>Abra Eventos, escolha Realizados e registre os resultados de cada evento.</Empty>;
        const exportEvents = () => downloadCSV(`eventos-${month}.csv`, ["Data", "Evento", "Presentes", "Membros", "Visitantes", "Crianças", "Decisões", "Acompanhamentos"], d.events.map((e) => [formatDate(e.event.dateLabel), e.event.title, e.totalAttendance, e.membersCount, e.visitorsCount, e.childrenCount, e.decisionsCount, e.followUpCount]));
        const exportVisitors = () => downloadCSV(`visitantes-${month}.csv`, ["Nome", "Telefone", "E-mail", "Bairro", "Evento", "Primeira visita", "Acompanhamento"], d.visitors.map((v) => [v.name, v.phone, v.email, v.neighborhood, v.event.title, v.firstVisit ? "Sim" : "Não", FOLLOW_UP[v.followUpStatus].label]));
        return (
          <div className="stack lg">
            <div className="grid stats">
              <Stat icon={mdiAccountMultipleOutline} value={formatNumber(d.totals.attendance)} label="Presenças" note={versus(d.totals.attendance, d.previousTotals.attendance)} />
              <Stat icon={mdiChartBar} color="#0EA5E9" value={formatNumber(d.indicators.averageAttendance)} label="Média por evento" />
              <Stat icon={mdiAccountPlusOutline} color="#F5A623" value={formatNumber(d.totals.visitors)} label="Visitantes" note={versus(d.totals.visitors, d.previousTotals.visitors)} />
              <Stat icon={mdiHandsPray} color="#14B8A6" value={formatNumber(d.totals.decisions)} label="Decisões" />
              <Stat icon={mdiPhoneOutline} color="#E84D4D" value={formatNumber(d.indicators.pendingContacts)} label="Contatos pendentes" />
            </div>
            <section className="card">
              <div className="card-head"><h2>Presença por evento</h2><Button variant="outline" size="sm" icon={mdiDownload} onClick={exportEvents}>Exportar planilha</Button></div>
              <div style={{ padding: "0 20px 16px" }}>
                <BarChart label={`Presença por evento em ${name}`} data={d.events.map((e) => ({ id: e.event.id, title: e.event.title, value: e.totalAttendance, label: formatDate(e.event.dateLabel, { day: "2-digit", month: "2-digit" }), detail: `${formatDate(e.event.dateLabel)}: ${formatNumber(e.totalAttendance)} presentes` }))} />
              </div>
              <div className="table-wrap"><table>
                <thead><tr><th>Evento</th><th className="num">Presentes</th><th className="num">Membros</th><th className="num">Visitantes</th><th className="num">Crianças</th><th className="num">Decisões</th></tr></thead>
                <tbody>{d.events.map((e) => <tr key={e.event.id} className="click" onClick={() => setStats(e.event)}><td><button type="button" className="link-cell">{e.event.title}</button><div className="muted small">{formatDate(e.event.dateLabel)}</div></td><td className="num strong">{formatNumber(e.totalAttendance)}</td><td className="num">{formatNumber(e.membersCount)}</td><td className="num">{formatNumber(e.visitorsCount)}</td><td className="num">{formatNumber(e.childrenCount)}</td><td className="num">{formatNumber(e.decisionsCount)}</td></tr>)}</tbody>
              </table></div>
            </section>
            <section className="card">
              <div className="card-head"><h2>Visitantes identificados</h2>{d.visitors.length > 0 && <Button variant="outline" size="sm" icon={mdiDownload} onClick={exportVisitors}>Exportar planilha</Button>}</div>
              {d.visitors.length ? (
                <div className="table-wrap"><table>
                  <thead><tr><th>Nome</th><th>Telefone</th><th>Bairro</th><th>Evento</th><th>Acompanhamento</th></tr></thead>
                  <tbody>{d.visitors.map((v) => { const link = whatsappLink(v.phone); return <tr key={v.id}><td className="strong">{v.name}{v.firstVisit && <> <Badge color="#4158D0">1ª visita</Badge></>}</td><td>{link ? <a href={link} target="_blank" rel="noreferrer">{v.phone}</a> : v.phone}</td><td>{v.neighborhood}</td><td>{v.event.title}</td><td><Badge color={FOLLOW_UP[v.followUpStatus].color}>{FOLLOW_UP[v.followUpStatus].label}</Badge></td></tr>; })}</tbody>
                </table></div>
              ) : <Empty icon={mdiAccountHeartOutline} title="Nenhum visitante identificado">Cadastre nome e telefone dos visitantes nos resultados do evento.</Empty>}
            </section>
          </div>
        );
      }}</Async>
      {stats && <StatisticsDialog event={stats} onClose={() => setStats(null)} onSaved={state.reload} />}
    </>
  );
}
