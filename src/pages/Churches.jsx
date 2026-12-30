import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { mdiChurch, mdiKeyOutline, mdiLogout, mdiMagnify, mdiMapMarkerOutline, mdiPlus } from "@mdi/js";
import { useAuth } from "../lib/auth";
import { api } from "../lib/api";
import { useLoad } from "../lib/useLoad";
import { ROLE_META } from "../lib/meta";
import { Async, Avatar, Badge, Banner, Button, Empty, Field, Icon, Input, PageHeader, RoleBadge, Search, Switch, Textarea, Tile, useAction, useConfirm } from "../components/ui";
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
      <div><h2>{tr("Criar igreja")}</h2><p className="muted small">{tr("Você fica como responsável e pode mudar tudo depois em Dados da igreja.")}</p></div>
      <Field label={tr("Nome da igreja")}><Input required maxLength={120} {...p("name")} /></Field>
      <Field className="s8" label={tr("Cidade")}><Input required {...p("city")} /></Field><Field className="s4" label={tr("UF")}><Input required maxLength={2} pattern="[A-Za-z]{2}" title={tr("Duas letras, como RS")} {...p("state")} /></Field>
      <Field label={tr("Telefone (opcional)")}><Input type="tel" {...p("phone")} /></Field>
      <Field label={tr("Sobre a igreja (opcional)")}><Textarea maxLength={800} style={{ minHeight: 80 }} {...p("about")} /></Field>
      <Switch label={tr("Aprovar cada pedido de entrada")} checked={f.requiresApproval} onValue={(v) => setF({ ...f, requiresApproval: v })} />
      <div><Button type="submit" loading={busy}>{tr("Criar igreja")}</Button></div>
    </form>
  );
}

// Quem entra em uma igreja vira membro: avisa antes, porque o painel é só para quem administra.
function useJoin(onDone) {
  const confirm = useConfirm();
  const [busy, run] = useAction();
  const join = async (name, fn) => {
    const ok = await confirm({ title: name ? tr("Entrar em {0}?", name) : tr("Entrar com este código?"), action: tr("Continuar"), tone: "primary", text: tr("Você entra como membro. Para usar este painel, um responsável da igreja precisa mudar seu nível para Administrador.") });
    if (ok) run(async () => { await fn(); await onDone(); }, tr("Pronto. Veja a situação do seu pedido."));
  };
  return [busy, join];
}

function SearchChurch({ onDone }) {
  const { me, churches, churchId } = useAuth();
  const [busy, join] = useJoin(onDone);
  // Igrejas em que a pessoa já está, ou já pediu para entrar, não mostram o botão.
  const mine = new Set([churchId, me.membership?.churchId, ...churches.map((c) => c.id)]);
  const asked = new Set((me.pendingChurches || []).map((c) => c.id));
  const [q, setQ] = useState("");
  const [search, setSearch] = useState("");
  useEffect(() => { const t = setTimeout(() => setSearch(q.trim()), 350); return () => clearTimeout(t); }, [q]);
  const found = useLoad(() => api("/churches/public", { query: { q: search } }), [search]);
  return (
    <section className="card">
      <div className="card-head wrap-sm"><h2>{tr("Buscar igreja")}</h2><Search value={q} onValue={setQ} placeholder={tr("Nome, cidade ou estado")} /></div>
      <Async state={found}>{(rows) => rows.length ? (
        <ul className="list scroll">{rows.map((c) => (
          <li key={c.id} className="church"><Avatar name={c.name} url={c.logoUrl} />
            <div className="grow"><div className="strong truncate">{c.name}</div><div className="meta"><Icon path={mdiMapMarkerOutline} size={14} /><span className="truncate">{place(c) || tr("Cidade não informada")}</span></div></div>
            {mine.has(c.id) ? <Badge color="#2DBF8A">{tr("Você já participa")}</Badge> : asked.has(c.id) ? <Badge color="#F5A623">{tr("Pedido enviado")}</Badge> : c.acceptingMembers === false ? <Badge>{tr("Não aceita membros")}</Badge> : <>
              <Badge color={c.requiresApproval ? "#F5A623" : "#2DBF8A"}>{c.requiresApproval ? tr("Com aprovação") : tr("Entrada direta")}</Badge>
              <Button size="sm" variant="outline" aria-label={`${c.requiresApproval ? tr("Pedir para entrar") : tr("Entrar na igreja")}: ${c.name}`} disabled={busy} onClick={() => join(c.name, () => api(`/churches/${c.id}/join`, { method: "POST" }))}>{c.requiresApproval ? tr("Pedir para entrar") : tr("Entrar na igreja")}</Button></>}
          </li>))}</ul>
      ) : <Empty icon={mdiChurch} title={tr("Nenhuma igreja encontrada")}>{tr("Confira o nome, use o código ou crie a sua igreja.")}</Empty>}</Async>
    </section>
  );
}

function JoinByCode({ onDone }) {
  const [busy, join] = useJoin(onDone);
  const [code, setCode] = useState("");
  return (
    <form className="card pad stack" onSubmit={(e) => { e.preventDefault(); join(null, () => api("/churches/join-by-code", { method: "POST", body: { code: code.trim() } })); }}>
      <h2>{tr("Entrar com código")}</h2>
      <Field label={tr("Código da igreja")} hint={tr("Peça a quem administra a igreja. O código aparece em Membros, neste site, e no Perfil da igreja, no app.")}><Input required autoComplete="off" placeholder={tr("Ex: igreja-batista-central")} value={code} onValue={setCode} /></Field>
      <div><Button type="submit" loading={busy}>{tr("Entrar com o código")}</Button></div>
    </form>
  );
}

const OPTIONS = [
  { id: "buscar", icon: mdiMagnify, color: "#4158D0", title: tr("Buscar igreja"), text: tr("A igreja já usa o ChurchApp."), Panel: SearchChurch,
    steps: [tr("Encontre a igreja pelo nome ou pela cidade."), tr("Peça para entrar. Algumas igrejas aprovam cada pedido."), tr("Para administrar pelo site, peça a um responsável o nível Administrador.")] },
  { id: "codigo", icon: mdiKeyOutline, color: "#7C3AED", title: tr("Tenho um código"), text: tr("Recebi o código da liderança."), Panel: JoinByCode,
    steps: [tr("Peça o código a quem administra a igreja."), tr("Digite o código e confirme."), tr("Para administrar pelo site, peça a um responsável o nível Administrador.")] },
  { id: "criar", icon: mdiPlus, color: "#2DBF8A", title: tr("Criar igreja"), text: tr("Vou começar a usar o ChurchApp."), Panel: CreateChurch,
    steps: [tr("Preencha o nome e a cidade."), tr("Você já vira responsável e abre o painel."), tr("Convide as pessoas com o código da igreja.")] },
];

function AddChurch({ onDone }) {
  const [id, setId] = useState("buscar");
  const { Panel, steps } = OPTIONS.find((o) => o.id === id);
  return (
    <div className="stack lg">
      <div className="choices" role="group" aria-label={tr("Adicionar igreja")}>
        {OPTIONS.map((o) => <button key={o.id} type="button" className="card choice" style={{ "--c": o.color }} aria-pressed={id === o.id} onClick={() => setId(o.id)}><Tile icon={o.icon} color={o.color} /><span><span className="strong">{o.title}</span><br /><span className="muted small">{o.text}</span></span></button>)}
      </div>
      <Panel onDone={onDone} />
      <section className="stack sm"><h2>{tr("Como funciona")}</h2><ol className="how">{steps.map((s, i) => <li key={s}><b aria-hidden="true">{i + 1}</b><span>{s}</span></li>)}</ol></section>
    </div>
  );
}

// Para quem entrou no site, mas não administra a igreja ativa.
export function ChurchGate() {
  const { me, churches, switchChurch, signOut, reload } = useAuth();
  const [busy, run] = useAction();
  const role = me.membership?.role;
  const first = (me.name || "").trim().split(" ")[0];
  const cancel = (c) => run(async () => { await api(`/churches/${c.id}/join`, { method: "DELETE" }); await reload(); }, tr("Pedido cancelado."));
  return (
    <main className="gate stack lg">
      <header className="hero">
        <div className="row between top">
          <div className="row"><img src="/logo.png" alt="" width={56} height={56} style={{ borderRadius: 16 }} /><div><div className="greet">{first ? tr("Olá, {0}", first) : tr("Bem-vindo ao ChurchApp")}</div><h1>{role ? tr("Acesso só para administradores") : tr("Vincule sua igreja")}</h1></div></div>
          <Button className="on-hero" size="sm" icon={mdiLogout} onClick={signOut}>{tr("Sair")}</Button>
        </div>
        <p>{role ? tr("Na igreja ativa, seu nível é {0}. O painel é para responsáveis e administradores. Peça ao responsável para mudar seu nível ou continue usando o app.", ROLE_META[role].label) : tr("Entre em uma igreja que já usa o ChurchApp ou crie a sua.")}</p>
        <span className="hero-pill"><i style={{ background: "#FFD97D" }} /><span className="truncate">{me.email}</span></span>
      </header>
      {me.accessStatus === "NO_CHURCH" && <Banner action={<Button size="sm" variant="outline" onClick={signOut}>{tr("Usar outra conta")}</Button>}>{tr("Esta conta não participa de nenhuma igreja. Se você já administra uma igreja no app, saia e entre com a mesma conta que usa lá.")}</Banner>}
      {me.accessStatus === "BLOCKED" && <Banner kind="warn">{tr("Seu acesso a {0} está bloqueado. Fale com a liderança.", me.blockedChurch?.name || tr("sua igreja"))}</Banner>}
      {churches.length > 0 && <section className="card"><div className="card-head"><h2>{tr("Igrejas que você administra")}</h2></div><ul className="list">{churches.map((c) => <li key={c.id}><Avatar name={c.name} url={c.logoUrl} /><span className="grow strong truncate">{c.name}</span><Button size="sm" loading={busy} onClick={() => run(() => switchChurch(c.id))}>{tr("Administrar")}</Button></li>)}</ul></section>}
      {me.pendingChurches?.map((c) => <Banner key={c.id} kind="warn" action={<Button size="sm" variant="outline" disabled={busy} onClick={() => cancel(c)}>{tr("Cancelar pedido")}</Button>}>{tr("Seu pedido para entrar em {0} está aguardando aprovação.", c.name)}</Banner>)}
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
