import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  mdiAccountRemoveOutline, mdiCalendarCheckOutline, mdiChevronLeft, mdiClockOutline, mdiClose, mdiMapMarkerOutline, mdiPencilOutline, mdiPlus, mdiTrashCanOutline,
} from "@mdi/js";
import { useAuth } from "../lib/auth";
import { api, fetchMembers } from "../lib/api";
import { useLoad } from "../lib/useLoad";
import { cellWhen, formatDate, matches, todayISO } from "../lib/format";
import { BRAND } from "../lib/meta";
import { lower } from "../lib/terms";
import CellForm from "../components/CellForm";
import { Async, Avatar, Badge, Banner, Button, Dialog, Empty, Field, Icon, IconButton, Input, Loading, PageHeader, PersonPicker, Search, Textarea, useAction, useConfirm } from "../components/ui";
import { tr } from "../lib/i18n";

const blank = (cell) => ({ meetingTime: cell.meetingTime || "", notes: "", present: new Set(), visitors: [] });

function MeetingDialog({ cell, meetings, initialDate, onClose, onSaved }) {
  const { terms } = useAuth();
  const [busy, run] = useAction();
  const [date, setDate] = useState(initialDate || todayISO());
  const [f, setF] = useState(null);
  // O back-end guarda um registro por dia. Se já existe, abre para edição em vez de sobrescrever.
  const existing = meetings.find((m) => m.meetingDateLabel === date);
  const existingId = existing?.id;

  useEffect(() => {
    let alive = true;
    if (!existingId) { setF(blank(cell)); return; }
    setF(null);
    run(async () => {
      const m = await api(`/cells/${cell.id}/meetings/${existingId}`);
      if (alive) setF({ meetingTime: m.meetingTime || "", notes: m.notes || "", present: new Set(m.presences.filter((p) => p.present).map((p) => p.memberId)), visitors: m.visitors.map((v) => ({ name: v.name, phone: v.phone || "", present: v.present })) });
    }).then((ok) => { if (!ok && alive) onClose(); });
    return () => { alive = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [existingId, date]);

  const toggle = (id) => setF((s) => { const present = new Set(s.present); if (!present.delete(id)) present.add(id); return { ...s, present }; });
  const visitor = (i, k, v) => setF((s) => ({ ...s, visitors: s.visitors.map((x, j) => (j === i ? { ...x, [k]: v } : x)) }));
  const memberIds = new Set(cell.members.map((m) => m.id));
  // Quem saiu do grupo depois do registro não pode ser reenviado: o back-end recusa.
  const gone = f ? [...f.present].filter((id) => !memberIds.has(id)).length : 0;

  const save = () => run(async () => {
    await api(`/cells/${cell.id}/meetings`, { method: "POST", body: {
      meetingDate: `${date}T12:00:00.000Z`, meetingTime: f.meetingTime || null, notes: f.notes.trim() || null,
      presentMemberIds: [...f.present].filter((id) => memberIds.has(id)), visitors: f.visitors.filter((v) => v.name.trim()),
    } });
    onSaved();
  }, tr("Presença salva."));

  return (
    <Dialog title={existing ? tr("Editar {0}", lower(terms.cellMeeting)) : tr("Registrar {0}", lower(terms.cellMeeting))} color={cell.templateColor} onClose={onClose} onSubmit={save}
      footer={<><Button variant="outline" onClick={onClose}>{tr("Cancelar")}</Button><Button type="submit" loading={busy} disabled={!f}>{tr("Salvar presença")}</Button></>}>
      <div className="stack lg">
        <div className="form-grid">
          <Field className="s6" label={tr("Data")}><Input type="date" required max={todayISO()} value={date} onValue={setDate} /></Field>
          {f && <Field className="s6" label={tr("Horário")}><Input type="time" value={f.meetingTime} onValue={(v) => setF({ ...f, meetingTime: v })} /></Field>}
        </div>
        {!f ? <Loading /> : (
          <>
            {existing && !initialDate && <Banner>{tr("Já existe um registro neste dia. Você está editando esse registro.")}</Banner>}
            {gone > 0 && <Banner kind="warn">{tr("{0} se você salvar.", gone === 1 ? tr("1 pessoa presente neste dia já saiu do grupo e não será mantida") : tr("{0} pessoas presentes neste dia já saíram do grupo e não serão mantidas", gone))}</Banner>}
            <fieldset>
              <legend className="legend">{tr("Quem estava presente ({0} de {1})", [...f.present].filter((id) => memberIds.has(id)).length, cell.members.length)}</legend>
              {cell.members.map((m) => (
                <label key={m.id} className="person-line"><input type="checkbox" checked={f.present.has(m.id)} onChange={() => toggle(m.id)} /><Avatar name={m.name} url={m.photoUrl} size="xs" />{m.name}</label>
              ))}
              {!cell.members.length && <p className="muted">{tr("Adicione participantes antes de marcar presença.")}</p>}
            </fieldset>
            <fieldset className="stack sm">
              <legend className="legend" style={{ marginBottom: 8 }}>{tr("Visitantes ({0})", f.visitors.length)}</legend>
              {f.visitors.map((v, i) => (
                <div className="row" key={i}><Input required aria-label={tr("Nome do visitante")} placeholder={tr("Nome")} maxLength={120} value={v.name} onValue={(x) => visitor(i, "name", x)} /><Input aria-label={tr("Telefone do visitante")} placeholder={tr("Telefone")} maxLength={40} value={v.phone} onValue={(x) => visitor(i, "phone", x)} /><IconButton icon={mdiClose} label={tr("Remover visitante")} onClick={() => setF({ ...f, visitors: f.visitors.filter((_, j) => j !== i) })} /></div>
              ))}
              <div><Button variant="outline" size="sm" icon={mdiPlus} onClick={() => setF({ ...f, visitors: [...f.visitors, { name: "", phone: "", present: true }] })}>{tr("Adicionar visitante")}</Button></div>
            </fieldset>
            <Field label={tr("Observações")}><Textarea value={f.notes} onValue={(v) => setF({ ...f, notes: v })} /></Field>
          </>
        )}
      </div>
    </Dialog>
  );
}

export default function CellDetail() {
  const { id } = useParams();
  const { terms, churchId } = useAuth();
  const navigate = useNavigate();
  const confirm = useConfirm();
  const [busy, run] = useAction();
  const [editing, setEditing] = useState(false);
  const [meeting, setMeeting] = useState(null);
  const [q, setQ] = useState("");
  const cell = useLoad(() => api(`/cells/${id}`), [id]);
  const meetings = useLoad(() => api(`/cells/${id}/meetings`), [id]);
  const people = useLoad(fetchMembers, [churchId]);

  const remove = async (c) => {
    if (!(await confirm({ title: tr("Excluir {0}?", c.name), action: tr("Excluir"), text: tr("Os participantes continuam na igreja, mas todo o histórico de presença deste grupo é apagado. Não dá para desfazer.") }))) return;
    if (await run(() => api(`/cells/${id}`, { method: "DELETE" }), tr("Cadastro excluído."))) navigate("/celulas");
  };
  const removeMember = async (m) => {
    if (!(await confirm({ title: tr("Remover {0}?", m.name), action: tr("Remover"), text: tr("A pessoa sai do grupo, mas continua na igreja.") }))) return;
    run(async () => { await api(`/cells/${id}/members/${m.id}`, { method: "DELETE" }); cell.reload(); }, tr("Participante removido."));
  };

  return (
    <>
      <Link className="back" to="/celulas"><Icon path={mdiChevronLeft} size={18} />{terms.cells}</Link>
      <Async state={cell}>{(c) => (
        <>
          <PageHeader title={c.name} subtitle={c.description}>
            <Button variant="danger-text" icon={mdiTrashCanOutline} disabled={busy} onClick={() => remove(c)}>{tr("Excluir")}</Button>
            <Button variant="outline" icon={mdiPencilOutline} onClick={() => setEditing(true)}>{tr("Editar")}</Button>
            <Button icon={mdiCalendarCheckOutline} disabled={!meetings.data} onClick={() => setMeeting({})}>{tr("Registrar {0}", lower(terms.cellMeeting))}</Button>
          </PageHeader>
          <div className="chips" style={{ marginBottom: 20 }}>
            {c.type && <Badge color={c.templateColor || BRAND}>{tr(c.type)}</Badge>}
            {(c.meetingDay || c.meetingTime) && <Badge color="#F5A623" icon={mdiClockOutline}>{cellWhen(c)}</Badge>}
            {(c.street || c.neighborhood || c.city) && <Badge color="#0EA5E9" icon={mdiMapMarkerOutline}>{[c.street, c.number, c.neighborhood, c.city].filter(Boolean).join(", ")}</Badge>}
          </div>
          <div className="grid two" style={{ alignItems: "start" }}>
            <section className="card">
              <div className="card-head"><h2>{tr("Participantes ({0})", c.members.length)}</h2></div>
              <div style={{ padding: "0 20px 12px" }}>
                <PersonPicker people={(people.data || []).map((p) => ({ ...p, id: p.userId || p.id }))} exclude={c.members.flatMap((m) => [m.id, m.userId])} placeholder={tr("Adicionar pessoa da igreja")}
                  onPick={(p) => run(async () => { await api(`/cells/${id}/members`, { method: "POST", body: { memberId: p.id } }); cell.reload(); }, tr("{0} agora participa.", p.name))} />
              </div>
              <ul className="list">
                {c.members.map((m) => {
                  const lead = m.id === c.leaderId ? terms.cellLeader : m.id === c.viceLeaderId ? tr("Vice ({0})", lower(terms.cellLeader)) : null;
                  return <li key={m.id}><Avatar name={m.name} url={m.photoUrl} /><div className="grow"><div className="strong truncate">{m.name}</div><div className="muted small truncate">{m.email || m.phone}</div></div>{lead ? <Badge color="#2DBF8A">{lead}</Badge> : <IconButton icon={mdiAccountRemoveOutline} label={tr("Remover {0}", m.name)} disabled={busy} onClick={() => removeMember(m)} />}</li>;
                })}
              </ul>
              {!c.members.length && <Empty icon={mdiPlus} title={tr("Sem participantes")}>{tr("Use a busca acima para adicionar.")}</Empty>}
            </section>
            <section className="card">
              <div className="card-head"><h2>{tr("Histórico de presença")}</h2></div>
              <Async state={meetings}>{(list) => list.length ? (
                <>{list.length > 5 && <div style={{ padding: "0 20px 8px" }}><Search value={q} onValue={setQ} placeholder={tr("Buscar por data ou observação")} /></div>}<div className="table-wrap"><table>
                  <thead><tr><th>{tr("Data")}</th><th className="num">{tr("Presentes")}</th><th className="num">{tr("Visitantes")}</th></tr></thead>
                  <tbody>{list.filter((m) => matches(q, formatDate(m.meetingDateLabel), m.meetingDateLabel.split("-").reverse().join("/"), m.meetingTime, m.notes)).map((m) => <tr key={m.id} className="click" onClick={() => setMeeting({ date: m.meetingDateLabel })}><td><button type="button" className="link-cell">{formatDate(m.meetingDateLabel)}</button>{m.createdBy?.name && <div className="muted small">{tr("por {0}", m.createdBy.name)}</div>}{m.notes && <div className="muted small clamp">{m.notes}</div>}</td><td className="num">{m.summary.total}</td><td className="num">{m.summary.visitantes}</td></tr>)}</tbody>
                </table></div></>
              ) : <Empty icon={mdiCalendarCheckOutline} title={tr("Nenhum registro ainda")}>{tr("Registre a presença para acompanhar o grupo.")}</Empty>}</Async>
            </section>
          </div>
          {editing && <CellForm cell={c} onClose={() => setEditing(false)} onSaved={() => { setEditing(false); cell.reload(); }} />}
          {meeting && <MeetingDialog cell={c} meetings={meetings.data} initialDate={meeting.date} onClose={() => setMeeting(null)} onSaved={() => { setMeeting(null); meetings.reload(); }} />}
        </>
      )}</Async>
    </>
  );
}
