import { useState } from "react";
import { mdiContentCopy, mdiDownload } from "@mdi/js";
import qrcode from "qrcode-generator";
import { useAuth } from "../lib/auth";
import { api, fetchMembers } from "../lib/api";
import { useLoad } from "../lib/useLoad";
import { TERM_DEFAULTS } from "../lib/terms";
import { Async, Avatar, Banner, Button, Field, Icon, ImageInput, Input, PageHeader, Select, Switch, Tabs, Textarea, useAction, useToast } from "../components/ui";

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
  }, "Dados da igreja salvos.");

  return (
    <form className="split" onSubmit={(e) => { e.preventDefault(); save(); }}>
      <div className="stack lg">
        <section className="card pad form-grid">
          <Field className="s8" label="Nome da igreja"><Input required value={f.name} onValue={set("name")} /></Field>
          <Field className="s4" label="CNPJ"><Input value={f.cnpj} onValue={set("cnpj")} /></Field>
          <Field label="Sobre"><Textarea maxLength={800} value={f.about} onValue={set("about")} /></Field>
          <Field label="Horários dos cultos"><Textarea maxLength={300} style={{ minHeight: 80 }} value={f.serviceTimes} onValue={set("serviceTimes")} /></Field>
        </section>
        <section className="card pad form-grid">
          <h2>Contato</h2>
          <Field className="s6" label="Telefone"><Input type="tel" value={f.phone} onValue={set("phone")} /></Field>
          <Field className="s6" label="E-mail"><Input type="email" value={f.email} onValue={set("email")} /></Field>
          <Field label="Site"><Input value={f.site} onValue={set("site")} placeholder="www.suaigreja.com.br" /></Field>
          <Field className="s6" label="Instagram"><Input value={social.instagram} onValue={(v) => setSocial({ ...social, instagram: v })} /></Field>
          <Field className="s6" label="YouTube"><Input value={social.youtube} onValue={(v) => setSocial({ ...social, youtube: v })} /></Field>
        </section>
        <section className="card pad form-grid">
          <h2>Endereço</h2>
          <Field className="s8" label="Rua"><Input {...a("street")} /></Field><Field className="s4" label="Número"><Input {...a("number")} /></Field>
          <Field className="s6" label="Bairro"><Input {...a("district")} /></Field><Field className="s6" label="CEP"><Input {...a("zip")} /></Field>
          <Field className="s8" label="Cidade"><Input {...a("city")} /></Field><Field className="s4" label="UF"><Input maxLength={2} {...a("stateUF")} /></Field>
        </section>
      </div>
      <aside className="stack lg">
        <section className="card pad"><ImageInput contain label="Logo" value={f.logoUrl} onValue={set("logoUrl")} onBusy={setUploading} /></section>
        <section className="card pad">
          <h2>Entrada de membros</h2>
          <Switch label="Aceitar novos membros" checked={f.acceptingMembers} onValue={set("acceptingMembers")} />
          <Switch label="Aprovar cada pedido" hint="Você libera a entrada de cada pessoa." checked={f.requiresApproval} onValue={set("requiresApproval")} />
          <Switch label="Aparecer na busca do app" hint="Sem isso, só entra quem tiver o código." checked={f.isPublic} onValue={set("isPublic")} />
        </section>
        <Button type="submit" loading={busy} disabled={uploading}>Salvar dados</Button>
      </aside>
    </form>
  );
}

const PIX = { CPF: "CPF", CNPJ: "CNPJ", EMAIL: "E-mail", PHONE: "Telefone", RANDOM: "Chave aleatória" };

// O código e o QR vêm da última versão salva.
function PixCard({ payload }) {
  const toast = useToast();
  const qr = qrcode(0, "M");
  qr.addData(payload);
  qr.make();
  const url = qr.createDataURL(8, 16);
  const copy = () => navigator.clipboard.writeText(payload).then(() => toast("Código PIX copiado."), () => toast("Não foi possível copiar.", "error"));
  return (
    <section className="card pad row wrap" style={{ gap: 24 }}>
      <img src={url} alt="QR code do PIX da igreja" width={150} height={150} style={{ borderRadius: 14 }} />
      <div className="stack sm grow" style={{ minWidth: 240 }}>
        <h2>QR code do PIX</h2><p className="muted">É o mesmo que as pessoas veem no app. Baixe para imprimir ou projetar no culto.</p>
        <div className="row tight wrap"><a className="btn outline sm" href={url} download="pix-igreja.gif"><Icon path={mdiDownload} size={18} />Baixar QR code</a><Button variant="outline" size="sm" icon={mdiContentCopy} onClick={copy}>Copiar código PIX</Button></div>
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
  }, "Dados de contribuição salvos.");
  return (
    <form className="stack lg" style={{ maxWidth: 820 }} onSubmit={(e) => { e.preventDefault(); save(); }}>
      <Banner>O app só mostra estes dados. O pagamento é feito no banco de cada pessoa. Confira tudo antes de salvar.</Banner>
      <section className="card pad form-grid">
        <Switch label="Mostrar a tela de contribuição no app" checked={f.enabled} onValue={(v) => setF({ ...f, enabled: v })} />
        <Field label="Mensagem"><Textarea maxLength={600} value={f.message} onValue={(v) => setF({ ...f, message: v })} /></Field>
        <Field label="Versículo"><Input maxLength={300} value={f.verse} onValue={(v) => setF({ ...f, verse: v })} /></Field>
      </section>
      {data.pixPayload && <PixCard payload={data.pixPayload} />}
      <section className="card pad form-grid">
        <h2>PIX</h2>
        <Field className="s4" label="Tipo de chave"><Select {...p("keyType")}>{Object.entries(PIX).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</Select></Field>
        <Field className="s8" label="Chave"><Input maxLength={77} {...p("key")} /></Field>
        <Field className="s6" label="Nome de quem recebe"><Input maxLength={120} {...p("receiverName")} /></Field><Field className="s6" label="Cidade"><Input maxLength={60} {...p("city")} /></Field>
      </section>
      <section className="card pad form-grid">
        <h2>Conta bancária</h2>
        <Field className="s8" label="Banco"><Input maxLength={80} {...b("bankName")} /></Field><Field className="s4" label="Código do banco"><Input maxLength={10} {...b("bankCode")} /></Field>
        <Field className="s4" label="Agência"><Input maxLength={20} {...b("agency")} /></Field><Field className="s4" label="Conta"><Input maxLength={30} {...b("account")} /></Field>
        <Field className="s4" label="Tipo"><Select {...b("accountType")}><option value="">Não informado</option><option value="CORRENTE">Corrente</option><option value="POUPANCA">Poupança</option></Select></Field>
        <Field className="s8" label="Titular"><Input maxLength={120} {...b("holderName")} /></Field><Field className="s4" label="CPF ou CNPJ"><Input maxLength={30} {...b("holderDocument")} /></Field>
        <Field label="Outras formas de contribuir"><Textarea maxLength={1000} value={f.otherInfo} onValue={(v) => setF({ ...f, otherInfo: v })} /></Field>
      </section>
      <div><Button type="submit" loading={busy}>Salvar contribuição</Button></div>
    </form>
  );
}

function Giving() {
  const { churchId } = useAuth();
  const state = useLoad(() => api(`/churches/${churchId}/giving`), [churchId]);
  return <Async state={state}>{(d) => <GivingForm data={d} reload={state.reload} />}</Async>;
}

const TERM_LABELS = { cell: "Células (no plural)", cellMeeting: "Reunião da célula", cellLeader: "Líder da célula", ministry: "Ministério (no singular)", member: "Membro (no singular)", news: "Avisos (no plural)", schedule: "Escala", pastor: "Pastor" };

function Terms() {
  const { church, churchId, reload } = useAuth();
  const toast = useToast();
  const [busy, run] = useAction();
  const [f, setF] = useState({ ...TERM_DEFAULTS, ...church.terminology });
  const save = () => {
    const body = trimAll(f);
    if (Object.values(body).some((v) => !v)) return toast("Preencha todos os termos.", "error");
    return run(async () => { await api(`/churches/${churchId}/terminology`, { method: "PATCH", body }); await reload(); }, "Termos salvos.");
  };
  return (
    <form className="stack" style={{ maxWidth: 820 }} onSubmit={(e) => { e.preventDefault(); save(); }}>
      <p className="muted">Use os nomes que a sua igreja já usa. A troca vale para este site e para o app.</p>
      <section className="card pad form-grid">{Object.entries(TERM_LABELS).map(([k, l]) => <Field key={k} className="s6" label={l}><Input required maxLength={64} value={f[k]} onValue={(v) => setF({ ...f, [k]: v })} /></Field>)}</section>
      <div className="row"><Button type="submit" loading={busy}>Salvar termos</Button><Button variant="outline" onClick={() => setF(TERM_DEFAULTS)}>Voltar ao padrão</Button></div>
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
        <h2>Sobre a igreja</h2><p className="pre">{church.about || <span className="muted">Sem descrição. Preencha na aba Perfil.</span>}</p>
        <dl className="info">
          {row("Horários de culto", church.serviceTimes)}
          {row("Endereço", [ad.street, ad.number, ad.district, ad.city, ad.stateUF, ad.zip].filter(Boolean).join(", "))}
          {row("Telefone", church.phone)}{row("E-mail", church.email)}{row("Site", church.site)}{row("Instagram", church.social?.instagram)}{row("YouTube", church.social?.youtube)}
          {row("Membros ativos", members.data && String(members.data.length))}
          {row("Entrada", !church.acceptingMembers ? "Não está aceitando membros" : church.requiresApproval ? "Com aprovação" : "Livre")}
        </dl>
      </section>
    </div>
  );
}

export default function Church() {
  const [tab, setTab] = useState("perfil");
  return (
    <>
      <PageHeader title="Dados da igreja" subtitle="Informações que as pessoas veem no app." />
      <Tabs label="Dados da igreja" value={tab} onValue={setTab} items={[{ id: "perfil", label: "Perfil" }, { id: "contribuicao", label: "Contribuição" }, { id: "termos", label: "Termos" }, { id: "previa", label: "Como aparece no app" }]} />
      {tab === "perfil" ? <Profile /> : tab === "contribuicao" ? <Giving /> : tab === "previa" ? <Preview /> : <Terms />}
    </>
  );
}
