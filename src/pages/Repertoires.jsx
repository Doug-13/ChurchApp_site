import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { mdiCalendarOutline, mdiChevronRight, mdiMusicBoxMultipleOutline, mdiMusicNote, mdiPlaylistMusicOutline, mdiPlus, mdiShareVariantOutline } from "@mdi/js";
import { useAuth } from "../lib/auth";
import { api } from "../lib/api";
import { useLoad } from "../lib/useLoad";
import { eventWhen, matches } from "../lib/format";
import { canManageRepertoires, fetchRepertoires, REPERTOIRE_STATUS, shareText, VISIBILITY } from "../lib/music";
import RepertoireForm from "../components/RepertoireForm";
import ShareDialog from "../components/ShareDialog";
import { Async, Badge, Banner, Button, Empty, Icon, PageHeader, Search, Select, useAction } from "../components/ui";

const SHARE_MAX = 20;

export default function Repertoires() {
  const { me, churchId } = useAuth();
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const forEvent = params.get("evento");
  const canManage = canManageRepertoires(me);
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("");
  const [visibility, setVisibility] = useState("");
  const [creating, setCreating] = useState(!!forEvent && canManage);
  const [share, setShare] = useState(null);
  const [sharing, run] = useAction();
  const state = useLoad(() => fetchRepertoires(churchId), [churchId]);
  const close = () => { setCreating(false); setParams({}, { replace: true }); };
  const add = canManage && <Button icon={mdiPlus} onClick={() => setCreating(true)}>Criar repertório</Button>;
  // Só vai para fora da igreja o que toda a igreja já pode ver.
  const shareAll = (list) => run(async () => setShare(shareText(await Promise.all(list.slice(0, SHARE_MAX).map((r) => api(`/churches/${churchId}/repertoires/${r.id}`))))));

  return (
    <>
      <PageHeader title="Repertórios" subtitle="Músicas, tons e links de estudo da equipe de louvor.">
        <Link className="btn outline" to="/musicas"><Icon path={mdiMusicBoxMultipleOutline} size={18} />Catálogo de músicas</Link>{add}
      </PageHeader>
      {!canManage && <div style={{ marginBottom: 16 }}><Banner>Você pode ver os repertórios. Para criar ou editar, peça ao responsável para ligar a permissão &quot;Gerenciar repertórios&quot; no seu cadastro.</Banner></div>}
      <Async state={state}>{(all) => {
        if (!all.length) return <Empty icon={mdiPlaylistMusicOutline} title="Nenhum repertório ainda" action={add}>Monte a lista de músicas de um culto ou ensaio e compartilhe com a equipe.</Empty>;
        const list = all.filter((r) => (status ? r.status === status : r.status !== "ARCHIVED") && (!visibility || r.visibility === visibility) && matches(q, r.title, r.description, r.event?.title));
        const open = list.filter((r) => r.visibility === "ALL" && r.songsCount > 0);
        return (
          <>
            <div className="toolbar">
              <Search value={q} onValue={setQ} placeholder="Buscar repertório ou evento" />
              <Select value={status} onValue={setStatus} aria-label="Situação"><option value="">Todos, menos arquivados</option>{Object.entries(REPERTOIRE_STATUS).map(([k, m]) => <option key={k} value={k}>{m.label}</option>)}</Select>
              <Select value={visibility} onValue={setVisibility} aria-label="Quem pode ver"><option value="">Qualquer público</option>{Object.entries(VISIBILITY).map(([k, m]) => <option key={k} value={k}>{m.label}</option>)}</Select>
              <Button variant="outline" icon={mdiShareVariantOutline} loading={sharing} disabled={!open.length} title={`Envia até ${SHARE_MAX} repertórios abertos a toda a igreja`} onClick={() => shareAll(open)}>Compartilhar músicas</Button>
              <span className="muted small" role="status">{list.length} de {all.length}</span>
            </div>
            <div className="grid cards">
              {list.map((r) => {
                const st = REPERTOIRE_STATUS[r.status];
                const vis = VISIBILITY[r.visibility];
                return (
                  <article key={r.id} className="card entity" style={{ "--c": st.color }}>
                    <div className="strip" />
                    <div className="body">
                      <div className="row tight wrap"><Badge color={st.color}>{st.label}</Badge><Badge color={vis.color} icon={vis.icon}>{vis.label}</Badge></div>
                      <h3>{r.title}</h3>
                      {r.description && <p className="muted small clamp">{r.description}</p>}
                      {r.event && <div className="meta"><Icon path={mdiCalendarOutline} size={16} /><span className="truncate">{r.event.title}, {eventWhen(r.event)}</span></div>}
                      <div className="row between" style={{ marginTop: "auto", paddingTop: 8 }}>
                        <span className="meta"><Icon path={mdiMusicNote} size={16} />{r.songsCount === 1 ? "1 música" : `${r.songsCount} músicas`}</span>
                        <Link className="btn link sm" to={`/repertorios/${r.id}`} aria-label={`Abrir ${r.title}`}>Abrir<Icon path={mdiChevronRight} size={18} /></Link>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
            {!list.length && <Empty icon={mdiPlaylistMusicOutline} title="Nada encontrado">Tente outra busca ou outro filtro.</Empty>}
          </>
        );
      }}</Async>
      {creating && <RepertoireForm eventId={forEvent} onClose={close} onSaved={(r) => navigate(`/repertorios/${r.id}`)} />}
      {share && <ShareDialog title="Compartilhar músicas" text={share} onClose={() => setShare(null)} />}
    </>
  );
}
