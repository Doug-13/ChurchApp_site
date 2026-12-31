// Endereços públicos dos textos. Enquanto estiverem vazios, o cadastro não pede
// o aceite, porque não haveria o que ler. Preencha junto com o src/config/legal.js do app.
export const TERMS_URL = import.meta.env.VITE_TERMS_URL || "";
export const PRIVACY_URL = import.meta.env.VITE_PRIVACY_URL || "";
export const LEGAL_READY = !!(TERMS_URL && PRIVACY_URL);
