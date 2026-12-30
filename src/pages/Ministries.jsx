import { useState } from "react";
import { mdiAccountGroupOutline, mdiClose, mdiLayersOutline, mdiPlus, mdiTrashCanOutline } from "@mdi/js";
import { useAuth } from "../lib/auth";
import { api, fetchMembers, fetchMinistries } from "../lib/api";
import { useLoad } from "../lib/useLoad";
import { matches } from "../lib/format";
import { BRAND, MINISTRY_ROLES, MINISTRY_TEMPLATES, ministryIcon } from "../lib/meta";
import { lower } from "../lib/terms";
import { Async, Avatar, Button, Chip, ColorPicker, Dialog, Empty, Field, Icon, IconButton, Input, PageHeader, PersonPicker, Search, Textarea, Tile, useAction, useConfirm } from "../components/ui";

function Form({ ministry, people, onClose, onSaved }) {
  const { churchId, terms } = useAuth();
  const confirm = useConfirm();
  const [busy, run] = useAction();
  const [f, setF] = useState(() => ({
    name: ministry?.name || "", description: ministry?.description || "", color: ministry?.color || BRAND, icon: ministry?.icon || "account-group-outline",
    templateKey: ministry?.templateKey || null, customTypeLabel: ministry?.customTypeLabel || "", members: ministry?.members || [],
  }));
  const set = (k) => (v) => setF((s) => ({ ...s, [k]: v }));
  const byId = new Map(people.map((p) => [p.id, p]));
  const path = `/churches/${churchId}/ministries`;

  const save = () => run(async () => {
    const body = {
      name: f.name.trim(), description: f.description.trim() || null, color: f.color, icon: f.icon, templateKey: f.templateKey,
      customTypeLabel: f.templateKey ? null : f.customTypeLabel.trim() || null,
      members: f.members.map((m) => ({ userId: m.userId, role: m.role.trim() || "Participante" })),
    };
    await api(ministry ? `${path}/${ministry.id}` : path, { method: ministry ? "PATCH" : "POST", body });
    onSaved();
  }, ministry ? "Alterações salvas." : "Cadastro criado.");

  const remove = async () => {
    if (!(await confirm({ title: `Excluir ${ministry.name}?`, action: "Excluir", text: "A equipe é apagada e sai dos eventos em que estava. As pessoas continuam na igreja. Não dá para desfazer." }))) return;
    run(async () => { await api(`${path}/${ministry.id}`, { method: "DELETE" }); onSaved(); }, "Cadastro excluído.");
  };

  return (
    <Dialog title={ministry ? ministry.name : `Cadastrar ${lower(terms.ministry)}`} color={f.color} onClose={onClose} onSubmit={save}
      footer={<>{ministry && <Button variant="danger-text" className="push" icon={mdiTrashCanOutline} disabled={busy} onClick={remove}>Excluir</Button>}<Button variant="outline" onClick={onClose}>Cancelar</Button><Button type="submit" loading={busy}>Salvar</Button></>}>
      <div className="stack lg">
        <fieldset className="stack sm">
          <legend className="legend" style={{ marginBottom: 8 }}>Tipo</legend>
          <div className="chips">
            {MINISTRY_TEMPLATES.map((t) => <Chip key={t.key} icon={t.path} color={t.color} active={f.templateKey === t.key} onClick={() => setF({ ...f, templateKey: t.key, icon: t.icon, color: t.color, name: f.name || t.label })}>{t.label}</Chip>)}
            <Chip active={!f.templateKey} onClick={() => setF({ ...f, templateKey: null, icon: "account-group-outline" })}>Outro</Chip>
          </div>
        </fieldset>
        <div className="form-grid">
          <Field className={f.templateKey ? "" : "s6"} label="Nome"><Input required value={f.name} onValue={set("name")} /></Field>
          {!f.templateKey && <Field className="s6" label="Nome do tipo (opcional)"><Input value={f.customTypeLabel} onValue={set("customTypeLabel")} placeholder="Ex.: Casais" /></Field>}
          <Field label="Descrição"><Textarea value={f.description} onValue={set("description")} /></Field>
          <ColorPicker value={f.color} onValue={set("color")} />
        </div>
        <section className="stack sm">
          <h3>Equipe ({f.members.length})</h3>
          <PersonPicker people={people} exclude={f.members.map((m) => m.userId)} placeholder="Adicionar pessoa à equipe" onPick={(p) => set("members")([...f.members, { userId: p.id, userName: p.name, role: "" }])} />
          <datalist id="funcoes">{MINISTRY_ROLES.map((r) => <option key={r} value={r} />)}</datalist>
          {f.members.map((m, i) => (
            <div key={m.userId} className="row"><Avatar name={m.userName} url={byId.get(m.userId)?.photoUrl} /><div className="grow truncate strong">{m.userName}</div>
              <Input list="funcoes" style={{ maxWidth: 200 }} aria-label={`Função de ${m.userName}`} placeholder="Função" value={m.role} onValue={(role) => set("members")(f.members.map((x, j) => (j === i ? { ...x, role } : x)))} />
              <IconButton icon={mdiClose} label={`Remover ${m.userName}`} onClick={() => set("members")(f.members.filter((x) => x.userId !== m.userId))} /></div>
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
  const add = <Button icon={mdiPlus} disabled={!members.data} onClick={() => setOpen({})}>Cadastrar {lower(terms.ministry)}</Button>;
  const edit = (m) => run(async () => setOpen({ ministry: await api(`/churches/${churchId}/ministries/${m.id}`) }));
  return (
    <>
      <PageHeader title={terms.ministries} subtitle="Equipes que servem na igreja e a função de cada pessoa.">{add}</PageHeader>
      <Async state={list}>{(all) => {
        const shown = all.filter((m) => matches(q, m.name, m.description));
        if (!all.length) return <Empty icon={mdiLayersOutline} title="Nenhum cadastro ainda" action={add}>Você precisa de pelo menos um para criar eventos.</Empty>;
        return (
          <>
            <div className="toolbar"><Search value={q} onValue={setQ} placeholder="Buscar pelo nome" /><span className="muted small">{shown.length} de {all.length}</span></div>
            <div className="grid cards">
              {shown.map((m) => (
                <button key={m.id} type="button" className="card entity linked" style={{ "--c": m.color }} disabled={busy || !members.data} onClick={() => edit(m)}>
                  <div className="strip" />
                  <div className="body"><div className="row"><Tile icon={ministryIcon(m)} color={m.color} /><h3 className="grow">{m.name}</h3></div>
                    {m.description && <p className="muted small clamp">{m.description}</p>}
                    <div className="meta"><Icon path={mdiAccountGroupOutline} size={16} />{m.membersCount === 1 ? "1 pessoa" : `${m.membersCount} pessoas`}</div></div>
                </button>
              ))}
            </div>
            {!shown.length && <Empty icon={mdiLayersOutline} title="Nada encontrado">Tente outra busca.</Empty>}
          </>
        );
      }}</Async>
      {open && <Form ministry={open.ministry} people={people} onClose={() => setOpen(null)} onSaved={() => { setOpen(null); list.reload(); }} />}
    </>
  );
}
