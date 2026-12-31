import { PRIVACY_URL, TERMS_URL } from "../lib/legal";
import { tr } from "../lib/i18n";

// Duas opções separadas e nunca pré-marcadas: a LGPD (art. 11) pede consentimento
// específico e destacado, e a ligação com uma igreja revela a religião.
// São campos obrigatórios do formulário: o navegador não envia sem os dois.
export default function ConsentChecks() {
  return (
    <div className="consent">
      <label><input type="checkbox" required /><span>{tr("Li e aceito os Termos de Uso e a Política de Privacidade.")}</span></label>
      <div className="consent-links">
        {TERMS_URL && <a href={TERMS_URL} target="_blank" rel="noreferrer">{tr("Termos de uso")}</a>}
        {PRIVACY_URL && <a href={PRIVACY_URL} target="_blank" rel="noreferrer">{tr("Política de privacidade")}</a>}
      </div>
      <label><input type="checkbox" required /><span>{tr("Autorizo o ChurchApp a registrar minha participação na igreja que eu escolher. Esse dado pode revelar minha religião.")}</span></label>
    </div>
  );
}
