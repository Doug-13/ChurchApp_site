import { useState } from "react";
import { useAuth } from "../lib/auth";
import { api, fetchMinistries } from "../lib/api";
import { useLoad } from "../lib/useLoad";
import { dedupeById, eventWhen, isPastEvent } from "../lib/format";
import { ministryIcon } from "../lib/meta";
import { REPERTOIRE_STATUS, VISIBILITY } from "../lib/music";
import { lower } from "../lib/terms";
import { Async, Button, Chip, Dialog, Field, Input, Select, Switch, Textarea, useAction, useToast } from "./ui";
import { tr } from "../lib/i18n";

export default function RepertoireForm({ repertoire, eventId, onClose, onSaved }) {
  const { churchId, terms } = useAuth();
  const toast = useToast();
  const [busy, run] = useAction();
  const data = useLoad(async () => {
    const [ministries, events] = await Promise.all([fetchMinistries(churchId), api(`/churches/${churchId}/events`)]);
    return { ministries, events: dedupeById(events) };
  }, [churchId]);
  const [f, setF] = useState({
    title: repertoire?.title || "", description: repertoire?.description || "", status: repertoire?.status || "DRAFT", visibility: repertoire?.visibility || "PRIVATE",
    ministryIds: repertoire?.visibleToMinistries?.map((m) => m.ministryId) || [], eventId: repertoire ? repertoire.eventId || "" : eventId || "",
    allowAssignedMembers: repertoire?.allowAssignedMembers ?? true, showInEventDetails: repertoire?.showInEventDetails ?? !!eventId,
  });
  const set = (k) => (v) => setF((s) => ({ ...s, [k]: v }));

  const save = () => {
    if (f.visibility === "MINISTRY" && !f.ministryIds.length) return toast(tr("Escolha quem pode ver o repertório."), "error");
    return run(async () => {
      const path = `/churches/${churchId}/repertoires`;
      const body = {
        title: f.title.trim(), description: f.description.trim(), status: f.status, visibility: f.visibility, eventId: f.eventId || null,
        allowAssignedMembers: f.allowAssignedMembers, showInEventDetails: !!f.eventId && f.showInEventDetails,
        ...(f.visibility === "MINISTRY" ? { ministryVisibilityIds: f.ministryIds } : {}),
      };
      onSaved(await api(repertoire ? `${path}/${repertoire.id}` : path, { method: repertoire ? "PATCH" : "POST", body }));
    }, repertoire ? tr("Repertório atualizado.") : tr("Repertório criado."));
  };

  return (
    <Dialog title={repertoire ? tr("Editar repertório") : tr("Criar repertório")} onClose={onClose} onSubmit={save}
      footer={<><Button variant="outline" onClick={onClose}>{tr("Cancelar")}</Button><Button type="submit" loading={busy} disabled={!data.data}>{repertoire ? tr("Salvar") : tr("Criar repertório")}</Button></>}>
      <Async state={data}>{({ ministries, events }) => {
        const options = events.filter((e) => !isPastEvent(e) || e.id === f.eventId);
        // Eventos que a conta não enxerga continuam ligados ao repertório.
        const hidden = f.eventId && !options.some((e) => e.id === f.eventId);
        return (
          <div className="form-grid">
            <Field label={tr("Nome")}><Input required maxLength={160} value={f.title} onValue={set("title")} /></Field>
            <Field label={tr("Descrição")}><Textarea style={{ minHeight: 80 }} value={f.description} onValue={set("description")} /></Field>
            <Field className="s6" label={tr("Situação")}><Select value={f.status} onValue={set("status")}>{Object.entries(REPERTOIRE_STATUS).map(([k, m]) => <option key={k} value={k}>{m.label}</option>)}</Select></Field>
            <Field className="s6" label={tr("Evento (opcional)")}><Select value={f.eventId} onValue={set("eventId")}><option value="">{tr("Nenhum")}</option>{hidden && <option value={f.eventId}>{repertoire?.event?.title || tr("Evento atual")}</option>}{options.map((e) => <option key={e.id} value={e.id}>{e.title}, {eventWhen(e)}</option>)}</Select></Field>
            <fieldset className="stack sm">
              <legend className="legend">{tr("Quem pode ver")}</legend>
              <div className="chips">{Object.entries(VISIBILITY).map(([k, m]) => <Chip key={k} icon={m.icon} color={m.color} active={f.visibility === k} onClick={() => set("visibility")(k)}>{m.label}</Chip>)}</div>
              {f.visibility === "MINISTRY" && (ministries.length ? <div className="chips">{ministries.map((m) => <Chip key={m.id} icon={ministryIcon(m)} color={m.color} active={f.ministryIds.includes(m.id)} onClick={() => set("ministryIds")(f.ministryIds.includes(m.id) ? f.ministryIds.filter((x) => x !== m.id) : [...f.ministryIds, m.id])}>{m.name}</Chip>)}</div> : <p className="muted">{tr("Cadastre um item em {0} primeiro.", lower(terms.ministries))}</p>)}
              {f.visibility === "ALL" && <p className="muted small">{tr("Aparece em \"Cante com a gente\", no app.")}</p>}
              {f.visibility === "MINISTRY" && <p className="muted small">{tr("Se você não fizer parte de uma das equipes escolhidas, o repertório também deixa de aparecer para você.")}</p>}
            </fieldset>
            <div>
              <Switch label={tr("Liberar para quem está na escala")} hint={tr("Quem está escalado no evento vê o repertório, mesmo fora das equipes.")} checked={f.allowAssignedMembers} onValue={set("allowAssignedMembers")} />
              {f.eventId && <Switch label={tr("Mostrar nos detalhes do evento")} checked={f.showInEventDetails} onValue={set("showInEventDetails")} />}
            </div>
          </div>
        );
      }}</Async>
    </Dialog>
  );
}
