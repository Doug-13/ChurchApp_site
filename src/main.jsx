import { loadLanguage } from "./lib/i18n";
import { applyTheme } from "./lib/theme";
import "./styles.css";

applyTheme();
// As telas só carregam depois do dicionário do idioma escolhido.
loadLanguage().then(() => import("./Root"));
