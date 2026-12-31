import { useState } from "react";
import { api, fetchMembers } from "../lib/api";
import { useAuth } from "../lib/auth";
import { useLoad } from "../lib/useLoad";
import { BRAND, CELL_TYPES, WEEK_DAYS } from "../lib/meta";
import { lower } from "../lib/terms";
import { Async, Button, ColorPicker, Dialog, Field, ImageInput, Input, Select, Textarea, useAction, useToast } from "./ui";
import { tr } from "../lib/i18n";

const TEXT = ["name", "description", "type", "meetingDay", "meetingTime", "city", "neighborhood", "street", "number", "complement", "reference"];

export default function CellForm({ cell, onClose, onSaved }) {
  const { churchId, terms } = useAuth();
  const toast = useToast();
  const [busy, run] = useAction();
  const [uploading, setUploading] = useState(false);
  const members = useLoad(fetchMembers, [churchId]);
  // Líder é identificado pelo usuário; cadastros antigos sem conta usam o id do membro.
  const personId = (p) => p?.userId || p?.id || "";
  const [f, setF] = useState(() => ({
    ...Object.fromEntries(TEXT.map((k) => [k, cell?.[k] || ""])),
    templateColor: cell?.templateColor || BRAND,
    photoUrl: cell?.photoUrl || null,
    leader: personId(cell?.leader),
    vice: personId(cell?.viceLeader),
  }));
  const set = (k) => (v) => setF((s) => ({ ...s, [k]: v }));
  const options = (list, value) => (value && !list.includes(value) ? [value, ...list] : list);

  const save = () => {
    if (f.leader && f.leader === f.vice) return toast(tr("{0} e vice precisam ser pessoas diferentes.", terms.cellLeader), "error");
    return run(async () => {
      const body = Object.fromEntries(TEXT.map((k) => [k, f[k].trim()]));
      Object.assign(body, { templateColor: f.templateColor, photoUrl: f.photoUrl, leaderUserId: f.leader || null, viceLeaderUserId: f.vice || null });
      onSaved(cell ? await api(`/cells/${cell.id}`, { method: "PATCH", body }) : await api("/cells", { method: "POST", body: { ...body, churchId } }));
    }, cell ? tr("Alterações salvas.") : tr("Cadastro criado."));
  };

  return (
    <Dialog title={cell ? tr("Editar {0}", lower(terms.cellOne)) : tr("Cadastrar {0}", lower(terms.cellOne))} color={f.templateColor} onClose={onClose} onSubmit={save}
      footer={<><Button variant="outline" onClick={onClose}>{tr("Cancelar")}</Button><Button type="submit" loading={busy} disabled={uploading || !members.data}>{tr("Salvar")}</Button></>}>
      <Async state={members}>{(people) => (
        <div className="form-grid">
          <Field className="s8" label={tr("Nome")}><Input required minLength={2} value={f.name} onValue={set("name")} /></Field>
          <Field className="s4" label={tr("Tipo")}><Select value={f.type} onValue={set("type")}><option value="">{tr("Não definido")}</option>{options(CELL_TYPES, f.type).map((t) => <option key={t} value={t}>{tr(t)}</option>)}</Select></Field>
          <Field className="s6" label={terms.cellLeader}><Select value={f.leader} onValue={set("leader")}><option value="">{tr("Não definido")}</option>{people.filter((p) => !p.isMinor).map((p) => <option key={p.id} value={personId(p)}>{p.name}</option>)}</Select></Field>
          <Field className="s6" label={tr("Vice ({0})", lower(terms.cellLeader))}><Select value={f.vice} onValue={set("vice")}><option value="">{tr("Não definido")}</option>{people.filter((p) => !p.isMinor).map((p) => <option key={p.id} value={personId(p)}>{p.name}</option>)}</Select></Field>
          <Field className="s6" label={tr("Dia ({0})", lower(terms.cellMeeting))}><Select value={f.meetingDay} onValue={set("meetingDay")}><option value="">{tr("Não definido")}</option>{options(WEEK_DAYS, f.meetingDay).map((d) => <option key={d} value={d}>{tr(d)}</option>)}</Select></Field>
          <Field className="s6" label={tr("Horário")}><Input type="time" value={f.meetingTime} onValue={set("meetingTime")} /></Field>
          <Field label={tr("Descrição")}><Textarea value={f.description} onValue={set("description")} /></Field>
          <Field className="s8" label={tr("Rua")}><Input value={f.street} onValue={set("street")} /></Field>
          <Field className="s4" label={tr("Número")}><Input value={f.number} onValue={set("number")} /></Field>
          <Field className="s6" label={tr("Bairro")}><Input value={f.neighborhood} onValue={set("neighborhood")} /></Field>
          <Field className="s6" label={tr("Cidade")}><Input value={f.city} onValue={set("city")} /></Field>
          <Field className="s6" label={tr("Complemento")}><Input value={f.complement} onValue={set("complement")} /></Field>
          <Field className="s6" label={tr("Ponto de referência")}><Input value={f.reference} onValue={set("reference")} /></Field>
          <div className="s6"><ImageInput label={tr("Foto de capa")} value={f.photoUrl} onValue={set("photoUrl")} onBusy={setUploading} /></div>
          <div className="s6"><ColorPicker value={f.templateColor} onValue={set("templateColor")} /></div>
        </div>
      )}</Async>
    </Dialog>
  );
}
