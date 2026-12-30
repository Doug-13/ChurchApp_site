import { useState } from "react";
import { Link } from "react-router-dom";
import { mdiCalendarCheckOutline, mdiCalendarOutline, mdiCheck, mdiClose, mdiMapMarkerOutline } from "@mdi/js";
import { useAuth } from "../lib/auth";
import { api } from "../lib/api";
import { useLoad } from "../lib/useLoad";
import { eventWhen, isPastEvent } from "../lib/format";
import { BRAND, roleText } from "../lib/meta";
import { lower, plural } from "../lib/terms";
import { Async, Badge, Button, Dialog, Empty, Field, Icon, PageHeader, Tabs, Textarea, useAction } from "../components/ui";
import { tr } from "../lib/i18n";

const STATUS = { CONFIRMED: [tr("Confirmado"), "#2DBF8A"], DECLINED: [tr("Recusado"), "#E84D4D"], PENDING: [tr("Sem resposta"), "#F5A623"] };

export default function Schedules() {
  const { churchId, terms } = useAuth();
  const [tab, setTab] = useState("proximas");
  const [declining, setDeclining] = useState(null);
  const [notes, setNotes] = useState("");
  const [busy, run] = useAction();
  const state = useLoad(async () => {
    const [events, services] = await Promise.all([api(`/churches/${churchId}/events/my-assignments`), api(`/churches/${churchId}/schedules/my`)]);
    // Escalas de serviço, sem evento, não têm resposta.
    const other = services.map((s) => { const d = new Date(s.date); return { key: s.assignmentId, roleName: s.roleName, info: s.notes, event: { title: s.title, dateLabel: d.toLocaleDateString("sv"), timeLabel: d.toTimeString().slice(0, 5) } }; });
    return [...events.map((e) => ({ ...e, key: e.eventId })), ...other].sort((a, b) => `${a.event.dateLabel}${a.event.timeLabel || ""}`.localeCompare(`${b.event.dateLabel}${b.event.timeLabel || ""}`));
  }, [churchId]);
  const answer = (a, status, why) => run(async () => {
    await api(`/churches/${churchId}/events/${a.eventId}/assignments/confirm`, { method: "PATCH", body: { status, notes: why?.trim() || undefined } });
    setDeclining(null);
    await state.reload();
  }, status === "CONFIRMED" ? tr("Presença confirmada.") : tr("Resposta enviada."));
  const title = tr("Minhas {0}", lower(plural(terms.schedule)));

  return (
    <>
      <PageHeader title={title} subtitle={tr("Onde você foi escalado. Sua resposta avisa os responsáveis.")} />
      <Tabs label={tr("Período")} value={tab} onValue={setTab} items={[{ id: "proximas", label: tr("Próximas") }, { id: "passadas", label: tr("Passadas") }]} />
      <Async state={state}>{(all) => {
        const past = tab === "passadas";
        let list = all.filter((a) => isPastEvent(a.event) === past);
        if (past) list = list.reverse();
        if (!list.length) return <Empty icon={mdiCalendarCheckOutline} title={past ? tr("Nada por aqui ainda") : tr("Você não está escalado")}>{past ? null : tr("Quando alguém colocar você em um evento, ele aparece aqui.")}</Empty>;
        return (
          <div className="grid cards">
            {list.map((a) => {
              const [label, color] = STATUS[a.status] || [];
              return (
                <article key={a.key} className="card entity" style={{ "--c": a.ministry?.color || BRAND }}>
                  <div className="strip" />
                  <div className="body">
                    <div className="row tight wrap"><Badge color={a.ministry?.color || BRAND}>{roleText(a.roleName)}</Badge>{label && <Badge color={color}>{label}</Badge>}</div>
                    <h3>{a.eventId ? <Link style={{ color: "inherit", textDecoration: "none" }} to={`/eventos/${a.eventId}`}>{a.event.title}</Link> : a.event.title}</h3>
                    <div className="meta"><Icon path={mdiCalendarOutline} size={16} />{eventWhen(a.event)}</div>
                    {a.event.location && <div className="meta"><Icon path={mdiMapMarkerOutline} size={16} /><span className="truncate">{a.event.location}</span></div>}
                    {(a.notes || a.info) && <p className="muted small">{a.notes || a.info}</p>}
                    {a.eventId && !past && (
                      <div className="row tight wrap" style={{ marginTop: "auto", paddingTop: 8 }}>
                        {a.status !== "CONFIRMED" && <Button size="sm" icon={mdiCheck} disabled={busy} onClick={() => answer(a, "CONFIRMED")}>{tr("Confirmar")}</Button>}
                        {a.status !== "DECLINED" && <Button variant="danger-text" size="sm" icon={mdiClose} disabled={busy} onClick={() => { setNotes(""); setDeclining(a); }}>{a.status === "CONFIRMED" ? tr("Não vou mais") : tr("Recusar")}</Button>}
                      </div>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        );
      }}</Async>
      {declining && (
        <Dialog title={tr("Recusar {0}?", declining.event.title)} size="narrow" color="var(--danger)" onClose={() => setDeclining(null)} onSubmit={() => answer(declining, "DECLINED", notes)}
          footer={<><Button variant="outline" onClick={() => setDeclining(null)}>{tr("Cancelar")}</Button><Button type="submit" variant="danger" loading={busy}>{tr("Recusar")}</Button></>}>
          <Field label={tr("Motivo (opcional)")} hint={tr("Os responsáveis recebem o motivo.")}><Textarea maxLength={300} value={notes} onValue={setNotes} /></Field>
        </Dialog>
      )}
    </>
  );
}
