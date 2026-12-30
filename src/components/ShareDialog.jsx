import { mdiContentCopy, mdiWhatsapp } from "@mdi/js";
import { Button, Dialog, Icon, useToast } from "./ui";

export default function ShareDialog({ title, text, onClose }) {
  const toast = useToast();
  const copy = () => navigator.clipboard.writeText(text).then(() => toast("Texto copiado."), () => toast("Selecione o texto e copie manualmente.", "error"));
  return (
    <Dialog title={title} onClose={onClose}
      footer={<><Button variant="outline" icon={mdiContentCopy} onClick={copy}>Copiar</Button><a className="btn primary" href={`https://wa.me/?text=${encodeURIComponent(text)}`} target="_blank" rel="noreferrer"><Icon path={mdiWhatsapp} size={18} />Enviar no WhatsApp</a></>}>
      <textarea className="input" aria-label="Texto para compartilhar" readOnly rows={10} value={text} onFocus={(e) => e.target.select()} />
    </Dialog>
  );
}
