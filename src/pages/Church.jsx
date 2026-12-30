import { useState } from "react";
import { mdiContentCopy, mdiDownload } from "@mdi/js";
import qrcode from "qrcode-generator";
import { useAuth } from "../lib/auth";
import { api, fetchMembers } from "../lib/api";
import { useLoad } from "../lib/useLoad";
import { TERM_DEFAULTS, TERM_PRESETS, TERM_SUGGESTIONS } from "../lib/terms";
import { Async, Avatar, Banner, Button, Chip, Field, Icon, ImageInput, Input, PageHeader, Select, Switch, Tabs, Textarea, useAction, useToast } from "../components/ui";
import { tr, untr } from "../lib/i18n";

const str = (o, keys) => Object.fromEntries(keys.map((k) => [k, o?.[k] || ""]));
const trimAll = (o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, typeof v === "string" ? v.trim() : v]));

function Profile() {
  const { church, churchId, reload } = useAuth();
  const [busy, run] = useAction();
  const [uploading, setUploading] = useState(false);
  const [f, setF] = useState({ ...str(church, ["name", "cnpj", "phone", "email", "site", "about", "serviceTimes"]), logoUrl: church.logoUrl, isPublic: church.isPublic, requiresApproval: church.requiresApproval, acceptingMembers: church.acceptingMembers });
  const [addr, setAddr] = useState({ ...str(church.address, ["street", "number", "district", "city", "stateUF", "zip"]), city: church.address?.city || church.city || "", stateUF: church.address?.stateUF || church.state || "" });
  const [social, setSocial] = useState(str(church.social, ["instagram", "youtube"]));
  const set = (k) => (v) => setF((s) => ({ ...s, [k]: v }));
  const a = (k) => ({ value: addr[k], onValue: (v) => setAddr((s) => ({ ...s, [k]: v })) });

  const save = () => run(async () => {
    const t = trimAll(f);
    const site = t.site && !/^https?:\/\//i.test(t.site) ? `https://${t.site}` : t.site;
    const address = trimAll(addr);
    // E-mail e site vazios vão como null: o back-end valida o formato do texto.
    await api(`/churches/${churchId}/profile`, { method: "PATCH", body: { ...t, email: t.email || null, site: site || null, address, city: address.city, state: address.stateUF, social: trimAll(social) } });
    await reload();
  }, tr("Dados da igreja salvos."));

  return (
    <form className="split" onSubmit={(e) => { e.preventDefault(); save(); }}>
      <div className="stack lg">
        <section className="card pad form-grid">
          <Field className="s8" label={tr("Nome da igreja")}><Input required value={f.name} onValue={set("name")} /></Field>
          <Field className="s4" label={tr("CNPJ")}><Input value={f.cnpj} onValue={set("cnpj")} /></Field>
          <Field label={tr("Sobre")}><Textarea maxLength={800} value={f.about} onValue={set("about")} /></Field>
          <Field label={tr("Horários dos cultos")}><Textarea maxLength={300} style={{ minHeight: 80 }} value={f.serviceTimes} onValue={set("serviceTimes")} /></Field>
        </section>
        <section className="card pad form-grid">
          <h2>{tr("Contato")}</h2>
          <Field className="s6" label={tr("Telefone")}><Input type="tel" value={f.phone} onValue={set("phone")} /></Field>
          <Field className="s6" label={tr("E-mail")}><Input type="email" value={f.email} onValue={set("email")} /></Field>
          <Field label={tr("Site")}><Input value={f.site} onValue={set("site")} placeholder={tr("www.suaigreja.com.br")} /></Field>
          <Field className="s6" label={tr("Instagram")}><Input value={social.instagram} onValue={(v) => setSocial({ ...social, instagram: v })} /></Field>
          <Field className="s6" label={tr("YouTube")}><Input value={social.youtube} onValue={(v) => setSocial({ ...social, youtube: v })} /></Field>
        </section>
        <section className="card pad form-grid">
          <h2>{tr("Endereço")}</h2>
          <Field className="s8" label={tr("Rua")}><Input {...a("street")} /></Field><Field className="s4" label={tr("Número")}><Input {...a("number")} /></Field>
          <Field className="s6" label={tr("Bairro")}><Input {...a("district")} /></Field><Field className="s6" label={tr("CEP")}><Input {...a("zip")} /></Field>
          <Field className="s8" label={tr("Cidade")}><Input {...a("city")} /></Field><Field className="s4" label={tr("UF")}><Input maxLength={2} {...a("stateUF")} /></Field>
        </section>
      </div>
      <aside className="stack lg">
        <section className="card pad"><ImageInput contain label={tr("Logo")} value={f.logoUrl} onValue={set("logoUrl")} onBusy={setUploading} /></section>
        <section className="card pad">
          <h2>{tr("Entrada de membros")}</h2>
          <Switch label={tr("Aceitar novos membros")} checked={f.acceptingMembers} onValue={set("acceptingMembers")} />
          <Switch label={tr("Aprovar cada pedido")} hint={tr("Você libera a entrada de cada pessoa.")} checked={f.requiresApproval} onValue={set("requiresApproval")} />
          <Switch label={tr("Aparecer na busca do app")} hint={tr("Sem isso, só entra quem tiver o código.")} checked={f.isPublic} onValue={set("isPublic")} />
        </section>
        <Button type="submit" loading={busy} disabled={uploading}>{tr("Salvar dados")}</Button>
      </aside>
    </form>
  );
}

const PIX = { CPF: "CPF", CNPJ: "CNPJ", EMAIL: tr("E-mail"), PHONE: tr("Telefone"), RANDOM: tr("Chave aleatória") };

// O código e o QR vêm da última versão salva.
function PixCard({ payload }) {
  const toast = useToast();
  const qr = qrcode(0, "M");
  qr.addData(payload);
  qr.make();
  const url = qr.createDataURL(8, 16);
  const copy = () => navigator.clipboard.writeText(payload).then(() => toast(tr("Código PIX copiado.")), () => toast(tr("Não foi possível copiar."), "error"));
  return (
    <section className="card pad row wrap" style={{ gap: 24 }}>
      <img src={url} alt={tr("QR code do PIX da igreja")} width={150} height={150} style={{ borderRadius: 14 }} />
      <div className="stack sm grow" style={{ minWidth: 240 }}>
        <h2>{tr("QR code do PIX")}</h2><p className="muted">{tr("É o mesmo que as pessoas veem no app. Baixe para imprimir ou projetar no culto.")}</p>
        <div className="row tight wrap"><a className="btn outline sm" href={url} download="pix-igreja.gif"><Icon path={mdiDownload} size={18} />{tr("Baixar QR code")}</a><Button variant="outline" size="sm" icon={mdiContentCopy} onClick={copy}>{tr("Copiar código PIX")}</Button></div>
      </div>
    </section>
  );
}

function GivingForm({ data, reload }) {
  const { churchId } = useAuth();
  const [busy, run] = useAction();
  const [f, setF] = useState({ enabled: data.enabled, ...str(data, ["message", "verse", "otherInfo"]) });
  const [pix, setPix] = useState({ ...str(data.pix, ["key", "receiverName", "city"]), keyType: data.pix?.keyType || "CNPJ" });
  const [bank, setBank] = useState(str(data.bank, ["bankName", "bankCode", "agency", "account", "accountType", "holderName", "holderDocument"]));
  const p = (k) => ({ value: pix[k], onValue: (v) => setPix((s) => ({ ...s, [k]: v })) });
  const b = (k) => ({ value: bank[k], onValue: (v) => setBank((s) => ({ ...s, [k]: v })) });
  const save = () => run(async () => {
    const bk = trimAll(bank);
    await api(`/churches/${churchId}/giving`, { method: "PUT", body: {
      ...trimAll(f), pix: pix.key.trim() ? trimAll(pix) : null,
      bank: bk.bankName || bk.agency || bk.account ? { ...bk, accountType: bk.accountType || null } : null,
    } });
    reload();
  }, tr("Dados de contribuição salvos."));
  return (
    <form className="stack lg" style={{ maxWidth: 820 }} onSubmit={(e) => { e.preventDefault(); save(); }}>
      <Banner>{tr("O app só mostra estes dados. O pagamento é feito no banco de cada pessoa. Confira tudo antes de salvar.")}</Banner>
      <section className="card pad form-grid">
        <Switch label={tr("Mostrar a tela de contribuição no app")} checked={f.enabled} onValue={(v) => setF({ ...f, enabled: v })} />
        <Field label={tr("Mensagem")}><Textarea maxLength={600} value={f.message} onValue={(v) => setF({ ...f, message: v })} /></Field>
        <Field label={tr("Versículo")}><Input maxLength={300} value={f.verse} onValue={(v) => setF({ ...f, verse: v })} /></Field>
      </section>
      {data.pixPayload && <PixCard payload={data.pixPayload} />}
      <section className="card pad form-grid">
        <h2>{tr("PIX")}</h2>
        <Field className="s4" label={tr("Tipo de chave")}><Select {...p("keyType")}>{Object.entries(PIX).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</Select></Field>
        <Field className="s8" label={tr("Chave")}><Input maxLength={77} {...p("key")} /></Field>
        <Field className="s6" label={tr("Nome de quem recebe")}><Input maxLength={120} {...p("receiverName")} /></Field><Field className="s6" label={tr("Cidade")}><Input maxLength={60} {...p("city")} /></Field>
      </section>
      <section className="card pad form-grid">
        <h2>{tr("Conta bancária")}</h2>
        <Field className="s8" label={tr("Banco")}><Input maxLength={80} {...b("bankName")} /></Field><Field className="s4" label={tr("Código do banco")}><Input maxLength={10} {...b("bankCode")} /></Field>
        <Field className="s4" label={tr("Agência")}><Input maxLength={20} {...b("agency")} /></Field><Field className="s4" label={tr("Conta")}><Input maxLength={30} {...b("account")} /></Field>
        <Field className="s4" label={tr("Tipo")}><Select {...b("accountType")}><option value="">{tr("Não informado")}</option><option value="CORRENTE">{tr("Corrente")}</option><option value="POUPANCA">{tr("Poupança")}</option></Select></Field>
        <Field className="s8" label={tr("Titular")}><Input maxLength={120} {...b("holderName")} /></Field><Field className="s4" label={tr("CPF ou CNPJ")}><Input maxLength={30} {...b("holderDocument")} /></Field>
        <Field label={tr("Outras formas de contribuir")}><Textarea maxLength={1000} value={f.otherInfo} onValue={(v) => setF({ ...f, otherInfo: v })} /></Field>
      </section>
      <div><Button type="submit" loading={busy}>{tr("Salvar contribuição")}</Button></div>
    </form>
  );
}

function Giving() {
  const { churchId } = useAuth();
  const state = useLoad(() => api(`/churches/${churchId}/giving`), [churchId]);
  return <Async state={state}>{(d) => <GivingForm data={d} reload={state.reload} />}</Async>;
}

const TERM_LABELS = { cell: tr("Células (no plural)"), cellMeeting: tr("Reunião da célula"), cellLeader: tr("Líder da célula"), ministry: tr("Ministério (no singular)"), member: tr("Membro (no singular)"), news: tr("Avisos (no plural)"), schedule: tr("Escala"), pastor: tr("Pastor") };

// O termo padrão é gravado em português e aparece no idioma de cada pessoa.
const show = (terms) => Object.fromEntries(Object.entries(terms).map(([k, v]) => [k, tr(v)]));

function Terms() {
  const { church, churchId, reload } = useAuth();
  const toast = useToast();
  const [busy, run] = useAction();
  const [f, setF] = useState(() => show({ ...TERM_DEFAULTS, ...church.terminology }));
  const save = () => {
    const body = Object.fromEntries(Object.entries(f).map(([k, v]) => [k, untr(v, TERM_SUGGESTIONS[k] || [])]));
    if (Object.values(body).some((v) => !v)) return toast(tr("Preencha todos os termos."), "error");
    return run(async () => { await api(`/churches/${churchId}/terminology`, { method: "PATCH", body }); await reload(); }, tr("Termos salvos."));
  };
  return (
    <form className="stack" style={{ maxWidth: 820 }} onSubmit={(e) => { e.preventDefault(); save(); }}>
      <p className="muted">{tr("Use os nomes que a sua igreja já usa. A troca vale para este site e para o app.")}</p>
      <div className="stack sm"><h2>{tr("Modelos por denominação")}</h2><div className="chips">{TERM_PRESETS.map(([label, terms]) => <Chip key={label} active={Object.entries(terms).every(([k, v]) => f[k] === tr(v))} onClick={() => setF(show(terms))}>{tr(label)}</Chip>)}</div></div>
      <section className="card pad form-grid">{Object.entries(TERM_LABELS).map(([k, l]) => <Field key={k} className="s6" label={l}><Input required maxLength={64} list={`termos-${k}`} value={f[k]} onValue={(v) => setF({ ...f, [k]: v })} /><datalist id={`termos-${k}`}>{TERM_SUGGESTIONS[k].map((s) => <option key={s} value={tr(s)} />)}</datalist></Field>)}</section>
      <div className="row"><Button type="submit" loading={busy}>{tr("Salvar termos")}</Button><Button variant="outline" onClick={() => setF(show(TERM_DEFAULTS))}>{tr("Voltar ao padrão")}</Button></div>
    </form>
  );
}

// Resumo do que a tela "Perfil da igreja" mostra no app.
function Preview() {
  const { church } = useAuth();
  const members = useLoad(fetchMembers, [church.id]);
  const ad = church.address || {};
  const row = (label, value) => value && <div><dt>{label}</dt><dd className="pre">{value}</dd></div>;
  return (
    <div className="stack lg" style={{ maxWidth: 720 }}>
      <section className="hero"><div className="row"><Avatar name={church.name} url={church.logoUrl} size="hero-av" /><div><h1>{church.name}</h1><div className="greet">{[church.city, church.state].filter(Boolean).join(" • ")}</div></div></div></section>
      <section className="card pad stack">
        <h2>{tr("Sobre a igreja")}</h2><p className="pre">{church.about || <span className="muted">{tr("Sem descrição. Preencha na aba Perfil.")}</span>}</p>
        <dl className="info">
          {row(tr("Horários de culto"), church.serviceTimes)}
          {row(tr("Endereço"), [ad.street, ad.number, ad.district, ad.city, ad.stateUF, ad.zip].filter(Boolean).join(", "))}
          {row(tr("Telefone"), church.phone)}{row(tr("E-mail"), church.email)}{row(tr("Site"), church.site)}{row(tr("Instagram"), church.social?.instagram)}{row("YouTube", church.social?.youtube)}
          {row(tr("Membros ativos"), members.data && String(members.data.length))}
          {row(tr("Entrada"), !church.acceptingMembers ? tr("Não está aceitando membros") : church.requiresApproval ? tr("Com aprovação") : tr("Livre"))}
        </dl>
      </section>
    </div>
  );
}

export default function Church() {
  const [tab, setTab] = useState("perfil");
  return (
    <>
      <PageHeader title={tr("Dados da igreja")} subtitle={tr("Informações que as pessoas veem no app.")} />
      <Tabs label={tr("Dados da igreja")} value={tab} onValue={setTab} items={[{ id: "perfil", label: tr("Perfil") }, { id: "contribuicao", label: tr("Contribuição") }, { id: "termos", label: tr("Termos") }, { id: "previa", label: tr("Como aparece no app") }]} />
      {tab === "perfil" ? <Profile /> : tab === "contribuicao" ? <Giving /> : tab === "previa" ? <Preview /> : <Terms />}
    </>
  );
}
