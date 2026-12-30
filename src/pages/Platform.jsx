import { useEffect, useState } from "react";
import { Navigate } from "react-router-dom";
import { mdiChurch } from "@mdi/js";
import { useAuth } from "../lib/auth";
import { api } from "../lib/api";
import { useLoad } from "../lib/useLoad";
import { formatInstant } from "../lib/format";
import { Async, Badge, Button, Dialog, Empty, Field, Input, PageHeader, Search, Switch, useAction } from "../components/ui";
import { tr } from "../lib/i18n";

function AdDialog({ church, onClose, onSaved }) {
  const [busy, run] = useAction();
  const [f, setF] = useState({ adFree: church.adFree, until: church.adFreeUntil?.slice(0, 10) || "", note: church.adFreeNote || "" });
  const save = () => run(async () => {
    await api(`/platform/churches/${church.id}/ad-free`, { method: "PATCH", body: { adFree: f.adFree, until: f.adFree && f.until ? new Date(`${f.until}T23:59:59`).toISOString() : null, note: f.note.trim() } });
    onSaved();
  }, tr("Plano atualizado."));
  return (
    <Dialog title={church.name} size="narrow" onClose={onClose} onSubmit={save} footer={<><Button variant="outline" onClick={onClose}>{tr("Cancelar")}</Button><Button type="submit" loading={busy}>{tr("Salvar plano")}</Button></>}>
      <div className="form-grid">
        <Switch label={tr("App sem anúncios")} checked={f.adFree} onValue={(adFree) => setF({ ...f, adFree })} />
        {f.adFree && <Field label={tr("Válido até (opcional)")} hint={tr("Em branco, vale sem prazo.")}><Input type="date" value={f.until} onValue={(until) => setF({ ...f, until })} /></Field>}
        <Field label={tr("Anotação")}><Input maxLength={200} placeholder={tr("Pix, 12 meses")} value={f.note} onValue={(note) => setF({ ...f, note })} /></Field>
      </div>
    </Dialog>
  );
}

// Só para quem administra o ChurchApp. O back-end confere em cada chamada.
export default function Platform() {
  const { me } = useAuth();
  const [q, setQ] = useState("");
  const [search, setSearch] = useState("");
  const [open, setOpen] = useState(null);
  const state = useLoad(() => (me.isPlatformAdmin ? api("/platform/churches", { query: { q: search } }) : []), [search]);
  useEffect(() => { const t = setTimeout(() => setSearch(q.trim()), 350); return () => clearTimeout(t); }, [q]);
  if (!me.isPlatformAdmin) return <Navigate to="/" replace />;
  return (
    <>
      <PageHeader title={tr("Plataforma")} subtitle={tr("Igrejas com o app sem anúncios.")} />
      <div className="toolbar"><Search value={q} onValue={setQ} placeholder={tr("Buscar igreja pelo nome")} /><span className="muted small">{tr("Mostra até 50 igrejas")}</span></div>
      <Async state={state}>{(rows) => rows.length ? (
        <div className="card table-wrap"><table>
          <thead><tr><th>{tr("Igreja")}</th><th>{tr("Plano")}</th><th>{tr("Anotação")}</th></tr></thead>
          <tbody>{rows.map((c) => <tr key={c.id} className="click" onClick={() => setOpen(c)}><td><button type="button" className="link-cell">{c.name}</button><div className="muted small">{[c.city, c.state].filter(Boolean).join(" • ")}</div></td><td>{c.adFreeActive ? <Badge color="#2DBF8A">{tr("Sem anúncios{0}", c.adFreeUntil ? tr(" até {0}", formatInstant(c.adFreeUntil)) : "")}</Badge> : <Badge>{c.adFree ? tr("Vencido") : tr("Com anúncios")}</Badge>}</td><td className="muted">{c.adFreeNote}</td></tr>)}</tbody>
        </table></div>
      ) : <Empty icon={mdiChurch} title={tr("Nenhuma igreja encontrada")} />}</Async>
      {open && <AdDialog church={open} onClose={() => setOpen(null)} onSaved={() => { setOpen(null); state.reload(); }} />}
    </>
  );
}
