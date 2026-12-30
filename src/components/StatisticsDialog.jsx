import { useState } from "react";
import { mdiPlus, mdiTrashCanOutline } from "@mdi/js";
import { useAuth } from "../lib/auth";
import { api } from "../lib/api";
import { useLoad } from "../lib/useLoad";
import { formatNumber } from "../lib/format";
import { FOLLOW_UP } from "../lib/meta";
import { Async, Button, Dialog, Field, Input, Select, Switch, Textarea, useAction, useToast } from "./ui";
import { tr } from "../lib/i18n";

const COUNTS = [["membersCount", tr("Membros")], ["visitorsCount", tr("Visitantes")], ["childrenCount", tr("Crianças")], ["decisionsCount", tr("Decisões")], ["followUpCount", tr("Acompanhamentos")]];
const VISITOR = { name: "", phone: "", email: "", neighborhood: "", howKnewChurch: "", firstVisit: false, wantsContact: false, followUpStatus: "NOT_REQUESTED", notes: "" };

function Form({ report, event, onClose, onSaved }) {
  const { churchId } = useAuth();
  const toast = useToast();
  const [busy, run] = useAction();
  const [f, setF] = useState(() => ({
    ...Object.fromEntries(COUNTS.map(([k]) => [k, String(report?.[k] ?? 0)])), notes: report?.notes || "",
    visitors: (report?.visitors || []).map((v) => Object.fromEntries(Object.keys(VISITOR).map((k) => [k, v[k] ?? VISITOR[k]]))),
  }));
  const n = (k) => Number(f[k]) || 0;
  const setV = (i, patch) => setF((s) => ({ ...s, visitors: s.visitors.map((v, j) => (j === i ? { ...v, ...patch } : v)) }));

  const save = () => {
    if (f.visitors.length > n("visitorsCount")) return toast(tr("Há mais visitantes identificados do que o total de visitantes."), "error");
    return run(async () => {
      await api(`/churches/${churchId}/events/${event.id}/statistics`, { method: "PATCH", body: {
        ...f, ...Object.fromEntries(COUNTS.map(([k]) => [k, n(k)])),
        // E-mail vazio precisa ir como null: o back-end valida o formato do texto.
        visitors: f.visitors.map((v) => ({ ...v, email: v.email.trim() || null })),
      } });
      onSaved?.();
      onClose();
    }, tr("Resultados salvos."));
  };

  return (
    <Dialog title={tr("Resultados: {0}", event.title)} size="wide" onClose={onClose} onSubmit={save}
      footer={<><Button variant="outline" onClick={onClose}>{tr("Cancelar")}</Button><Button type="submit" loading={busy}>{tr("Salvar resultados")}</Button></>}>
      <div className="stack lg">
        <div className="grid" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(130px, 1fr))" }}>
          {COUNTS.map(([k, label]) => <Field key={k} label={label}><Input type="number" min={0} max={1000000} step={1} required value={f[k]} onValue={(v) => setF({ ...f, [k]: v })} /></Field>)}
        </div>
        <p>{tr("Total de presentes:")} <b>{formatNumber(n("membersCount") + n("visitorsCount") + n("childrenCount"))}</b></p>
        <section className="stack">
          <h3>{tr("Visitantes identificados ({0})", f.visitors.length)}</h3>
          {f.visitors.map((v, i) => (
            <fieldset key={i} className="card pad" style={{ padding: 16, boxShadow: "none" }}>
              <legend className="sr-only">{tr("Visitante {0}", i + 1)}</legend>
              <div className="form-grid">
                <Field className="s4" label={tr("Nome")}><Input required maxLength={120} value={v.name} onValue={(x) => setV(i, { name: x })} /></Field>
                <Field className="s4" label={tr("Telefone")}><Input maxLength={40} value={v.phone} onValue={(x) => setV(i, { phone: x })} /></Field>
                <Field className="s4" label={tr("E-mail")}><Input type="email" value={v.email} onValue={(x) => setV(i, { email: x })} /></Field>
                <Field className="s6" label={tr("Bairro")}><Input value={v.neighborhood} onValue={(x) => setV(i, { neighborhood: x })} /></Field>
                <Field className="s6" label={tr("Como conheceu a igreja")}><Input value={v.howKnewChurch} onValue={(x) => setV(i, { howKnewChurch: x })} /></Field>
                <div className="s4"><Switch label={tr("Primeira visita")} checked={v.firstVisit} onValue={(x) => setV(i, { firstVisit: x })} /></div>
                <div className="s4"><Switch label={tr("Quer contato")} checked={v.wantsContact} onValue={(x) => setV(i, { wantsContact: x, followUpStatus: x ? "PENDING" : "NOT_REQUESTED" })} /></div>
                {v.wantsContact && <Field className="s4" label={tr("Acompanhamento")}><Select value={v.followUpStatus} onValue={(x) => setV(i, { followUpStatus: x })}>{Object.entries(FOLLOW_UP).filter(([k]) => k !== "NOT_REQUESTED").map(([k, m]) => <option key={k} value={k}>{m.label}</option>)}</Select></Field>}
              </div>
              <Button variant="danger-text" size="sm" icon={mdiTrashCanOutline} onClick={() => setF({ ...f, visitors: f.visitors.filter((_, j) => j !== i) })}>{tr("Remover visitante")}</Button>
            </fieldset>
          ))}
          <div><Button variant="outline" size="sm" icon={mdiPlus} onClick={() => setF({ ...f, visitorsCount: String(Math.max(n("visitorsCount"), f.visitors.length + 1)), visitors: [...f.visitors, { ...VISITOR }] })}>{tr("Adicionar visitante")}</Button></div>
        </section>
        <Field label={tr("Observações")}><Textarea maxLength={2000} value={f.notes} onValue={(v) => setF({ ...f, notes: v })} /></Field>
      </div>
    </Dialog>
  );
}

export default function StatisticsDialog(props) {
  const { churchId } = useAuth();
  const state = useLoad(() => api(`/churches/${churchId}/events/${props.event.id}/statistics`), [props.event.id]);
  if (!state.data) return <Dialog title={tr("Resultados: {0}", props.event.title)} size="wide" onClose={props.onClose}><Async state={state}>{() => null}</Async></Dialog>;
  return <Form {...props} report={state.data.report} />;
}
