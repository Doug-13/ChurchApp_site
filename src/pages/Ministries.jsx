import { useState } from "react";
import { mdiAccountGroupOutline, mdiClose, mdiLayersOutline, mdiPlus, mdiTrashCanOutline } from "@mdi/js";
import { useAuth } from "../lib/auth";
import { api, fetchMembers, fetchMinistries } from "../lib/api";
import { useLoad } from "../lib/useLoad";
import { matches } from "../lib/format";
import { BRAND, DEFAULT_MINISTRY_ROLE, MINISTRY_ROLES, MINISTRY_TEMPLATES, ministryIcon, roleText, roleValue } from "../lib/meta";
import { lower } from "../lib/terms";
import { Async, Avatar, Button, Chip, ColorPicker, Dialog, Empty, Field, Icon, IconButton, Input, PageHeader, PersonPicker, Search, Textarea, Tile, useAction, useConfirm } from "../components/ui";
import { tr } from "../lib/i18n";

function Form({ ministry, people, onClose, onSaved }) {
  const { churchId, terms } = useAuth();
  const confirm = useConfirm();
  const [busy, run] = useAction();
  const [f, setF] = useState(() => ({
    name: ministry?.name || "", description: ministry?.description || "", color: ministry?.color || BRAND, icon: ministry?.icon || "account-group-outline",
    templateKey: ministry?.templateKey || null, customTypeLabel: ministry?.customTypeLabel || "", members: (ministry?.members || []).map((m) => ({ ...m, role: roleText(m.role || "") })),
  }));
  const set = (k) => (v) => setF((s) => ({ ...s, [k]: v }));
  const byId = new Map(people.map((p) => [p.id, p]));
  const path = `/churches/${churchId}/ministries`;

  const save = () => run(async () => {
    const body = {
      name: f.name.trim(), description: f.description.trim() || null, color: f.color, icon: f.icon, templateKey: f.templateKey,
      customTypeLabel: f.templateKey ? null : f.customTypeLabel.trim() || null,
      members: f.members.map((m) => ({ userId: m.userId, role: roleValue(m.role) || DEFAULT_MINISTRY_ROLE })),
    };
    await api(ministry ? `${path}/${ministry.id}` : path, { method: ministry ? "PATCH" : "POST", body });
    onSaved();
  }, ministry ? tr("Alterações salvas.") : tr("Cadastro criado."));

  const remove = async () => {
    if (!(await confirm({ title: tr("Excluir {0}?", ministry.name), action: tr("Excluir"), text: tr("A equipe é apagada e sai dos eventos em que estava. As pessoas continuam na igreja. Não dá para desfazer.") }))) return;
    run(async () => { await api(`${path}/${ministry.id}`, { method: "DELETE" }); onSaved(); }, tr("Cadastro excluído."));
  };

  return (
    <Dialog title={ministry ? ministry.name : tr("Cadastrar {0}", lower(terms.ministry))} color={f.color} onClose={onClose} onSubmit={save}
      footer={<>{ministry && <Button variant="danger-text" className="push" icon={mdiTrashCanOutline} disabled={busy} onClick={remove}>{tr("Excluir")}</Button>}<Button variant="outline" onClick={onClose}>{tr("Cancelar")}</Button><Button type="submit" loading={busy}>{tr("Salvar")}</Button></>}>
      <div className="stack lg">
        <fieldset className="stack sm">
          <legend className="legend" style={{ marginBottom: 8 }}>{tr("Tipo")}</legend>
          <div className="chips">
            {MINISTRY_TEMPLATES.map((t) => <Chip key={t.key} icon={t.path} color={t.color} active={f.templateKey === t.key} onClick={() => setF({ ...f, templateKey: t.key, icon: t.icon, color: t.color, name: f.name || t.label })}>{t.label}</Chip>)}
            <Chip active={!f.templateKey} onClick={() => setF({ ...f, templateKey: null, icon: "account-group-outline" })}>{tr("Outro")}</Chip>
          </div>
        </fieldset>
        <div className="form-grid">
          <Field className={f.templateKey ? "" : "s6"} label={tr("Nome")}><Input required value={f.name} onValue={set("name")} /></Field>
          {!f.templateKey && <Field className="s6" label={tr("Nome do tipo (opcional)")}><Input value={f.customTypeLabel} onValue={set("customTypeLabel")} placeholder={tr("Ex.: Casais")} /></Field>}
          <Field label={tr("Descrição")}><Textarea value={f.description} onValue={set("description")} /></Field>
          <ColorPicker value={f.color} onValue={set("color")} />
        </div>
        <section className="stack sm">
          <h3>{tr("Equipe ({0})", f.members.length)}</h3>
          <PersonPicker people={people} exclude={f.members.map((m) => m.userId)} placeholder={tr("Adicionar pessoa à equipe")} onPick={(p) => set("members")([...f.members, { userId: p.id, userName: p.name, role: "" }])} />
          <datalist id="funcoes">{MINISTRY_ROLES.map((r) => <option key={r} value={tr(r)} />)}</datalist>
          {f.members.map((m, i) => (
            <div key={m.userId} className="row"><Avatar name={m.userName} url={byId.get(m.userId)?.photoUrl} /><div className="grow truncate strong">{m.userName}</div>
              <Input list="funcoes" style={{ maxWidth: 200 }} aria-label={tr("Função de {0}", m.userName)} placeholder={tr("Função")} value={m.role} onValue={(role) => set("members")(f.members.map((x, j) => (j === i ? { ...x, role } : x)))} />
              <IconButton icon={mdiClose} label={tr("Remover {0}", m.userName)} onClick={() => set("members")(f.members.filter((x) => x.userId !== m.userId))} /></div>
          ))}
        </section>
      </div>
    </Dialog>
  );
}

export default function Ministries() {
  const { churchId, terms } = useAuth();
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(null);
  const [busy, run] = useAction();
  const list = useLoad(() => fetchMinistries(churchId), [churchId]);
  const members = useLoad(fetchMembers, [churchId]);
  const people = (members.data || []).filter((m) => m.userId).map((m) => ({ ...m, id: m.userId }));
  const add = <Button icon={mdiPlus} disabled={!members.data} onClick={() => setOpen({})}>{tr("Cadastrar {0}", lower(terms.ministry))}</Button>;
  const edit = (m) => run(async () => setOpen({ ministry: await api(`/churches/${churchId}/ministries/${m.id}`) }));
  return (
    <>
      <PageHeader title={terms.ministries} subtitle={tr("Equipes que servem na igreja e a função de cada pessoa.")}>{add}</PageHeader>
      <Async state={list}>{(all) => {
        const shown = all.filter((m) => matches(q, m.name, m.description));
        if (!all.length) return <Empty icon={mdiLayersOutline} title={tr("Nenhum cadastro ainda")} action={add}>{tr("Você precisa de pelo menos um para criar eventos.")}</Empty>;
        return (
          <>
            <div className="toolbar"><Search value={q} onValue={setQ} placeholder={tr("Buscar pelo nome")} /><span className="muted small">{tr("Mostrando {0} de {1}", shown.length, all.length)}</span></div>
            <div className="grid cards">
              {shown.map((m) => (
                <button key={m.id} type="button" className="card entity linked" style={{ "--c": m.color }} disabled={busy || !members.data} onClick={() => edit(m)}>
                  <div className="strip" />
                  <div className="body"><div className="row"><Tile icon={ministryIcon(m)} color={m.color} /><h3 className="grow">{m.name}</h3></div>
                    {m.description && <p className="muted small clamp">{m.description}</p>}
                    <div className="meta"><Icon path={mdiAccountGroupOutline} size={16} />{m.membersCount === 1 ? tr("1 pessoa") : tr("{0} pessoas", m.membersCount)}</div></div>
                </button>
              ))}
            </div>
            {!shown.length && <Empty icon={mdiLayersOutline} title={tr("Nada encontrado")}>{tr("Tente outra busca.")}</Empty>}
          </>
        );
      }}</Async>
      {open && <Form ministry={open.ministry} people={people} onClose={() => setOpen(null)} onSaved={() => { setOpen(null); list.reload(); }} />}
    </>
  );
}
