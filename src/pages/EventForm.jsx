import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { mdiChevronLeft, mdiClose, mdiPlaylistMusicOutline, mdiPlus, mdiTrashCanOutline } from "@mdi/js";
import { useAuth } from "../lib/auth";
import { api, fetchMembers, fetchMinistries } from "../lib/api";
import { useLoad } from "../lib/useLoad";
import { isPastEvent, toISODate } from "../lib/format";
import { DEFAULT_EVENT_ROLE, EVENT_ROLES, ministryIcon, roleText, roleValue } from "../lib/meta";
import { canManageRepertoires, fetchRepertoires, REPERTOIRE_STATUS } from "../lib/music";
import { lower } from "../lib/terms";
import { Async, Avatar, Badge, Banner, Button, Chip, Field, GalleryInput, Icon, IconButton, ImageInput, Input, PageHeader, PersonPicker, Textarea, useAction, useConfirm, useToast } from "../components/ui";
import { tr } from "../lib/i18n";

const ASSIGNMENT = { CONFIRMED: [tr("Confirmou"), "#2DBF8A"], DECLINED: [tr("Recusou"), "#E84D4D"], PENDING: [tr("Sem resposta"), "#F5A623"] };

// O app guarda a escala em "blocks", um bloco por função.
const toPeople = (blocks) => (Array.isArray(blocks) ? blocks : []).flatMap((b) => (b?.people || []).filter((p) => p?.userId).map((p) => ({ userId: p.userId, name: p.name || tr("Sem nome"), role: roleText(p.role || b.title || "") })));
function toBlocks(people) {
  const map = new Map();
  for (const p of people) {
    const role = roleValue(p.role) || DEFAULT_EVENT_ROLE;
    if (!map.has(role)) map.set(role, []);
    map.get(role).push({ userId: p.userId, name: p.name, role });
  }
  return [...map].map(([role, list]) => ({ id: `blk_${crypto.randomUUID()}`, title: role, icon: "account-group-outline", people: list }));
}
const slim = ({ id, name, color, icon }) => ({ id, name: name ?? null, color: color ?? null, icon: icon ?? null });

function EventRepertoires({ event }) {
  const { me, churchId } = useAuth();
  const state = useLoad(() => fetchRepertoires(churchId, { eventId: event.id }), [churchId, event.id]);
  return (
    <section className="card pad stack">
      <h2>{tr("Repertórios")}</h2>
      <Async state={state}>{(list) => <>
        {list.map((r) => <Link key={r.id} className="row tight strong" to={`/repertorios/${r.id}`}><Icon path={mdiPlaylistMusicOutline} /><span className="grow truncate">{r.title}</span><Badge color={REPERTOIRE_STATUS[r.status].color}>{r.songsCount === 1 ? tr("1 música") : tr("{0} músicas", r.songsCount)}</Badge></Link>)}
        {!list.length && <p className="muted">{tr("Nenhum repertório ligado a este evento.")}</p>}
        {canManageRepertoires(me) && <div><Link className="btn outline sm" to={`/repertorios?evento=${event.id}`}><Icon path={mdiPlus} size={18} />{tr("Criar repertório")}</Link></div>}
      </>}</Async>
    </section>
  );
}

function Form({ event, ministries, members }) {
  const confirm = useConfirm();
  const { churchId, terms } = useAuth();
  const navigate = useNavigate();
  const toast = useToast();
  const [busy, run] = useAction();
  const [uploading, setUploading] = useState(0);
  const onBusy = (b) => setUploading((n) => n + (b ? 1 : -1));
  const [f, setF] = useState(() => ({
    title: event?.title || "", description: event?.description || "", dateLabel: event ? event.dateLabel : toISODate(new Date()), timeLabel: event?.timeLabel || "",
    location: event?.location || "", coverImageUrl: event?.coverImageUrl || null, galleryUrls: event?.galleryUrls || [],
    ministryIds: event?.ministries.map((m) => m.id) || [], visibility: event?.visibility?.mode === "ministries" ? "ministries" : "all",
    visibleIds: event?.visibility?.ministries?.map((m) => m.id) || [], people: toPeople(event?.blocks), excluded: event?.excludedUserIds || [],
  }));
  const set = (k) => (v) => setF((s) => ({ ...s, [k]: v }));
  const toggle = (k, id) => setF((s) => ({ ...s, [k]: s[k].includes(id) ? s[k].filter((x) => x !== id) : [...s[k], id] }));

  // Equipes selecionadas: todos participam, menos quem for desmarcado.
  const [teams, setTeams] = useState({});
  const [teamError, setTeamError] = useState(null);
  const missing = f.ministryIds.filter((id) => !teams[id]).join();
  useEffect(() => {
    if (!missing) return;
    let alive = true;
    setTeamError(null);
    Promise.all(missing.split(",").map(async (id) => [id, (await api(`/churches/${churchId}/ministries/${id}/members`)).items]))
      .then((rows) => alive && setTeams((t) => ({ ...t, ...Object.fromEntries(rows) })), (e) => alive && setTeamError(e.message));
    return () => { alive = false; };
  }, [missing, churchId]);
  const team = [...new Map(f.ministryIds.flatMap((id) => teams[id] || []).map((p) => [p.userId, p])).values()];

  const byId = new Map(members.filter((m) => m.userId).map((m) => [m.userId, m]));
  const answers = new Map((event?.assignments || []).map((a) => [a.userId, a]));

  const save = () => {
    if (!f.ministryIds.length) return toast(tr("Escolha pelo menos um item em {0}.", terms.ministries), "error");
    if (f.visibility === "ministries" && !f.visibleIds.length) return toast(tr("Escolha quem pode ver o evento."), "error");
    const pick = (ids) => ids.map((id) => ministries.find((m) => m.id === id)).filter(Boolean).map(slim);
    const inTeam = new Set(team.map((p) => p.userId));
    const body = {
      title: f.title.trim(), description: f.description.trim() || null, dateLabel: f.dateLabel, timeLabel: f.timeLabel || null, location: f.location.trim() || null,
      coverImageUrl: f.coverImageUrl, galleryUrls: f.galleryUrls, ministries: pick(f.ministryIds), blocks: toBlocks(f.people),
      excludedUserIds: missing ? f.excluded : f.excluded.filter((id) => inTeam.has(id)),
      visibility: f.visibility === "all" ? { mode: "all" } : { mode: "ministries", ministries: pick(f.visibleIds) },
    };
    const path = `/churches/${churchId}/events`;
    return run(async () => {
      await api(event ? `${path}/${event.id}` : path, { method: event ? "PATCH" : "POST", body });
      navigate("/eventos");
    }, event ? tr("Evento atualizado.") : tr("Evento criado."));
  };

  const remove = async () => {
    if (!(await confirm({ title: tr("Excluir {0}?", event.title), action: tr("Excluir evento"), text: tr("A escala, as respostas e os resultados deste evento também são apagados. Não dá para desfazer.") }))) return;
    run(async () => { await api(`/churches/${churchId}/events/${event.id}`, { method: "DELETE" }); navigate("/eventos"); }, tr("Evento excluído."));
  };

  const chips = (key) => (
    <div className="chips">{ministries.map((m) => <Chip key={m.id} icon={ministryIcon(m)} color={m.color} active={f[key].includes(m.id)} onClick={() => toggle(key, m.id)}>{m.name}</Chip>)}</div>
  );

  return (
    <form onSubmit={(e) => { e.preventDefault(); save(); }}>
      <PageHeader title={event ? tr("Editar evento") : tr("Criar evento")} subtitle={event ? null : tr("Ao salvar, quem pode ver o evento recebe uma notificação no app.")}>
        {event && <Button variant="danger-text" icon={mdiTrashCanOutline} disabled={busy} onClick={remove}>{tr("Excluir")}</Button>}<Link className="btn outline" to="/eventos">{tr("Cancelar")}</Link><Button type="submit" loading={busy} disabled={uploading > 0}>{event ? tr("Salvar") : tr("Criar evento")}</Button>
      </PageHeader>
      <div className="split">
        <div className="stack lg">
          <section className="card pad form-grid">
            <Field label={tr("Título")}><Input required value={f.title} onValue={set("title")} /></Field>
            <Field className="s6" label={tr("Data")}><Input type="date" required value={f.dateLabel} onValue={set("dateLabel")} /></Field>
            <Field className="s6" label={tr("Horário")}><Input type="time" value={f.timeLabel} onValue={set("timeLabel")} /></Field>
            <Field label={tr("Local")}><Input value={f.location} onValue={set("location")} /></Field>
            <Field label={tr("Descrição")}><Textarea value={f.description} onValue={set("description")} /></Field>
          </section>

          <section className="card pad stack">
            <div><h2>{tr("{0} no evento", terms.ministries)}</h2><p className="muted">{tr("Escolha pelo menos um. A equipe toda participa, e você pode desmarcar pessoas.")}</p></div>
            {ministries.length ? chips("ministryIds") : <Banner kind="warn" action={<Link className="btn outline sm" to="/ministerios">{tr("Cadastrar")}</Link>}>{tr("Cadastre um item em {0} antes de criar o evento.", terms.ministries)}</Banner>}
            {teamError && <Banner kind="error">{teamError}</Banner>}
            {team.length > 0 && (
              <details><summary className="strong">{tr("Participantes da equipe ({0} de {1})", team.filter((p) => !f.excluded.includes(p.userId)).length, team.length)}</summary>
                {team.map((p) => <label key={p.userId} className="person-line"><input type="checkbox" checked={!f.excluded.includes(p.userId)} onChange={() => toggle("excluded", p.userId)} /><Avatar name={p.name || p.email} url={p.photoUrl} size="xs" /><span className="grow truncate">{p.name || p.email} <span className="muted small">{roleText(p.roleName)}</span></span></label>)}
              </details>
            )}
          </section>

          <section className="card pad stack">
            <div><h2>{terms.schedule}</h2><p className="muted">{tr("Quem for adicionado recebe uma notificação com a função.")}</p></div>
            <PersonPicker people={[...byId.values()].map((m) => ({ ...m, id: m.userId }))} exclude={f.people.map((p) => p.userId)} placeholder={tr("Adicionar pessoa")} onPick={(p) => set("people")([...f.people, { userId: p.id, name: p.name, role: "" }])} />
            <datalist id="funcoes-evento">{EVENT_ROLES.map((r) => <option key={r} value={tr(r)} />)}</datalist>
            {f.people.map((p, i) => {
              const a = ASSIGNMENT[answers.get(p.userId)?.status || "PENDING"];
              return (
                <div key={i} className="row wrap"><Avatar name={p.name} url={byId.get(p.userId)?.photoUrl} /><div className="grow"><div className="strong truncate">{p.name}</div>{answers.get(p.userId)?.notes && <div className="muted small">{answers.get(p.userId).notes}</div>}</div>
                  {event && <Badge color={a[1]}>{a[0]}</Badge>}
                  <Input list="funcoes-evento" required style={{ maxWidth: 180 }} aria-label={tr("Função de {0}", p.name)} placeholder={tr("Função")} value={p.role} onValue={(role) => set("people")(f.people.map((x, j) => (j === i ? { ...x, role } : x)))} />
                  <IconButton icon={mdiClose} label={tr("Remover {0}", p.name)} onClick={() => set("people")(f.people.filter((_, j) => j !== i))} /></div>
              );
            })}
          </section>
        </div>

        <aside className="stack lg">
          <section className="card pad stack">
            <h2>{tr("Quem pode ver")}</h2>
            <div className="chips"><Chip active={f.visibility === "all"} onClick={() => set("visibility")("all")}>{tr("Toda a igreja")}</Chip><Chip active={f.visibility === "ministries"} onClick={() => set("visibility")("ministries")}>{tr("Só {0}", lower(terms.ministries))}</Chip></div>
            {f.visibility === "ministries" && <>{chips("visibleIds")}<Banner kind="warn">{tr("Se você não fizer parte de um dos escolhidos, este evento também deixa de aparecer para você.")}</Banner></>}
          </section>
          {event && <EventRepertoires event={event} />}
          <section className="card pad stack">
            <ImageInput label={tr("Capa")} value={f.coverImageUrl} onValue={set("coverImageUrl")} onBusy={onBusy} />
            <GalleryInput label={tr("Galeria")} value={f.galleryUrls} onValue={set("galleryUrls")} onBusy={onBusy} />
          </section>
          {event && isPastEvent(event) && <Banner>{tr("Evento realizado. Registre os resultados na lista de eventos realizados.")}</Banner>}
        </aside>
      </div>
    </form>
  );
}

export default function EventForm() {
  const { id } = useParams();
  const { churchId } = useAuth();
  const state = useLoad(async () => {
    const [event, ministries, members] = await Promise.all([id ? api(`/churches/${churchId}/events/${id}`) : null, fetchMinistries(churchId), fetchMembers()]);
    return { event, ministries, members };
  }, [id, churchId]);
  return <><Link className="back" to="/eventos"><Icon path={mdiChevronLeft} size={18} />{tr("Eventos")}</Link><Async state={state}>{(d) => <Form key={id || "novo"} {...d} />}</Async></>;
}
