import { LANGUAGES, languageMode, setLanguage } from "../lib/i18n";
import { Select } from "./ui";
import { tr } from "../lib/i18n";

// Cada idioma aparece no próprio nome, como no app.
export default function LanguageSelect(props) {
  return (
    <Select value={languageMode} onValue={setLanguage} {...props}>
      <option value="system">{tr("Idioma do navegador")}</option>
      {LANGUAGES.map(([key, name]) => <option key={key} value={key} lang={key}>{name}</option>)}
    </Select>
  );
}
