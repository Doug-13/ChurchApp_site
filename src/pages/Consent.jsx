import { useState } from "react";
import { useAuth } from "../lib/auth";
import ConsentChecks from "../components/ConsentChecks";
import DeleteAccount from "../components/DeleteAccount";
import { Banner, Button } from "../components/ui";
import { tr } from "../lib/i18n";

// Conta criada pelo Google, conta antiga ou textos atualizados: o servidor diz
// que falta o aceite (GET /users/me, campo consent).
export default function Consent() {
  const { acceptTerms, signOut } = useAuth();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [deleting, setDeleting] = useState(false);
  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      await acceptTerms();
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  };
  return (
    <div className="auth-form" style={{ minHeight: "100vh" }}>
      <div>
        <form className="stack" onSubmit={submit}>
          <img src="/logo.png" alt="" width={56} height={56} style={{ borderRadius: 16 }} />
          <div>
            <h1>{tr("Antes de continuar")}</h1>
            <p className="muted">{tr("Precisamos do seu aceite para você usar o ChurchApp. Leia os textos e marque as duas opções.")}</p>
          </div>
          {error && <Banner kind="error">{error}</Banner>}
          <ConsentChecks />
          <Button type="submit" loading={busy}>{tr("Aceitar e continuar")}</Button>
          <Button variant="outline" onClick={signOut}>{tr("Sair")}</Button>
          <Button variant="danger-text" size="sm" onClick={() => setDeleting(true)}>{tr("Excluir minha conta")}</Button>
        </form>
        {deleting && <DeleteAccount onClose={() => setDeleting(false)} />}
      </div>
    </div>
  );
}
