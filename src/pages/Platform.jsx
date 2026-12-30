import { useEffect, useState } from "react";
import { Navigate } from "react-router-dom";
import { mdiChurch } from "@mdi/js";
import { useAuth } from "../lib/auth";
import { api } from "../lib/api";
import { useLoad } from "../lib/useLoad";
import { formatInstant } from "../lib/format";
import { Async, Badge, Button, Dialog, Empty, Field, Input, PageHeader, Search, Switch, useAction } from "../components/ui";

function AdDialog({ church, onClose, onSaved }) {
  const [busy, run] = useAction();
  const [f, setF] = useState({ adFree: church.adFree, until: church.adFreeUntil?.slice(0, 10) || "", note: church.adFreeNote || "" });
  const save = () => run(async () => {
    await api(`/platform/churches/${church.id}/ad-free`, { method: "PATCH", body: { adFree: f.adFree, until: f.adFree && f.until ? new Date(`${f.until}T23:59:59`).toISOString() : null, note: f.note.trim() } });
    onSaved();
  }, "Plano atualizado.");
  return (
    <Dialog title={church.name} size="narrow" onClose={onClose} onSubmit={save} footer={<><Button variant="outline" onClick={onClose}>Cancelar</Button><Button type="submit" loading={busy}>Salvar plano</Button></>}>
      <div className="form-grid">
        <Switch label="App sem anúncios" checked={f.adFree} onValue={(adFree) => setF({ ...f, adFree })} />
        {f.adFree && <Field label="Válido até (opcional)" hint="Em branco, vale sem prazo."><Input type="date" value={f.until} onValue={(until) => setF({ ...f, until })} /></Field>}
        <Field label="Anotação"><Input maxLength={200} placeholder="Pix, 12 meses" value={f.note} onValue={(note) => setF({ ...f, note })} /></Field>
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
      <PageHeader title="Plataforma" subtitle="Igrejas com o app sem anúncios." />
      <div className="toolbar"><Search value={q} onValue={setQ} placeholder="Buscar igreja pelo nome" /><span className="muted small">Mostra até 50 igrejas</span></div>
      <Async state={state}>{(rows) => rows.length ? (
        <div className="card table-wrap"><table>
          <thead><tr><th>Igreja</th><th>Plano</th><th>Anotação</th></tr></thead>
          <tbody>{rows.map((c) => <tr key={c.id} className="click" onClick={() => setOpen(c)}><td><button type="button" className="link-cell">{c.name}</button><div className="muted small">{[c.city, c.state].filter(Boolean).join(" • ")}</div></td><td>{c.adFreeActive ? <Badge color="#2DBF8A">Sem anúncios{c.adFreeUntil ? ` até ${formatInstant(c.adFreeUntil)}` : ""}</Badge> : <Badge>{c.adFree ? "Vencido" : "Com anúncios"}</Badge>}</td><td className="muted">{c.adFreeNote}</td></tr>)}</tbody>
        </table></div>
      ) : <Empty icon={mdiChurch} title="Nenhuma igreja encontrada" />}</Async>
      {open && <AdDialog church={open} onClose={() => setOpen(null)} onSaved={() => { setOpen(null); state.reload(); }} />}
    </>
  );
}
