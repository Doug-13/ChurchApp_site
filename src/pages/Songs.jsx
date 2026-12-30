import { useState } from "react";
import { Link } from "react-router-dom";
import { mdiArchiveArrowDownOutline, mdiChevronLeft, mdiMusicBoxMultipleOutline, mdiPlus } from "@mdi/js";
import { useAuth } from "../lib/auth";
import { api } from "../lib/api";
import { useLoad } from "../lib/useLoad";
import { matches } from "../lib/format";
import { canManageSongs, safeUrl, TONES } from "../lib/music";
import { Async, Badge, Banner, Button, Dialog, Empty, Field, Icon, Input, PageHeader, Search, Select, Textarea, useAction, useConfirm } from "../components/ui";

function SongForm({ song, readOnly, onClose, onSaved }) {
  const { churchId } = useAuth();
  const confirm = useConfirm();
  const [busy, run] = useAction();
  const extra = song?.links?.slice(1) || [];
  const [f, setF] = useState({ title: song?.title || "", artist: song?.artist || "", defaultTone: song?.defaultTone || "", url: song?.links?.[0]?.url || "", lyrics: song?.lyrics || "", chordChart: song?.chordChart || "", notes: song?.notes || "" });
  const p = (k) => ({ value: f[k], onValue: (v) => setF((s) => ({ ...s, [k]: v })), disabled: readOnly });
  const path = `/churches/${churchId}/songs${song ? `/${song.id}` : ""}`;
  const tones = f.defaultTone && !TONES.includes(f.defaultTone) ? [f.defaultTone, ...TONES] : TONES;

  const save = () => run(async () => {
    const { url, ...rest } = f;
    const first = url.trim() ? [{ label: song?.links?.[0]?.label || "Ouvir", url: url.trim() }] : [];
    // Os textos vão vazios quando apagados, para o servidor limpar o campo.
    await api(path, { method: song ? "PATCH" : "POST", body: { ...rest, title: f.title.trim(), links: [...first, ...extra.map((l) => ({ label: l.label || "Link", url: l.url }))] } });
    onSaved();
  }, song ? "Música atualizada." : "Música criada.");
  const archive = async () => {
    if (!(await confirm({ title: `Arquivar ${song.title}?`, action: "Arquivar", text: "Ela sai do catálogo, mas continua nos repertórios que já existem." }))) return;
    run(async () => { await api(path, { method: "DELETE" }); onSaved(); }, "Música arquivada.");
  };

  return (
    <Dialog title={readOnly ? song.title : song ? "Editar música" : "Criar música"} size="wide" color="#EC4899" onClose={onClose} onSubmit={readOnly ? undefined : save}
      footer={!readOnly && <>{song && <Button className="push" variant="danger-text" icon={mdiArchiveArrowDownOutline} disabled={busy} onClick={archive}>Arquivar</Button>}<Button variant="outline" onClick={onClose}>Cancelar</Button><Button type="submit" loading={busy}>Salvar música</Button></>}>
      <div className="form-grid">
        <Field className="s6" label="Título"><Input required maxLength={160} {...p("title")} /></Field>
        <Field className="s6" label="Artista"><Input maxLength={120} {...p("artist")} /></Field>
        <Field className="s4" label="Tom padrão"><Select {...p("defaultTone")}><option value="">Não definido</option>{tones.map((t) => <option key={t} value={t}>{t}</option>)}</Select></Field>
        <Field className="s8" label="Link para ouvir"><Input type="url" pattern="https?://.+" title="O link precisa começar com http:// ou https://" placeholder="https://youtu.be/..." {...p("url")} /></Field>
        <Field className="s6" label="Letra"><Textarea rows={12} {...p("lyrics")} /></Field>
        <Field className="s6" label="Cifra"><Textarea rows={12} className="input mono" {...p("chordChart")} /></Field>
        <Field label="Observações"><Textarea style={{ minHeight: 70 }} {...p("notes")} /></Field>
      </div>
    </Dialog>
  );
}

export default function Songs() {
  const { me, churchId } = useAuth();
  const canManage = canManageSongs(me);
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(null);
  const state = useLoad(() => api(`/churches/${churchId}/songs`), [churchId]);
  const add = canManage && <Button icon={mdiPlus} onClick={() => setOpen({})}>Criar música</Button>;
  return (
    <>
      <Link className="back" to="/repertorios"><Icon path={mdiChevronLeft} size={18} />Repertórios</Link>
      <PageHeader title="Catálogo de músicas" subtitle="Letra, cifra, tom e link de cada música, para usar em qualquer repertório.">{add}</PageHeader>
      {!canManage && <div style={{ marginBottom: 16 }}><Banner>Você pode consultar o catálogo. Para editar, peça ao responsável para ligar a permissão &quot;Gerenciar catálogo de músicas&quot; no seu cadastro.</Banner></div>}
      <Async state={state}>{(all) => {
        if (!all.length) return <Empty icon={mdiMusicBoxMultipleOutline} title="Catálogo vazio" action={add}>Cadastre as músicas que a igreja canta para montar repertórios mais rápido.</Empty>;
        const list = all.filter((s) => matches(q, s.title, s.artist));
        return (
          <>
            <div className="toolbar"><Search value={q} onValue={setQ} placeholder="Buscar por título ou artista" /><span className="muted small" role="status">{list.length} de {all.length}</span></div>
            {list.length ? (
              <div className="card table-wrap"><table>
                <thead><tr><th>Música</th><th>Tom</th><th>Conteúdo</th><th className="num">Repertórios</th></tr></thead>
                <tbody>{list.map((s) => (
                  <tr key={s.id} className="click" onClick={() => setOpen({ song: s })}>
                    <td><button type="button" className="link-cell">{s.title}</button><div className="muted small">{s.artist}</div></td>
                    <td>{s.defaultTone || <span className="muted">Não definido</span>}</td>
                    <td><span className="row tight wrap">{s.lyrics && <Badge color="#4158D0">Letra</Badge>}{s.chordChart && <Badge color="#7C3AED">Cifra</Badge>}{safeUrl(s.links?.[0]?.url) && <Badge color="#EC4899">Link</Badge>}</span></td>
                    <td className="num">{s._count.repertoireSongs}</td>
                  </tr>
                ))}</tbody>
              </table></div>
            ) : <Empty icon={mdiMusicBoxMultipleOutline} title="Nada encontrado">Tente outra busca.</Empty>}
          </>
        );
      }}</Async>
      {open && <SongForm song={open.song} readOnly={!canManage} onClose={() => setOpen(null)} onSaved={() => { setOpen(null); state.reload(); }} />}
    </>
  );
}
