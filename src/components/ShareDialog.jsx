import { mdiContentCopy, mdiWhatsapp } from "@mdi/js";
import { Button, Dialog, Icon, useToast } from "./ui";
import { tr } from "../lib/i18n";

export default function ShareDialog({ title, text, onClose }) {
  const toast = useToast();
  const copy = () => navigator.clipboard.writeText(text).then(() => toast(tr("Texto copiado.")), () => toast(tr("Selecione o texto e copie manualmente."), "error"));
  return (
    <Dialog title={title} onClose={onClose}
      footer={<><Button variant="outline" icon={mdiContentCopy} onClick={copy}>{tr("Copiar")}</Button><a className="btn primary" href={`https://wa.me/?text=${encodeURIComponent(text)}`} target="_blank" rel="noreferrer"><Icon path={mdiWhatsapp} size={18} />{tr("Enviar no WhatsApp")}</a></>}>
      <textarea className="input" aria-label={tr("Texto para compartilhar")} readOnly rows={10} value={text} onFocus={(e) => e.target.select()} />
    </Dialog>
  );
}
