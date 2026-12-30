import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import {
  mdiAccountCancelOutline, mdiAccountClockOutline, mdiAccountGroupOutline, mdiAccountOffOutline, mdiCakeVariantOutline, mdiCheck, mdiClose, mdiDownload, mdiShareVariantOutline, mdiWhatsapp,
} from "@mdi/js";
import { useAuth } from "../lib/auth";
import { api, fetchMembers } from "../lib/api";
import { useLoad } from "../lib/useLoad";
import { birthdayParts, downloadCSV, formatInstant, matches, MONTHS, todayISO, whatsappLink } from "../lib/format";
import { PERMISSION_GROUPS, ROLE_META } from "../lib/meta";
import { lower } from "../lib/terms";
import {
  Async, Avatar, Badge, Banner, Button, Chip, Dialog, Empty, Icon, PageHeader, RoleBadge, Search, Select, Switch, Tabs, useAction, useConfirm,
} from "../components/ui";
import ShareDialog from "../components/ShareDialog";

const birthdayText = (iso) => {
  const b = birthdayParts(iso);
  return b ? `${String(b.day).padStart(2, "0")}/${String(b.month).padStart(2, "0")}/${b.year}` : "";
};

const Phone = ({ phone }) => {
  const link = whatsappLink(phone);
  return link ? <a className="row tight" href={link} target="_blank" rel="noreferrer" onClick={(e) => e.stopPropagation()} title="Abrir no WhatsApp"><Icon path={mdiWhatsapp} size={16} />{phone}</a> : phone || <span className="muted">Não informado</span>;
};

function MemberDialog({ member, onClose, onSaved }) {
  const { me, role: myRole, churchId, terms } = useAuth();
  const confirm = useConfirm();
  const [busy, run] = useAction();
  const full = useLoad(() => api(`/users/members/${member.userId}/full`), [member.userId]);
  const [role, setRole] = useState(member.role);
  const [extras, setExtras] = useState(member.extraPermissions || {});

  const isMe = member.userId === me.id;
  // As mesmas travas do back-end: administrador não mexe em responsável.
  const locked = isMe || (myRole === "ADMIN" && member.role === "OWNER");
  const weight = ROLE_META[role].weight;
  const isOwner = role === "OWNER";

  const save = () => run(async () => {
    const changed = {};
    if (!isOwner) for (const g of PERMISSION_GROUPS) for (const [key, , min] of g.items) if (typeof extras[key] === "boolean" && extras[key] !== weight >= min) changed[key] = extras[key];
    await api(`/users/members/${member.userId}/permissions`, { method: "PUT", body: { role, extraPermissions: changed } });
    onSaved();
  }, "Acesso atualizado.");

  const block = async () => {
    const ok = await confirm({ title: `Bloquear ${member.name}?`, action: "Bloquear", text: "A pessoa perde o acesso à igreja no app na hora. Você pode desfazer isso na aba Bloqueados." });
    if (ok) run(async () => { await api(`/churches/${churchId}/members/${member.userId}/block`, { method: "PATCH" }); onSaved(); }, "Acesso bloqueado.");
  };

  return (
    <Dialog title={member.name} onClose={onClose} onSubmit={locked ? undefined : save}
      footer={!locked && <><Button variant="danger-text" icon={mdiAccountOffOutline} disabled={busy} onClick={block} className="push">Bloquear</Button><Button variant="outline" onClick={onClose}>Cancelar</Button><Button type="submit" loading={busy}>Salvar acesso</Button></>}>
      <div className="stack lg">
        <div className="row"><Avatar name={member.name} url={member.photoUrl} size="lg" /><div className="grow"><RoleBadge role={member.role} /><div className="muted truncate">{member.email}</div></div></div>
        <Async state={full}>{(u) => (
          <dl className="info">
            <div><dt>Telefone</dt><dd><Phone phone={u.phone} /></dd></div>
            <div><dt>Nascimento</dt><dd>{birthdayText(u.birthday) || <span className="muted">Não informado</span>}</dd></div>
            <div><dt>Endereço</dt><dd>{[u.street, u.number, u.neighborhood, u.city].filter(Boolean).join(", ") || <span className="muted">Não informado</span>}</dd></div>
          </dl>
        )}</Async>
        {isMe ? <Banner>Você não pode alterar o próprio acesso por aqui.</Banner> : locked ? <Banner>Só outro responsável pode alterar este acesso.</Banner> : (
          <>
            <fieldset className="stack sm">
              <legend className="legend">Nível de acesso</legend>
              <div className="chips">
                {Object.entries(ROLE_META).reverse().filter(([k]) => k !== "OWNER" || myRole === "OWNER").map(([k, m]) => <Chip key={k} icon={m.icon} color={m.color} active={role === k} onClick={() => setRole(k)}>{m.label}</Chip>)}
              </div>
            </fieldset>
            {isOwner ? <Banner>O responsável tem acesso total.</Banner> : (
              <details>
                <summary className="legend">Ajustes finos do que a pessoa vê no app</summary>
                {PERMISSION_GROUPS.map((g) => (
                  <fieldset key={g.label} style={{ marginTop: 16 }}>
                    <legend className="row tight strong"><Icon path={g.icon} size={18} />{g.term ? terms[g.term] : g.label}</legend>
                    {g.items.map(([key, label, min]) => <Switch key={key} label={label} checked={typeof extras[key] === "boolean" ? extras[key] : weight >= min} onValue={(v) => setExtras({ ...extras, [key]: v })} />)}
                  </fieldset>
                ))}
              </details>
            )}
          </>
        )}
      </div>
    </Dialog>
  );
}

function Active({ state }) {
  const { terms } = useAuth();
  const [q, setQ] = useState("");
  const [role, setRole] = useState("");
  const [selected, setSelected] = useState(null);
  return (
    <Async state={state}>{(all) => {
      const list = all.filter((m) => (!role || m.role === role) && matches(q, m.name, m.email, m.phone));
      const exportCSV = () => downloadCSV(`membros-${todayISO()}.csv`, ["Nome", "E-mail", "Telefone", "Nascimento", "Nível de acesso"],
        list.map((m) => [m.name, m.email, m.phone, birthdayText(m.birthday), ROLE_META[m.role].label]));
      return (
        <>
          <div className="toolbar">
            <Search value={q} onValue={setQ} placeholder="Buscar por nome, e-mail ou telefone" />
            <Select value={role} onValue={setRole} aria-label="Nível de acesso"><option value="">Todos os níveis</option>{Object.entries(ROLE_META).map(([k, m]) => <option key={k} value={k}>{m.label}</option>)}</Select>
            <Button variant="outline" icon={mdiDownload} disabled={!list.length} onClick={exportCSV}>Exportar planilha</Button>
            <span className="muted small" role="status">{list.length} de {all.length}</span>
          </div>
          {list.length ? (
            <div className="card table-wrap">
              <table>
                <thead><tr><th>Nome</th><th>Telefone</th><th>Nascimento</th><th>Acesso</th></tr></thead>
                <tbody>
                  {list.map((m) => (
                    <tr key={m.id} className={m.userId ? "click" : ""} onClick={() => m.userId && setSelected(m)}>
                      <td><div className="row"><Avatar name={m.name} url={m.photoUrl} /><div style={{ minWidth: 0 }}>{m.userId ? <button type="button" className="link-cell">{m.name}</button> : <span className="strong">{m.name}</span>}<div className="muted small">{m.email || "Sem conta no app"}</div></div></div></td>
                      <td><Phone phone={m.phone} /></td><td>{birthdayText(m.birthday) || <span className="muted">Não informado</span>}</td><td><RoleBadge role={m.role} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : <Empty icon={mdiAccountGroupOutline} title="Ninguém encontrado">Tente outro nome ou limpe o filtro de {lower(terms.members)}.</Empty>}
          {selected && <MemberDialog key={selected.id} member={selected} onClose={() => setSelected(null)} onSaved={() => { setSelected(null); state.reload(); }} />}
        </>
      );
    }}</Async>
  );
}

function Requests({ state, onChange }) {
  const { churchId, church } = useAuth();
  const [busy, run] = useAction();
  const confirm = useConfirm();
  const act = (user, action, text) => run(async () => { await api(`/churches/${churchId}/members/${user.id}/${action}`, { method: "PATCH" }); onChange(); }, text);
  const reject = async (user) => (await confirm({ title: `Recusar ${user.name || user.email}?`, action: "Recusar", text: "O pedido é apagado. A pessoa pode pedir para entrar de novo." })) && act(user, "reject", "Pedido recusado.");
  return (
    <Async state={state}>{(rows) => rows.length ? (
      <ul className="card list">
        {rows.map(({ user, createdAt }) => (
          <li key={user.id} style={{ flexWrap: "wrap" }}>
            <Avatar name={user.name || user.email} url={user.photoUrl} />
            <div className="grow"><div className="strong">{user.name || "Sem nome"}</div><div className="muted small">{user.email} • pediu em {formatInstant(createdAt)}</div></div>
            <Button variant="danger-text" size="sm" icon={mdiClose} disabled={busy} onClick={() => reject(user)}>Recusar</Button>
            <Button size="sm" icon={mdiCheck} disabled={busy} onClick={() => act(user, "approve", "Entrada aprovada.")}>Aprovar</Button>
          </li>
        ))}
      </ul>
    ) : <Empty icon={mdiAccountClockOutline} title="Nenhum pedido aguardando">{church.requiresApproval ? "Novos pedidos de entrada aparecem aqui." : "Hoje a entrada é automática. Para aprovar cada pessoa, ative a opção em Dados da igreja."}</Empty>}</Async>
  );
}

function Blocked({ state, onChange }) {
  const { churchId } = useAuth();
  const [busy, run] = useAction();
  return (
    <Async state={state}>{(rows) => rows.length ? (
      <ul className="card list">
        {rows.map(({ user, updatedAt }) => (
          <li key={user.id} style={{ flexWrap: "wrap" }}>
            <Avatar name={user.name || user.email} url={user.photoUrl} />
            <div className="grow"><div className="strong">{user.name || "Sem nome"}</div><div className="muted small">{user.email} • desde {formatInstant(updatedAt)}</div></div>
            <Button variant="outline" size="sm" disabled={busy} onClick={() => run(async () => { await api(`/churches/${churchId}/members/${user.id}/unblock`, { method: "PATCH" }); onChange(); }, "Acesso liberado de novo.")}>Desbloquear</Button>
          </li>
        ))}
      </ul>
    ) : <Empty icon={mdiAccountCancelOutline} title="Ninguém bloqueado">Quem você bloquear aparece aqui.</Empty>}</Async>
  );
}

function Birthdays({ state }) {
  const now = new Date();
  const [month, setMonth] = useState(now.getMonth() + 1);
  return (
    <Async state={state}>{(all) => {
      const list = all.map((m) => ({ ...m, b: birthdayParts(m.birthday) })).filter((m) => m.b?.month === month).sort((a, b) => a.b.day - b.b.day);
      return (
        <>
          <div className="toolbar"><Select value={month} onValue={(v) => setMonth(Number(v))} aria-label="Mês">{MONTHS.map((m, i) => <option key={m} value={i + 1}>{m}</option>)}</Select><span className="muted small">{list.length} no mês</span></div>
          {list.length ? (
            <ul className="card list">
              {list.map((m) => (
                <li key={m.id}><Avatar name={m.name} url={m.photoUrl} /><div className="grow"><div className="strong truncate">{m.name}</div><div className="small"><Phone phone={m.phone} /></div></div>
                  <Badge color={m.b.day === now.getDate() && month === now.getMonth() + 1 ? "#E84D4D" : "#4158D0"} icon={mdiCakeVariantOutline}>Dia {m.b.day}</Badge></li>
              ))}
            </ul>
          ) : <Empty icon={mdiCakeVariantOutline} title={`Nenhum aniversário em ${MONTHS[month - 1].toLowerCase()}`}>Só aparece quem informou a data de nascimento no app.</Empty>}
        </>
      );
    }}</Async>
  );
}

export default function Members() {
  const { churchId, church, terms } = useAuth();
  const [inviting, setInviting] = useState(false);
  const [params, setParams] = useSearchParams();
  const tab = params.get("aba") || "ativos";
  const members = useLoad(fetchMembers, [churchId]);
  const pending = useLoad(() => api(`/churches/${churchId}/pending`), [churchId]);
  const blocked = useLoad(() => (tab === "bloqueados" ? api(`/churches/${churchId}/blocked`) : []), [churchId, tab === "bloqueados"]);
  const invite = `Venha fazer parte da ${church.name} no ChurchApp! Baixe o app, crie sua conta e entre com o código da igreja: ${church.slug}`;
  return (
    <>
      <PageHeader title={terms.members} subtitle="As pessoas entram pelo app, com o código da igreja ou pela busca.">
        <Badge>Código: {church.slug}</Badge><Button icon={mdiShareVariantOutline} onClick={() => setInviting(true)}>Convidar pessoas</Button>
      </PageHeader>
      <Tabs label={terms.members} value={tab} onValue={(aba) => setParams({ aba }, { replace: true })}
        items={[{ id: "ativos", label: "Ativos" }, { id: "pedidos", label: "Pedidos de entrada", count: pending.data?.length }, { id: "aniversarios", label: "Aniversariantes" }, { id: "bloqueados", label: "Bloqueados" }]} />
      {tab === "pedidos" ? <Requests state={pending} onChange={() => { pending.reload(); members.reload(); }} /> : tab === "bloqueados" ? <Blocked state={blocked} onChange={() => { blocked.reload(); members.reload(); }} /> : tab === "aniversarios" ? <Birthdays state={members} /> : <Active state={members} />}
      {inviting && <ShareDialog title="Convidar pessoas" text={invite} onClose={() => setInviting(false)} />}
    </>
  );
}
