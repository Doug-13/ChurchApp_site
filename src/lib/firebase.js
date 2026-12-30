import { initializeApp } from "firebase/app";
import { connectAuthEmulator, getAuth } from "firebase/auth";
import { AUTH_EMULATOR, firebaseConfig } from "./config";
import { localeTag } from "./i18n";

export const auth = getAuth(initializeApp(firebaseConfig));
auth.languageCode = localeTag;
if (AUTH_EMULATOR) connectAuthEmulator(auth, AUTH_EMULATOR, { disableWarnings: true });
