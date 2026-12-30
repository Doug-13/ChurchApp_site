import { initializeApp } from "firebase/app";
import { connectAuthEmulator, getAuth } from "firebase/auth";
import { AUTH_EMULATOR, firebaseConfig } from "./config";

export const auth = getAuth(initializeApp(firebaseConfig));
auth.languageCode = "pt-BR";
if (AUTH_EMULATOR) connectAuthEmulator(auth, AUTH_EMULATOR, { disableWarnings: true });
