import { useState } from "react";
import { mdiGoogle } from "@mdi/js";
import { authErrorMessage, isPopupCancel, useAuth } from "../lib/auth";
import ConsentChecks from "../components/ConsentChecks";
import LanguageSelect from "../components/LanguageSelect";
import { Banner, Button, Field, Input } from "../components/ui";
import { LEGAL_READY } from "../lib/legal";
import { tr } from "../lib/i18n";

const TEXT = {
  login: [tr("Entrar"), tr("Use a mesma conta do app."), tr("Entrar")],
  register: [tr("Criar conta"), tr("A mesma conta serve para o site e para o app."), tr("Criar conta")],
  reset: [tr("Recuperar senha"), tr("Enviaremos um link para o seu e-mail."), tr("Enviar link")],
};

export default function Login() {
  const { signIn, signInGoogle, resetPassword, register } = useAuth();
  const [mode, setMode] = useState("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState(null);

  const attempt = async (fn) => {
    setBusy(true);
    setMsg(null);
    try {
      await fn();
    } catch (e) {
      if (!isPopupCancel(e)) setMsg({ kind: "error", text: authErrorMessage(e) });
    } finally {
      setBusy(false);
    }
  };

  const reset = async () => {
    try {
      await resetPassword(email);
    } catch (e) {
      // Não revela se o e-mail tem cadastro.
      if (e.code !== "auth/user-not-found") throw e;
    }
    setMsg({ kind: "", text: tr("Se este e-mail tiver cadastro, você vai receber um link para criar uma nova senha.") });
  };

  const submit = (e) => {
    e.preventDefault();
    attempt(() => (mode === "login" ? signIn(email, password) : mode === "register" ? register(name, email, password) : reset()));
  };
  const change = (m) => { setMode(m); setMsg(null); };

  return (
    <div className="auth">
      <section className="hero">
        <div className="brand"><img src="/logo.png" alt="" /><strong>ChurchApp</strong></div>
        <div>
          <h1>{tr("Cuide da sua igreja pelo computador")}</h1>
          <p>{tr("Membros, células, ministérios, eventos e avisos em um só lugar. O que você muda aqui aparece no app.")}</p>
        </div>
        <span className="greet">{tr("Painel do administrador")}</span>
      </section>
      <main className="auth-form">
        <div>
          <form className="stack" onSubmit={submit}>
            <div>
              <h1>{TEXT[mode][0]}</h1>
              <p className="muted">{TEXT[mode][1]}</p>
            </div>
            {msg && <Banner kind={msg.kind}>{msg.text}</Banner>}
            {mode === "register" && <Field label={tr("Seu nome")}><Input required maxLength={120} autoComplete="name" value={name} onValue={setName} /></Field>}
            <Field label={tr("E-mail")}><Input type="email" required autoComplete="username" value={email} onValue={setEmail} /></Field>
            {mode !== "reset" && <Field label={tr("Senha")} hint={mode === "register" ? tr("Pelo menos 6 caracteres.") : null}><Input type="password" required minLength={mode === "register" ? 6 : undefined} autoComplete={mode === "register" ? "new-password" : "current-password"} value={password} onValue={setPassword} /></Field>}
            {mode === "register" && LEGAL_READY && <ConsentChecks />}
            <Button type="submit" loading={busy}>{TEXT[mode][2]}</Button>
            {mode === "login" ? (
              <>
                <Button variant="link" size="sm" onClick={() => change("reset")}>{tr("Esqueci minha senha")}</Button>
                <div className="or">{tr("ou")}</div>
                <Button variant="outline" icon={mdiGoogle} disabled={busy} onClick={() => attempt(signInGoogle)}>{tr("Entrar com Google")}</Button>
                <Button variant="link" size="sm" onClick={() => change("register")}>{tr("Ainda não tenho conta")}</Button>
              </>
            ) : <Button variant="link" size="sm" onClick={() => change("login")}>{tr("Voltar para o login")}</Button>}
            <LanguageSelect aria-label={tr("Idioma")} />
          </form>
        </div>
      </main>
    </div>
  );
}
