import { useCallback, useEffect, useState } from "react";
import { mdiBullhornOutline, mdiChevronRight, mdiPlus, mdiTrashCanOutline } from "@mdi/js";
import { useAuth } from "../lib/auth";
import { api, fetchMinistries } from "../lib/api";
import { useLoad } from "../lib/useLoad";
import { dedupeById, formatInstant, todayISO, toISODate } from "../lib/format";
import { NEWS_TYPES, newsMeta } from "../lib/meta";
import { fetchRepertoires } from "../lib/music";
import { lower } from "../lib/terms";
import { Badge, Button, Dialog, Empty, ErrorBanner, Field, Icon, ImageInput, Input, Loading, PageHeader, Search, Select, Textarea, Tile, useAction, useConfirm } from "../components/ui";
import { tr } from "../lib/i18n";

const PAGE = 50;
const isExpired = (n) => !!n.expiresAt && new Date(n.expiresAt) < new Date();

function Form({ post, ministries, repertoires, onClose, onSaved }) {
  const { churchId, terms } = useAuth();
  const confirm = useConfirm();
  const [busy, run] = useAction();
  const [uploading, setUploading] = useState(false);
  const initialExpiry = post?.expiresAt ? toISODate(new Date(post.expiresAt)) : "";
  const [f, setF] = useState({ title: post?.title || "", content: post?.content || "", type: post ? Object.keys(NEWS_TYPES).find((k) => NEWS_TYPES[k] === newsMeta(post.type)) : "GENERAL", target: post?.targetDepartmentId || "", expires: initialExpiry, coverUrl: post?.coverUrl || null, repertoireId: post?.repertoireId || "" });
  const set = (k) => (v) => setF((s) => ({ ...s, [k]: v }));
  const meta = newsMeta(f.type);
  const targets = f.target && !ministries.some((m) => m.id === f.target) ? [{ id: f.target, name: post.targetDepartmentName || tr("Equipe excluída") }, ...ministries] : ministries;

  const save = () => run(async () => {
    const body = {
      churchId, title: f.title.trim(), content: f.content.trim(), type: f.type, coverUrl: f.coverUrl, repertoireId: f.repertoireId || null,
      targetDepartmentId: f.target || null, targetDepartmentName: targets.find((m) => m.id === f.target)?.name || null,
    };
    // Vale até o fim do dia escolhido. Se a data não mudou, o horário original é mantido.
    if (f.expires !== initialExpiry) body.expiresAt = f.expires ? new Date(`${f.expires}T23:59:59`).toISOString() : null;
    await api(post ? `/news/${post.id}` : "/news", { method: post ? "PATCH" : "POST", body });
    onSaved();
  }, post ? tr("Alterações salvas.") : tr("Publicado."));

  const remove = async () => {
    if (!(await confirm({ title: tr("Excluir publicação?"), action: tr("Excluir"), text: tr("\"{0}\" deixa de aparecer no app. Não dá para desfazer.", post.title) }))) return;
    run(async () => { await api(`/news/${post.id}`, { method: "DELETE", query: { churchId } }); onSaved(); }, tr("Publicação excluída."));
  };

  return (
    <Dialog title={post ? tr("Editar {0}", lower(terms.newsOne)) : tr("Publicar {0}", lower(terms.newsOne))} color={meta.color} onClose={onClose} onSubmit={save}
      footer={<>{post && <Button className="push" variant="danger-text" icon={mdiTrashCanOutline} disabled={busy} onClick={remove}>{tr("Excluir")}</Button>}<Button variant="outline" onClick={onClose}>{tr("Cancelar")}</Button><Button type="submit" loading={busy} disabled={uploading}>{post ? tr("Salvar") : tr("Publicar")}</Button></>}>
      <div className="form-grid">
        <Field label={tr("Título")}><Input required minLength={3} maxLength={120} value={f.title} onValue={set("title")} /></Field>
        <Field className="s6" label={tr("Tipo")}><Select value={f.type} onValue={set("type")}>{Object.entries(NEWS_TYPES).map(([k, m]) => <option key={k} value={k}>{m.label}</option>)}</Select></Field>
        <Field className="s6" label={tr("Para quem")}><Select value={f.target} onValue={set("target")}><option value="">{tr("Toda a igreja")}</option>{targets.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}</Select></Field>
        <Field label={tr("Mensagem")} hint={post ? null : tr("Quem recebe é avisado por notificação no app assim que você publicar.")}><Textarea required minLength={3} rows={6} value={f.content} onValue={set("content")} /></Field>
        <Field label={tr("Repertório (opcional)")} hint={tr("Quem recebe a publicação consegue abrir as músicas.")}><Select value={f.repertoireId} onValue={set("repertoireId")}><option value="">{tr("Nenhum")}</option>{f.repertoireId && !repertoires.some((r) => r.id === f.repertoireId) && <option value={f.repertoireId}>{post.repertoire?.title || tr("Repertório atual")}</option>}{repertoires.filter((r) => r.status !== "ARCHIVED" || r.id === f.repertoireId).map((r) => <option key={r.id} value={r.id}>{r.title}</option>)}</Select></Field>
        <Field className="s6" label={tr("Mostrar até (opcional)")} hint={tr("Depois deste dia, sai do app.")}><Input type="date" min={initialExpiry && initialExpiry < todayISO() ? undefined : todayISO()} value={f.expires} onValue={set("expires")} /></Field>
        <div className="s6"><ImageInput label={tr("Imagem (opcional)")} value={f.coverUrl} onValue={set("coverUrl")} onBusy={setUploading} /></div>
      </div>
    </Dialog>
  );
}

export default function News() {
  const { churchId, terms } = useAuth();
  const [q, setQ] = useState("");
  const [search, setSearch] = useState("");
  const [type, setType] = useState("");
  const [open, setOpen] = useState(null);
  const [more, setMore] = useState([]);
  const [loadingMore, run] = useAction();
  const ministries = useLoad(() => fetchMinistries(churchId), [churchId]);
  const repertoires = useLoad(() => fetchRepertoires(churchId), [churchId]);
  const fetchPage = useCallback((skip) => api("/news", { query: { churchId, q: search, type, take: PAGE, skip, includeExpired: true } }), [churchId, search, type]);
  const first = useLoad(() => { setMore([]); return fetchPage(0); }, [churchId, search, type]);

  useEffect(() => {
    const t = setTimeout(() => setSearch(q.trim()), 350);
    return () => clearTimeout(t);
  }, [q]);

  const items = dedupeById([...(first.data?.data || []), ...more]);
  const total = first.data?.pagination.total || 0;
  const add = <Button icon={mdiPlus} disabled={!ministries.data} onClick={() => setOpen({})}>{tr("Publicar {0}", lower(terms.newsOne))}</Button>;

  return (
    <>
      <PageHeader title={terms.news} subtitle={tr("Comunicados que aparecem no app e chegam por notificação.")}>{add}</PageHeader>
      <div className="toolbar">
        <Search value={q} onValue={setQ} placeholder={tr("Buscar por título ou texto")} />
        <Select value={type} onValue={setType} aria-label={tr("Tipo")}><option value="">{tr("Todos os tipos")}</option>{Object.entries(NEWS_TYPES).map(([k, m]) => <option key={k} value={k}>{m.label}</option>)}</Select>
        {first.data && <span className="muted small" role="status">{total === 1 ? tr("1 publicação") : tr("{0} publicações", total)}</span>}
      </div>
      {ministries.error && <ErrorBanner error={ministries.error} onRetry={ministries.reload} />}
      {first.error ? <ErrorBanner error={first.error} onRetry={first.reload} /> : !first.data ? <Loading /> : !items.length ? (
        <Empty icon={mdiBullhornOutline} title={search || type ? tr("Nada encontrado") : tr("Nenhuma publicação ainda")} action={search || type ? null : add}>{search || type ? tr("Tente outra busca ou outro tipo.") : tr("O que você publicar aqui aparece no app de todos.")}</Empty>
      ) : (
        <div className="stack">
          <div className="card" style={{ overflow: "hidden" }}>
            {items.map((n) => {
              const m = newsMeta(n.type);
              return (
                <button key={n.id} type="button" className={`news-row click ${isExpired(n) ? "faded" : ""}`} style={{ "--c": m.color }} disabled={!ministries.data} onClick={() => setOpen({ post: n })}>
                  <span className="bar" /><Tile icon={m.icon} color={m.color} small />
                  <span className="grow">
                    <span className="row tight wrap"><Badge color={m.color}>{m.label}</Badge>{isExpired(n) && <Badge color="#E84D4D">{tr("Expirado")}</Badge>}{n.targetDepartmentName && <Badge>{n.targetDepartmentName}</Badge>}{n.repertoire && <Badge color="#EC4899">{n.repertoire.title}</Badge>}</span>
                    <span className="title" style={{ display: "block", marginTop: 2 }}>{n.title}</span>
                    <span className="muted small clamp">{n.content}</span>
                    <span className="muted small">{[formatInstant(n.publishedAt), n.createdByName && tr("por {0}", n.createdByName), n.expiresAt && !isExpired(n) && tr("até {0}", formatInstant(n.expiresAt))].filter(Boolean).join(" • ")}</span>
                  </span>
                  <Icon path={mdiChevronRight} />
                </button>
              );
            })}
          </div>
          {items.length < total && <div style={{ textAlign: "center" }}><Button variant="outline" loading={loadingMore} onClick={() => run(async () => { const p = await fetchPage(items.length); setMore((s) => [...s, ...p.data]); })}>{tr("Carregar mais")}</Button></div>}
        </div>
      )}
      {open && <Form post={open.post} ministries={ministries.data} repertoires={repertoires.data || []} onClose={() => setOpen(null)} onSaved={() => { setOpen(null); first.reload(); setMore([]); }} />}
    </>
  );
}
