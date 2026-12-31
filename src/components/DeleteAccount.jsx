import { useState } from "react";
import { useAuth } from "../lib/auth";
import { api } from "../lib/api";
import { Button, Dialog, Field, Input, useAction } from "./ui";
import { tr } from "../lib/i18n";

const WORD = tr("EXCLUIR");

export default function DeleteAccount({ onClose }) {
  const { signOut } = useAuth();
  const [busy, run] = useAction();
  const [text, setText] = useState("");
  return (
    <Dialog title={tr("Excluir minha conta?")} size="narrow" color="var(--danger)" onClose={onClose} onSubmit={() => run(async () => { await api("/users/me", { method: "DELETE" }); await signOut(); }, tr("Conta excluída."))}
      footer={<><Button variant="outline" onClick={onClose}>{tr("Cancelar")}</Button><Button type="submit" variant="danger" loading={busy} disabled={text.trim().toUpperCase() !== WORD}>{tr("Excluir para sempre")}</Button></>}>
      <div className="stack"><p>{tr("Seus dados pessoais, suas fotos e o seu login são apagados do site e do app. Não dá para desfazer.")}</p><Field label={tr("Digite {0} para confirmar", WORD)}><Input autoComplete="off" value={text} onValue={setText} /></Field></div>
    </Dialog>
  );
}
