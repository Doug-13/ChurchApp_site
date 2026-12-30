import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  mdiArrowDown, mdiArrowUp, mdiCalendarOutline, mdiChevronLeft, mdiClose, mdiOpenInNew, mdiPencilOutline, mdiPlayCircleOutline, mdiPlaylistMusicOutline, mdiPlus,
  mdiShareVariantOutline, mdiTextBoxOutline, mdiTrashCanOutline,
} from "@mdi/js";
import { useAuth } from "../lib/auth";
import { api } from "../lib/api";
import { useLoad } from "../lib/useLoad";
import { eventWhen } from "../lib/format";
import { canManageRepertoires, REPERTOIRE_STATUS, shareText, SONG_STATUS, songLinks, songVideo, TONES, VISIBILITY } from "../lib/music";
import Player, { Cover } from "../components/Player";
import RepertoireForm from "../components/RepertoireForm";
import ShareDialog from "../components/ShareDialog";
import { Async, Badge, Button, Dialog, Empty, Field, Icon, IconButton, Input, PageHeader, Select, Textarea, useAction, useConfirm } from "../components/ui";
import { tr } from "../lib/i18n";

const NEW_LINK = { label: "", url: "" };

function SongDialog({ base, song, onClose, onSaved }) {
  const { churchId } = useAuth();
  const [busy, run] = useAction();
  const catalog = useLoad(() => api(`/churches/${churchId}/songs`), [churchId]);
  const [f, setF] = useState({ songId: song?.songId || "", title: song?.title || "", artist: song?.artist || "", tone: song?.tone || "", notes: song?.notes || "", status: song?.status || "CONFIRMED" });
  const [links, setLinks] = useState(song ? song.links.map(({ id, label, url }) => ({ id, label: label || "", url })) : [NEW_LINK]);
  const set = (k) => (v) => setF((s) => ({ ...s, [k]: v }));
  const editLink = (i, k, v) => setLinks((l) => l.map((x, j) => (j === i ? { ...x, [k]: v } : x)));
  const tones = f.tone && !TONES.includes(f.tone) ? [f.tone, ...TONES] : TONES;

  const pick = (id) => {
    const s = catalog.data.find((x) => x.id === id);
    if (!s) return set("songId")("");
    setF((o) => ({ ...o, songId: id, title: s.title, artist: s.artist || "", tone: s.defaultTone || o.tone, notes: o.notes || s.notes || "" }));
    if (s.links?.length && links.every((l) => !l.url.trim())) setLinks(s.links.map((l) => ({ label: l.label || "", url: l.url })));
  };

  const save = () => run(async () => {
    const filled = links.map((l) => ({ ...l, label: l.label.trim() || tr("Link"), url: l.url.trim() })).filter((l) => l.url);
    const fields = { ...f, title: f.title.trim(), artist: f.artist.trim(), notes: f.notes.trim() };
    if (!song) {
      await api(`${base}/songs`, { method: "POST", body: { ...fields, links: filled.map(({ label, url }) => ({ label, url })) } });
    } else {
      const path = `${base}/songs/${song.id}`;
      await api(path, { method: "PATCH", body: fields });
      // A API não altera um link: o que mudou entra de novo e o antigo sai.
      const same = (l) => filled.some((n) => n.id === l.id && n.url === l.url && n.label === (l.label || tr("Link")));
      for (const n of filled) if (!song.links.some((l) => l.id === n.id && same(l))) await api(`${path}/links`, { method: "POST", body: { label: n.label, url: n.url } });
      for (const l of song.links) if (!same(l)) await api(`${path}/links/${l.id}`, { method: "DELETE" });
    }
    onSaved();
  }, song ? tr("Música atualizada.") : tr("Música adicionada."));

  return (
    <Dialog title={song ? tr("Editar música") : tr("Adicionar música")} color="#EC4899" onClose={onClose} onSubmit={save}
      footer={<><Button variant="outline" onClick={onClose}>{tr("Cancelar")}</Button><Button type="submit" loading={busy}>{song ? tr("Salvar") : tr("Adicionar")}</Button></>}>
      <div className="form-grid">
        {catalog.data?.length > 0 && <Field label={tr("Do catálogo")} hint={tr("Preenche os campos abaixo. Você ainda pode mudar tudo.")}><Select value={f.songId} onValue={pick}><option value="">{tr("Digitar uma música nova")}</option>{f.songId && !catalog.data.some((s) => s.id === f.songId) && <option value={f.songId}>{tr("{0} (arquivada)", f.title)}</option>}{catalog.data.map((s) => <option key={s.id} value={s.id}>{[s.title, s.artist].filter(Boolean).join(" - ")}</option>)}</Select></Field>}
        <Field className="s6" label={tr("Nome da música")}><Input required maxLength={160} value={f.title} onValue={set("title")} /></Field>
        <Field className="s6" label={tr("Artista")}><Input maxLength={120} value={f.artist} onValue={set("artist")} /></Field>
        <Field className="s6" label={tr("Tom")}><Select value={f.tone} onValue={set("tone")}><option value="">{tr("Não definido")}</option>{tones.map((t) => <option key={t} value={t}>{t}</option>)}</Select></Field>
        <Field className="s6" label={tr("Situação da música")}><Select value={f.status} onValue={set("status")}>{Object.entries(SONG_STATUS).map(([k, m]) => <option key={k} value={k}>{m.label}</option>)}</Select></Field>
        <Field label={tr("Observações")}><Textarea style={{ minHeight: 80 }} value={f.notes} onValue={set("notes")} /></Field>
        <fieldset className="stack sm">
          <legend className="legend">{tr("Links")}</legend>
          <p className="muted small">{tr("Com um link do YouTube, a música toca aqui e no app.")}</p>
          {links.map((l, i) => (
            <div className="row" key={l.id || `n${i}`}><Input style={{ maxWidth: 150 }} maxLength={80} aria-label={tr("Nome do link")} placeholder={tr("Ouvir")} value={l.label} onValue={(v) => editLink(i, "label", v)} /><Input type="url" pattern="https?://.+" title={tr("O link precisa começar com http:// ou https://")} aria-label={tr("Endereço do link")} placeholder={tr("https://youtu.be/...")} value={l.url} onValue={(v) => editLink(i, "url", v)} /><IconButton icon={mdiClose} label={tr("Remover link")} onClick={() => setLinks(links.filter((_, j) => j !== i))} /></div>
          ))}
          <div><Button variant="outline" size="sm" icon={mdiPlus} onClick={() => setLinks([...links, NEW_LINK])}>{tr("Adicionar link")}</Button></div>
        </fieldset>
      </div>
    </Dialog>
  );
}

const Lyrics = ({ song, onClose }) => (
  <Dialog title={song.title} size="wide" onClose={onClose}>
    <div className="grid two">
      {song.song.chordChart && <section><h3>{tr("Cifra")}</h3><pre className="chords">{song.song.chordChart}</pre></section>}
      {song.song.lyrics && <section><h3>{tr("Letra")}</h3><p className="pre">{song.song.lyrics}</p></section>}
    </div>
  </Dialog>
);

export default function RepertoireDetail() {
  const { id } = useParams();
  const { me, churchId } = useAuth();
  const navigate = useNavigate();
  const confirm = useConfirm();
  const [busy, run] = useAction();
  const [open, setOpen] = useState(null);
  const [playing, setPlaying] = useState(null);
  const base = `/churches/${churchId}/repertoires/${id}`;
  const state = useLoad(() => api(base), [base]);
  const canManage = canManageRepertoires(me);
  const saved = () => { setOpen(null); state.reload(); };

  const remove = async (r) => {
    if (!(await confirm({ title: tr("Excluir {0}?", r.title), action: tr("Excluir"), text: tr("O repertório some do site e do app. As músicas do catálogo continuam. Não dá para desfazer.") }))) return;
    if (await run(() => api(base, { method: "DELETE" }), tr("Repertório excluído."))) navigate("/repertorios");
  };
  const removeSong = async (s) => {
    if (!(await confirm({ title: tr("Remover {0}?", s.title), action: tr("Remover"), text: tr("A música sai só deste repertório.") }))) return;
    run(async () => { await api(`${base}/songs/${s.id}`, { method: "DELETE" }); if (playing === s.id) setPlaying(null); state.reload(); }, tr("Música removida."));
  };
  const move = (songs, i, step) => run(async () => {
    const [one, two] = [songs[i], songs[i + step]];
    const put = (s, order) => api(`${base}/songs/${s.id}`, { method: "PATCH", body: { order } });
    // Duas músicas não podem ter a mesma posição, então uma passa pelo fim da lista.
    try {
      await put(one, Math.max(...songs.map((s) => s.order)) + 1);
      await put(two, one.order);
      await put(one, two.order);
    } finally {
      await state.reload();
    }
  });

  return (
    <>
      <Link className="back" to="/repertorios"><Icon path={mdiChevronLeft} size={18} />{tr("Repertórios")}</Link>
      <Async state={state}>{(r) => {
        const st = REPERTOIRE_STATUS[r.status];
        const vis = VISIBILITY[r.visibility];
        const first = r.songs.find((s) => s.status !== "REMOVED" && songVideo(s));
        return (
          <>
            <PageHeader title={r.title} subtitle={r.description}>
              {canManage && <Button variant="danger-text" icon={mdiTrashCanOutline} disabled={busy} onClick={() => remove(r)}>{tr("Excluir")}</Button>}
              <Button variant="outline" icon={mdiShareVariantOutline} disabled={!r.songs.length} onClick={() => setOpen({ share: shareText([r]) })}>{tr("Compartilhar")}</Button>
              {canManage && <Button variant="outline" icon={mdiPencilOutline} onClick={() => setOpen({ edit: true })}>{tr("Editar")}</Button>}
              {first && !playing && <Button icon={mdiPlayCircleOutline} onClick={() => setPlaying(first.id)}>{tr("Tocar tudo")}</Button>}
            </PageHeader>
            <div className="chips" style={{ marginBottom: 20 }}>
              <Badge color={st.color}>{st.label}</Badge>
              <Badge color={vis.color} icon={vis.icon}>{r.visibility === "MINISTRY" ? r.visibleToMinistries.map((m) => m.ministry.name).join(", ") : vis.label}</Badge>
              {r.event && <Badge color="#0EA5E9" icon={mdiCalendarOutline}>{r.event.title}, {eventWhen(r.event)}</Badge>}
            </div>
            <div className={playing ? "split wide-side" : ""}>
              <section className="card">
                <div className="card-head"><h2>{tr("Músicas ({0})", r.songs.length)}</h2>{canManage && <Button size="sm" icon={mdiPlus} onClick={() => setOpen({ song: null, songForm: true })}>{tr("Adicionar música")}</Button>}</div>
                {r.songs.length ? (
                  <ol className="list">
                    {r.songs.map((s, i) => {
                      const m = SONG_STATUS[s.status];
                      return (
                        <li key={s.id} className={`song ${s.status === "REMOVED" ? "faded" : ""}`}>
                          <span className="order">{i + 1}</span><Cover song={s} />
                          <div className="grow">
                            <div className="strong">{s.title}</div>
                            <div className="muted small">{[s.artist, s.leadMember && tr("Conduz: {0}", s.leadMember.fullName)].filter(Boolean).join(" • ")}</div>
                            <div className="row tight wrap" style={{ marginTop: 4 }}>
                              {s.tone && <Badge color="#4158D0">{tr("Tom {0}", s.tone)}</Badge>}<Badge color={m.color}>{m.label}</Badge>
                              {songLinks(s).map((l, k) => <a key={k} className="small row tight" href={l.url} target="_blank" rel="noreferrer"><Icon path={mdiOpenInNew} size={14} />{l.label || tr("Abrir link")}</a>)}
                            </div>
                            {s.notes && <p className="muted small pre">{s.notes}</p>}
                          </div>
                          <div className="row actions">
                            {s.status !== "REMOVED" && songVideo(s) && <IconButton icon={mdiPlayCircleOutline} label={tr("Tocar {0}", s.title)} onClick={() => setPlaying(s.id)} />}
                            {(s.song?.lyrics || s.song?.chordChart) && <IconButton icon={mdiTextBoxOutline} label={tr("Letra e cifra de {0}", s.title)} onClick={() => setOpen({ lyrics: s })} />}
                            {canManage && <>
                              <IconButton icon={mdiArrowUp} label={tr("Subir {0}", s.title)} disabled={busy || i === 0} onClick={() => move(r.songs, i, -1)} />
                              <IconButton icon={mdiArrowDown} label={tr("Descer {0}", s.title)} disabled={busy || i === r.songs.length - 1} onClick={() => move(r.songs, i, 1)} />
                              <IconButton icon={mdiPencilOutline} label={tr("Editar {0}", s.title)} onClick={() => setOpen({ song: s, songForm: true })} />
                              <IconButton icon={mdiTrashCanOutline} label={tr("Remover {0}", s.title)} disabled={busy} onClick={() => removeSong(s)} />
                            </>}
                          </div>
                        </li>
                      );
                    })}
                  </ol>
                ) : <Empty icon={mdiPlaylistMusicOutline} title={tr("Nenhuma música adicionada")}>{tr("Adicione músicas do catálogo ou digite uma nova, com tom e link do YouTube.")}</Empty>}
              </section>
              {playing && <aside><Player songs={r.songs} currentId={playing} onChange={setPlaying} /></aside>}
            </div>
            {open?.edit && <RepertoireForm repertoire={r} onClose={() => setOpen(null)} onSaved={saved} />}
            {open?.songForm && <SongDialog base={base} song={open.song} onClose={() => setOpen(null)} onSaved={saved} />}
            {open?.lyrics && <Lyrics song={open.lyrics} onClose={() => setOpen(null)} />}
            {open?.share && <ShareDialog title={tr("Compartilhar repertório")} text={open.share} onClose={() => setOpen(null)} />}
          </>
        );
      }}</Async>
    </>
  );
}
