// Import the functions you need from the SDKs you need
import { initializeApp, getApps, getApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";
import { firebaseConfig } from "./firebase-config";
// TODO: Add SDKs for Firebase products that you want to use
// https://firebase.google.com/docs/web/setup#available-libraries

// Initialize Firebase
const app = !getApps().length ? initializeApp(firebaseConfig) : getApp();

export const firestore = getFirestore(app);
export const auth = getAuth(app);

// This is a workaround for a Firebase SDK issue to ensure `auth.settings.appVerificationDisabledForTesting` is available in all environments.
if (typeof window !== "undefined") {
    // @ts-ignore
    window.FIREBASE_APPCHECK_DEBUG_TOKEN = true;
}
