import { useState } from "react";
import { mdiGoogle } from "@mdi/js";
import { authErrorMessage, isPopupCancel, useAuth } from "../lib/auth";
import { Banner, Button, Field, Input } from "../components/ui";

export default function Login() {
  const { signIn, signInGoogle, resetPassword } = useAuth();
  const [mode, setMode] = useState("login");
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
    attempt(() => (mode === "login" ? signIn(email, password) : reset()));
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
              <h1>{mode === "login" ? "Entrar" : "Recuperar senha"}</h1>
              <p className="muted">{mode === "login" ? "Use a mesma conta do app." : "Enviaremos um link para o seu e-mail."}</p>
            </div>
            {msg && <Banner kind={msg.kind}>{msg.text}</Banner>}
            <Field label="E-mail"><Input type="email" required autoComplete="username" value={email} onValue={setEmail} /></Field>
            {mode === "login" && <Field label="Senha"><Input type="password" required autoComplete="current-password" value={password} onValue={setPassword} /></Field>}
            <Button type="submit" loading={busy}>{mode === "login" ? "Entrar" : "Enviar link"}</Button>
            {mode === "login" ? (
              <>
                <Button variant="link" size="sm" onClick={() => change("reset")}>Esqueci minha senha</Button>
                <div className="or">ou</div>
                <Button variant="outline" icon={mdiGoogle} disabled={busy} onClick={() => attempt(signInGoogle)}>Entrar com Google</Button>
              </>
            ) : <Button variant="link" size="sm" onClick={() => change("login")}>Voltar para o login</Button>}
          </form>
        </div>
      </main>
    </div>
  );
}
