import { useState } from "react";
import { Link } from "react-router-dom";
import { mdiCellphoneCog, mdiEmailFastOutline, mdiTrashCanOutline, mdiWeatherNight, mdiWhiteBalanceSunny } from "@mdi/js";
import { useAuth } from "../lib/auth";
import { api } from "../lib/api";
import { useLoad } from "../lib/useLoad";
import { ministryIcon } from "../lib/meta";
import { useTheme } from "../lib/theme";
import { Async, Badge, Button, Chip, Dialog, Field, ImageInput, Input, PageHeader, RoleBadge, useAction } from "../components/ui";

const THEMES = [["light", "Claro", mdiWhiteBalanceSunny], ["dark", "Escuro", mdiWeatherNight], ["system", "Do sistema", mdiCellphoneCog]];
const WORD = "EXCLUIR";

function DeleteAccount({ onClose }) {
  const { signOut } = useAuth();
  const [busy, run] = useAction();
  const [text, setText] = useState("");
  return (
    <Dialog title="Excluir minha conta?" size="narrow" color="var(--danger)" onClose={onClose} onSubmit={() => run(async () => { await api("/users/me", { method: "DELETE" }); await signOut(); }, "Conta excluída.")}
      footer={<><Button variant="outline" onClick={onClose}>Cancelar</Button><Button type="submit" variant="danger" loading={busy} disabled={text.trim().toUpperCase() !== WORD}>Excluir para sempre</Button></>}>
      <div className="stack"><p>Seus dados pessoais, suas fotos e o seu login são apagados do site e do app. Não dá para desfazer.</p><Field label={`Digite ${WORD} para confirmar`}><Input autoComplete="off" value={text} onValue={setText} /></Field></div>
    </Dialog>
  );
}

export default function Profile() {
  const { me, role, terms, reload, resetPassword } = useAuth();
  const { theme, setTheme } = useTheme();
  const [busy, run] = useAction();
  const [uploading, setUploading] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const mine = useLoad(() => api("/users/me/dashboard"), [me.activeChurchId]);
  const [f, setF] = useState(() => ({ ...Object.fromEntries(["name", "phone", "city", "neighborhood", "street", "number"].map((k) => [k, me[k] || ""])), birthday: me.birthday ? me.birthday.slice(0, 10) : "", photoUrl: me.photoUrl || null }));
  const p = (k) => ({ value: f[k], onValue: (v) => setF((s) => ({ ...s, [k]: v })) });
  const save = () => run(async () => {
    const text = Object.fromEntries(Object.entries(f).map(([k, v]) => [k, typeof v === "string" ? v.trim() : v]));
    // Meio-dia em UTC, como o app grava, para o aniversário não mudar de dia.
    await api("/users/me", { method: "PATCH", body: { ...text, birthday: f.birthday ? `${f.birthday}T12:00:00.000Z` : null } });
    await reload();
  }, "Perfil atualizado.");
  const sendReset = () => run(async () => { await resetPassword(me.email).catch(() => { throw new Error("Não foi possível enviar o link. Tente de novo em alguns minutos."); }); }, `Link enviado para ${me.email}.`);

  return (
    <>
      <PageHeader title="Meu perfil" subtitle="Seus dados no site e no app." />
      <form className="split" onSubmit={(e) => { e.preventDefault(); save(); }}>
        <div className="stack lg">
          <section className="card pad form-grid">
            <Field label="Nome"><Input required maxLength={120} autoComplete="name" {...p("name")} /></Field>
            <Field className="s6" label="Telefone"><Input type="tel" maxLength={40} {...p("phone")} /></Field>
            <Field className="s6" label="Data de nascimento"><Input type="date" {...p("birthday")} /></Field>
            <Field className="s8" label="Rua"><Input maxLength={120} {...p("street")} /></Field><Field className="s4" label="Número"><Input maxLength={20} {...p("number")} /></Field>
            <Field className="s6" label="Bairro"><Input maxLength={80} {...p("neighborhood")} /></Field><Field className="s6" label="Cidade"><Input maxLength={80} {...p("city")} /></Field>
            <div><Button type="submit" loading={busy} disabled={uploading}>Salvar perfil</Button></div>
          </section>
          <section className="card pad stack">
            <h2>Onde você participa</h2>
            <Async state={mine}>{(d) => <div className="chips">
              {d.cell && <Link to={`/celulas/${d.cell.id}`}><Badge color="#2DBF8A">{d.cell.name}</Badge></Link>}
              {d.ministries.map((m) => <Badge key={m.id || m.ministryId} color={m.color} icon={ministryIcon(m)}>{[m.name, m.roleName].filter(Boolean).join(", ")}</Badge>)}
              {!d.cell && !d.ministries.length && <p className="muted">Você ainda não está em nenhum grupo ou equipe ({terms.cells}, {terms.ministries}).</p>}
            </div>}</Async>
          </section>
        </div>
        <aside className="stack lg">
          <section className="card pad stack"><ImageInput contain label="Foto" {...p("photoUrl")} onBusy={setUploading} /><div className="stack sm"><div><RoleBadge role={role} /></div><div className="muted truncate">{me.email}</div></div></section>
          <section className="card pad stack"><h2>Aparência</h2><div className="chips">{THEMES.map(([k, l, i]) => <Chip key={k} icon={i} active={theme === k} onClick={() => setTheme(k)}>{l}</Chip>)}</div></section>
          <section className="card pad stack">
            <h2>Conta</h2>
            <Button variant="outline" icon={mdiEmailFastOutline} disabled={busy} onClick={sendReset}>Trocar senha por e-mail</Button>
            <Button variant="danger-text" icon={mdiTrashCanOutline} onClick={() => setDeleting(true)}>Excluir minha conta</Button>
          </section>
        </aside>
      </form>
      {deleting && <DeleteAccount onClose={() => setDeleting(false)} />}
    </>
  );
}
