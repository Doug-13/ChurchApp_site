import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { mdiChurch } from "@mdi/js";
import { useAuth } from "../lib/auth";
import { api } from "../lib/api";
import { useLoad } from "../lib/useLoad";
import { ROLE_META } from "../lib/meta";
import { Async, Avatar, Badge, Banner, Button, Empty, Field, Input, PageHeader, RoleBadge, Search, Switch, Tabs, Textarea, useAction } from "../components/ui";
import { tr } from "../lib/i18n";

const place = (c) => [c.city, c.state].filter(Boolean).join(" • ");

function CreateChurch({ onDone }) {
  const [busy, run] = useAction();
  const [f, setF] = useState({ name: "", city: "", state: "", phone: "", about: "", requiresApproval: true });
  const p = (k) => ({ value: f[k], onValue: (v) => setF((s) => ({ ...s, [k]: v })) });
  const save = () => run(async () => {
    const name = f.name.trim();
    const state = f.state.trim().toUpperCase();
    const city = f.city.trim();
    const church = await api("/churches", { method: "POST", body: { name, slug: name.slice(0, 80), city, state, requiresApproval: f.requiresApproval } });
    // A criação só guarda o básico; o resto vai para o perfil.
    await api(`/churches/${church.id}/profile`, { method: "PATCH", body: { phone: f.phone.trim(), about: f.about.trim(), address: { city, stateUF: state } } });
    await onDone();
  }, tr("Igreja criada. Você é o responsável por ela."));
  return (
    <form className="card pad form-grid" onSubmit={(e) => { e.preventDefault(); save(); }}>
      <Field label={tr("Nome da igreja")}><Input required maxLength={120} {...p("name")} /></Field>
      <Field className="s8" label={tr("Cidade")}><Input required {...p("city")} /></Field><Field className="s4" label={tr("UF")}><Input required maxLength={2} pattern="[A-Za-z]{2}" title={tr("Duas letras, como RS")} {...p("state")} /></Field>
      <Field label={tr("Telefone (opcional)")}><Input type="tel" {...p("phone")} /></Field>
      <Field label={tr("Sobre a igreja (opcional)")}><Textarea maxLength={800} style={{ minHeight: 80 }} {...p("about")} /></Field>
      <Switch label={tr("Aprovar cada pedido de entrada")} checked={f.requiresApproval} onValue={(v) => setF({ ...f, requiresApproval: v })} />
      <div><Button type="submit" loading={busy}>{tr("Criar igreja")}</Button></div>
    </form>
  );
}

function JoinChurch({ onDone }) {
  const [busy, run] = useAction();
  const [code, setCode] = useState("");
  const [q, setQ] = useState("");
  const [search, setSearch] = useState("");
  useEffect(() => { const t = setTimeout(() => setSearch(q.trim()), 350); return () => clearTimeout(t); }, [q]);
  const found = useLoad(() => (search ? api("/churches/public", { query: { q: search } }) : []), [search]);
  const join = (fn) => run(async () => { await fn(); await onDone(); }, tr("Pronto. Veja a situação do seu pedido."));
  return (
    <div className="stack">
      <form className="card pad stack" onSubmit={(e) => { e.preventDefault(); join(() => api("/churches/join-by-code", { method: "POST", body: { code: code.trim() } })); }}>
        <Field label={tr("Código da igreja")} hint={tr("Peça para quem administra a igreja.")}><Input required value={code} onValue={setCode} /></Field>
        <div><Button type="submit" loading={busy}>{tr("Entrar com o código")}</Button></div>
      </form>
      <Search value={q} onValue={setQ} placeholder={tr("Ou busque por nome ou cidade")} />
      {search && <Async state={found}>{(rows) => rows.length ? (
        <ul className="card list">{rows.slice(0, 20).map((c) => <li key={c.id}><Avatar name={c.name} url={c.logoUrl} /><div className="grow"><div className="strong truncate">{c.name}</div><div className="muted small">{place(c)}</div></div>{c.acceptingMembers ? <Button size="sm" variant="outline" disabled={busy} onClick={() => join(() => api(`/churches/${c.id}/join`, { method: "POST" }))}>{c.requiresApproval ? tr("Pedir para entrar") : tr("Entrar na igreja")}</Button> : <Badge>{tr("Não aceita membros")}</Badge>}</li>)}</ul>
      ) : <Empty icon={mdiChurch} title={tr("Nenhuma igreja encontrada")}>{tr("Confira o nome ou use o código.")}</Empty>}</Async>}
    </div>
  );
}

function AddChurch({ onDone, first = "criar" }) {
  const [tab, setTab] = useState(first);
  return (
    <div>
      <Tabs label={tr("Adicionar igreja")} value={tab} onValue={setTab} items={[{ id: "criar", label: tr("Criar igreja") }, { id: "entrar", label: tr("Entrar em uma igreja") }]} />
      {tab === "criar" ? <CreateChurch onDone={onDone} /> : <JoinChurch onDone={onDone} />}
    </div>
  );
}

// Para quem entrou no site, mas não administra a igreja ativa.
export function ChurchGate() {
  const { me, churches, switchChurch, signOut, reload } = useAuth();
  const [busy, run] = useAction();
  const role = me.membership?.role;
  const cancel = (c) => run(async () => { await api(`/churches/${c.id}/join`, { method: "DELETE" }); await reload(); }, tr("Pedido cancelado."));
  return (
    <main className="gate stack lg">
      <div className="row between"><div className="row"><img src="/logo.png" alt="" width={44} height={44} style={{ borderRadius: 12 }} /><div><h1>{role ? tr("Acesso só para administradores") : tr("Vincule sua igreja")}</h1><p className="muted">{me.email}</p></div></div><Button variant="outline" onClick={signOut}>{tr("Sair")}</Button></div>
      {role && <Banner>{tr("Na igreja ativa, seu nível é {0}. O painel é para responsáveis e administradores. Peça ao responsável para mudar seu nível ou continue usando o app.", ROLE_META[role].label)}</Banner>}
      {me.accessStatus === "BLOCKED" && <Banner kind="warn">{tr("Seu acesso a {0} está bloqueado. Fale com a liderança.", me.blockedChurch?.name || "sua igreja")}</Banner>}
      {me.accessStatus === "NO_CHURCH" && <Banner action={<Button size="sm" variant="outline" onClick={signOut}>{tr("Usar outra conta")}</Button>}>{tr("Esta conta não participa de nenhuma igreja. Se você já administra uma igreja no app, saia e entre com a mesma conta que usa lá.")}</Banner>}
      {churches.length > 0 && <ul className="card list">{churches.map((c) => <li key={c.id}><Avatar name={c.name} url={c.logoUrl} /><span className="grow strong truncate">{c.name}</span><Button size="sm" loading={busy} onClick={() => run(() => switchChurch(c.id))}>{tr("Administrar")}</Button></li>)}</ul>}
      {me.pendingChurches?.map((c) => <Banner key={c.id} action={<Button size="sm" variant="outline" disabled={busy} onClick={() => cancel(c)}>{tr("Cancelar pedido")}</Button>}>{tr("Seu pedido para entrar em {0} está aguardando aprovação.", c.name)}</Banner>)}
      <AddChurch onDone={reload} />
    </main>
  );
}

export default function Churches() {
  const { churchId, reload, switchChurch } = useAuth();
  const navigate = useNavigate();
  const [busy, run] = useAction();
  const state = useLoad(() => api("/churches/mine"), [churchId]);
  const [adding, setAdding] = useState(false);
  const cancel = (c) => run(async () => { await api(`/churches/${c.id}/join`, { method: "DELETE" }); state.reload(); }, tr("Pedido cancelado."));
  return (
    <>
      <PageHeader title={tr("Minhas igrejas")} subtitle={tr("A igreja ativa aqui é a mesma do app.")}>{!adding && <Button onClick={() => setAdding(true)}>{tr("Adicionar igreja")}</Button>}</PageHeader>
      <div className="stack lg" style={{ maxWidth: 820 }}>
        {adding && <><Banner kind="warn">{tr("Ao entrar em outra igreja como membro, ela vira a sua igreja ativa. Para voltar ao painel, escolha Administrar na lista.")}</Banner><AddChurch onDone={async () => { navigate("/"); await reload(); }} /></>}
        <Async state={state}>{(rows) => (
          <ul className="card list">{rows.map((c) => <li key={c.id}><Avatar name={c.name} url={c.logoUrl} /><div className="grow"><div className="strong truncate">{c.name}</div><div className="muted small">{place(c)}</div></div><RoleBadge role={c.myRole} />
            {c.id === churchId ? <Badge color="#2DBF8A">{tr("Ativa")}</Badge> : c.myStatus === "PENDING" ? <Button size="sm" variant="outline" disabled={busy} onClick={() => cancel(c)}>{tr("Cancelar pedido")}</Button> : c.myStatus === "BLOCKED" ? <Badge color="#E84D4D">{tr("Bloqueado")}</Badge> : ["OWNER", "ADMIN"].includes(c.myRole) ? <Button size="sm" variant="outline" disabled={busy} onClick={() => run(() => switchChurch(c.id))}>{tr("Administrar")}</Button> : null}</li>)}</ul>
        )}</Async>
      </div>
    </>
  );
}
