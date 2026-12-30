import { useState } from "react";
import { mdiGoogle } from "@mdi/js";
import { authErrorMessage, isPopupCancel, useAuth } from "../lib/auth";
import { Banner, Button, Field, Input } from "../components/ui";

const TEXT = {
  login: ["Entrar", "Use a mesma conta do app.", "Entrar"],
  register: ["Criar conta", "A mesma conta serve para o site e para o app.", "Criar conta"],
  reset: ["Recuperar senha", "Enviaremos um link para o seu e-mail.", "Enviar link"],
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
    setMsg({ kind: "", text: "Se este e-mail tiver cadastro, você vai receber um link para criar uma nova senha." });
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
          <h1>Cuide da sua igreja pelo computador</h1>
          <p>Membros, células, ministérios, eventos e avisos em um só lugar. O que você muda aqui aparece no app.</p>
        </div>
        <span className="greet">Painel do administrador</span>
      </section>
      <main className="auth-form">
        <div>
          <form className="stack" onSubmit={submit}>
            <div>
              <h1>{TEXT[mode][0]}</h1>
              <p className="muted">{TEXT[mode][1]}</p>
            </div>
            {msg && <Banner kind={msg.kind}>{msg.text}</Banner>}
            {mode === "register" && <Field label="Seu nome"><Input required maxLength={120} autoComplete="name" value={name} onValue={setName} /></Field>}
            <Field label="E-mail"><Input type="email" required autoComplete="username" value={email} onValue={setEmail} /></Field>
            {mode !== "reset" && <Field label="Senha" hint={mode === "register" ? "Pelo menos 6 caracteres." : null}><Input type="password" required minLength={mode === "register" ? 6 : undefined} autoComplete={mode === "register" ? "new-password" : "current-password"} value={password} onValue={setPassword} /></Field>}
            <Button type="submit" loading={busy}>{TEXT[mode][2]}</Button>
            {mode === "login" ? (
              <>
                <Button variant="link" size="sm" onClick={() => change("reset")}>Esqueci minha senha</Button>
                <div className="or">ou</div>
                <Button variant="outline" icon={mdiGoogle} disabled={busy} onClick={() => attempt(signInGoogle)}>Entrar com Google</Button>
                <Button variant="link" size="sm" onClick={() => change("register")}>Ainda não tenho conta</Button>
              </>
            ) : <Button variant="link" size="sm" onClick={() => change("login")}>Voltar para o login</Button>}
          </form>
        </div>
      </main>
    </div>
  );
}
