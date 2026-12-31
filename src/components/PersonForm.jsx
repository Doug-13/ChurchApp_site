import { useState } from "react";
import { mdiTrashCanOutline } from "@mdi/js";
import { api } from "../lib/api";
import { useAuth } from "../lib/auth";
import { ageFrom, normalize, todayISO } from "../lib/format";
import { useLoad } from "../lib/useLoad";
import { Async, Badge, Banner, Button, Dialog, Field, Input, PersonPicker, useAction, useConfirm } from "./ui";
import { tr } from "../lib/i18n";

const TEXT = ["fullName", "phone", "email", "street", "number", "neighborhood", "city", "guardianName", "guardianPhone"];

// Cadastro de quem não tem conta no app. `person` é o item da lista de membros.
export default function PersonForm({ person, ...props }) {
  return person ? <Existing person={person} {...props} /> : <Form data={{}} isNew {...props} />;
}

function Existing({ person, ...props }) {
  const { churchId } = useAuth();
  const full = useLoad(() => api(`/churches/${churchId}/people/${person.id}`), [person.id]);
  if (full.data) return <Form data={full.data} {...props} />;
  return <Dialog title={person.name} onClose={props.onClose}><Async state={full}>{() => null}</Async></Dialog>;
}

function Form({ data, isNew, people, onClose, onSaved }) {
  const { churchId } = useAuth();
  const confirm = useConfirm();
  const [busy, run] = useAction();
  const [consent, setConsent] = useState(false);
  const [f, setF] = useState(() => ({ ...Object.fromEntries(TEXT.map((k) => [k, data[k] || ""])), birthday: (data.birthday || "").slice(0, 10) }));
  const set = (k) => (v) => setF((s) => ({ ...s, [k]: v }));
  const bind = (k) => ({ value: f[k], onValue: set(k) });

  const age = ageFrom(f.birthday);
  const minor = age !== null && age < 18;
  // As mesmas regras do back-end: o consentimento de um adulto não vale para uma criança.
  const needsConsent = isNew || !data.consentAt || (minor && !data.isMinor);
  const same = isNew && f.fullName.trim().length > 2 ? people.find((p) => normalize(p.name).trim() === normalize(f.fullName).trim()) : null;
  const path = `/churches/${churchId}/people${isNew ? "" : `/${data.id}`}`;

  const save = () => run(async () => {
    const body = { ...f, ...(needsConsent ? { consent } : {}) };
    await api(path, { method: isNew ? "POST" : "PATCH", body });
    onSaved();
  }, isNew ? tr("Pessoa cadastrada.") : tr("Alterações salvas."));

  const remove = async () => {
    const ok = await confirm({ title: tr("Excluir {0}?", data.fullName), action: tr("Excluir"), text: tr("Os dados pessoais são apagados e a pessoa sai das células. As presenças antigas continuam nos totais, sem o nome. Não dá para desfazer.") });
    if (ok) run(async () => { await api(path, { method: "DELETE" }); onSaved(); }, tr("Cadastro excluído."));
  };

  const link = async (account) => {
    const ok = await confirm({ title: tr("Unir à conta de {0}?", account.name), action: tr("Unir cadastros"), tone: "primary", text: tr("Células e presenças de {0} passam para a conta. Telefone, endereço e nascimento deste cadastro são apagados, e valem os dados do perfil da pessoa. Não dá para desfazer.", data.fullName) });
    if (ok) run(async () => { await api(`${path}/link`, { method: "POST", body: { userId: account.id } }); onSaved(); }, tr("Cadastros unidos."));
  };

  return (
    <Dialog title={isNew ? tr("Cadastrar pessoa sem conta") : data.fullName} onClose={onClose} onSubmit={save}
      footer={<>{!isNew && <Button variant="danger-text" icon={mdiTrashCanOutline} disabled={busy} onClick={remove} className="push">{tr("Excluir")}</Button>}<Button variant="outline" onClick={onClose}>{tr("Cancelar")}</Button><Button type="submit" loading={busy}>{tr("Salvar")}</Button></>}>
      <div className="stack lg">
        {isNew ? <Banner>{tr("Para quem não usa o app, como crianças e idosos sem celular. Telefone, endereço e nascimento só aparecem para a liderança.")}</Banner>
          : data.cells.length > 0 && <div className="chips">{data.cells.map((c) => <Badge key={c.id} color="#2DBF8A">{c.name}</Badge>)}</div>}
        <div className="form-grid">
          <Field className="s8" label={tr("Nome completo")}><Input required minLength={2} maxLength={120} autoFocus={isNew} {...bind("fullName")} /></Field>
          <Field className="s4" label={tr("Data de nascimento")}><Input type="date" min="1900-01-01" max={todayISO()} required={!!data.isMinor} {...bind("birthday")} /></Field>
          {same && <Banner kind="warn">{tr("Já existe alguém com este nome na lista. Confira antes de salvar.")}</Banner>}
          {minor && (
            <>
              <Field className="s6" label={tr("Nome do responsável")} hint={tr("Obrigatório para menores de 18 anos.")}><Input required maxLength={120} {...bind("guardianName")} /></Field>
              <Field className="s6" label={tr("Telefone do responsável")}><Input required type="tel" maxLength={40} {...bind("guardianPhone")} /></Field>
            </>
          )}
          <Field className="s6" label={tr("Telefone")}><Input type="tel" maxLength={40} {...bind("phone")} /></Field>
          <Field className="s6" label={tr("E-mail")}><Input type="email" maxLength={160} {...bind("email")} /></Field>
          <Field className="s8" label={tr("Rua")}><Input maxLength={120} {...bind("street")} /></Field>
          <Field className="s4" label={tr("Número")}><Input maxLength={20} {...bind("number")} /></Field>
          <Field className="s6" label={tr("Bairro")}><Input maxLength={80} {...bind("neighborhood")} /></Field>
          <Field className="s6" label={tr("Cidade")}><Input maxLength={80} {...bind("city")} /></Field>
        </div>
        {needsConsent && (
          <div className="consent">
            <label><input type="checkbox" required checked={consent} onChange={(e) => setConsent(e.target.checked)} /><span>{minor
              ? tr("O pai, a mãe ou o responsável legal autorizou a igreja a guardar estes dados.")
              : tr("A pessoa sabe deste cadastro e autorizou a igreja a guardar estes dados. Se tiver menos de 18 anos, informe a data de nascimento.")}</span></label>
          </div>
        )}
        {!isNew && !data.isMinor && (
          <details>
            <summary className="legend">{tr("A pessoa criou uma conta no app?")}</summary>
            <div className="stack sm" style={{ marginTop: 12 }}>
              <p className="muted small">{tr("Escolha a conta para juntar os dois cadastros e manter o histórico.")}</p>
              <PersonPicker people={people.filter((p) => p.userId).map((p) => ({ ...p, id: p.userId }))} placeholder={tr("Buscar a conta pelo nome ou e-mail")} onPick={link} />
            </div>
          </details>
        )}
      </div>
    </Dialog>
  );
}
