import { useEffect, useState } from "react";

const KEY = "churchapp-theme";
const system = matchMedia("(prefers-color-scheme: dark)");
// light | dark | system, como em Configurações no app.
const saved = () => localStorage.getItem(KEY) || "system";
const isDark = () => (saved() === "system" ? system.matches : saved() === "dark");

export function applyTheme() {
  document.documentElement.dataset.theme = isDark() ? "dark" : "light";
  window.dispatchEvent(new Event(KEY));
}
system.addEventListener("change", applyTheme);

export function useTheme() {
  const read = () => ({ theme: saved(), dark: isDark() });
  const [state, setState] = useState(read);
  useEffect(() => {
    const sync = () => setState(read());
    window.addEventListener(KEY, sync);
    return () => window.removeEventListener(KEY, sync);
  }, []);
  return { ...state, setTheme: (t) => { localStorage.setItem(KEY, t); applyTheme(); } };
}
