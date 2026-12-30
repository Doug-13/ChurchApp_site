// Os valores padrão são os mesmos do app (google-services.json e src/config/api.js).
// A chave web do Firebase é pública por natureza: quem protege os dados é o back-end.
const env = import.meta.env;

export const API_URL = (env.VITE_API_URL || "https://churchapp-back.onrender.com").replace(/\/+$/, "");

export const firebaseConfig = {
  apiKey: env.VITE_FIREBASE_API_KEY || "AIzaSyBq8fMuKWC5XnMsWFPalCjKYTQm1dhyqK0",
  authDomain: env.VITE_FIREBASE_AUTH_DOMAIN || "churchapp-4b45e.firebaseapp.com",
  projectId: env.VITE_FIREBASE_PROJECT_ID || "churchapp-4b45e",
  ...(env.VITE_FIREBASE_APP_ID ? { appId: env.VITE_FIREBASE_APP_ID } : {}),
};

// Suporte oficial do ChurchApp (tela Ajuda).
export const SUPPORT_PHONE = "(51) 99288-3720";
export const SUPPORT_EMAIL = "churchapp@gmail.com";

export const AUTH_EMULATOR = env.VITE_FIREBASE_AUTH_EMULATOR || "";
