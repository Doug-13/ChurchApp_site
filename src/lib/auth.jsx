import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import {
  createUserWithEmailAndPassword, GoogleAuthProvider, onAuthStateChanged, sendPasswordResetEmail, signInWithEmailAndPassword, signInWithPopup, signOut, updateProfile,
} from "firebase/auth";
import { auth } from "./firebase";
import { api } from "./api";
import { buildTerms } from "./terms";
import { LEGAL_READY } from "./legal";
import { tr } from "./i18n";

const Ctx = createContext(null);
export const useAuth = () => useContext(Ctx);

const isManager = (role) => role === "OWNER" || role === "ADMIN";

const FIREBASE_ERRORS = {
  "auth/invalid-credential": tr("E-mail ou senha incorretos."),
  "auth/wrong-password": tr("E-mail ou senha incorretos."),
  "auth/user-not-found": tr("E-mail ou senha incorretos."),
  "auth/invalid-email": tr("Digite um e-mail válido."),
  "auth/email-already-in-use": tr("Este e-mail já tem conta. Entre com a sua senha."),
  "auth/weak-password": tr("Use uma senha com pelo menos 6 caracteres."),
  "auth/user-disabled": tr("Esta conta foi desativada."),
  "auth/too-many-requests": tr("Muitas tentativas. Aguarde alguns minutos e tente de novo."),
  "auth/network-request-failed": tr("Sem conexão. Verifique sua internet."),
  "auth/popup-blocked": tr("O navegador bloqueou a janela do Google. Libere pop-ups para este site."),
  "auth/operation-not-allowed": tr("O login com Google ainda não está ativado. Entre com e-mail e senha."),
  "auth/unauthorized-domain": tr("Este endereço ainda não foi autorizado no Firebase."),
  "auth/account-exists-with-different-credential": tr("Este e-mail já usa outro tipo de login."),
};
export const authErrorMessage = (e) => FIREBASE_ERRORS[e?.code] || tr("Não foi possível entrar. Tente novamente.");
export const isPopupCancel = (e) => ["auth/popup-closed-by-user", "auth/cancelled-popup-request"].includes(e?.code);

export function AuthProvider({ children }) {
  // status: loading | signed-out | error | consent | denied | ready
  const [state, setState] = useState({ status: "loading" });
  const registering = useRef(false);

  const load = useCallback(async () => {
    setState((s) => (s.status === "ready" ? s : { status: "loading" }));
    try {
      const me = await api("/users/me");
      // Só quando o servidor pede: falta aceitar a versão atual dos termos.
      if (me.consent && !me.consent.acceptedAt) {
        setState({ status: "consent", me });
        return;
      }
      const churches = (await api("/churches/mine")).filter((c) => c.myStatus === "ACTIVE" && isManager(c.myRole));
      if (!me.activeChurchId || !isManager(me.membership?.role)) {
        setState({ status: "denied", me, churches });
        return;
      }
      const church = await api(`/churches/${me.activeChurchId}`);
      setState({ status: "ready", me, churches, church });
    } catch (error) {
      if (error.status === 401) await signOut(auth);
      else setState({ status: "error", error });
    }
  }, []);

  useEffect(
    () => onAuthStateChanged(auth, (user) => { if (registering.current) return; if (user) load(); else setState({ status: "signed-out" }); }),
    [load],
  );

  // O back-end troca a igreja ativa quando um membro ativo "entra" nela de novo.
  const switchChurch = useCallback(async (id) => {
    await api(`/churches/${id}/join`, { method: "POST" });
    setState({ status: "loading" });
    await load();
  }, [load]);

  const consentVersion = state.me?.consent?.version;
  const acceptTerms = useCallback(async () => {
    await api("/users/me/consent", { method: "POST", body: { version: consentVersion } });
    await load();
  }, [load, consentVersion]);

  const register = useCallback(async (name, email, password) => {
    // Segura a abertura do painel até o nome estar salvo na conta nova.
    registering.current = true;
    try {
      const { user } = await createUserWithEmailAndPassword(auth, email.trim().toLowerCase(), password);
      await updateProfile(user, { displayName: name.trim() }).catch(() => {});
      await api("/users/me", { method: "PATCH", body: { name: name.trim() } }).catch(() => {});
      // O formulário só envia com o aceite marcado. Se não gravar, a tela de aceite pede de novo.
      if (LEGAL_READY) {
        const { consent } = await api("/users/me").catch(() => ({}));
        if (consent && !consent.acceptedAt) await api("/users/me/consent", { method: "POST", body: { version: consent.version } }).catch(() => {});
      }
    } finally {
      registering.current = false;
    }
    await load();
  }, [load]);

  const value = useMemo(
    () => ({
      ...state,
      churchId: state.church?.id,
      role: state.me?.membership?.role,
      terms: buildTerms(state.church?.terminology),
      reload: load,
      switchChurch,
      acceptTerms,
      register,
      signIn: (email, password) => signInWithEmailAndPassword(auth, email.trim().toLowerCase(), password),
      signInGoogle: () => signInWithPopup(auth, new GoogleAuthProvider()),
      resetPassword: (email) => sendPasswordResetEmail(auth, email.trim().toLowerCase()),
      signOut: () => signOut(auth),
    }),
    [state, load, switchChurch, acceptTerms, register],
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
