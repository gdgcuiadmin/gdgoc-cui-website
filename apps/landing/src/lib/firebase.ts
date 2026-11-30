import { getApp, getApps, initializeApp } from "firebase/app";
import { getFirestore } from "firebase/firestore/lite";

const config = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
};

export function getDb() {
  if (!config.projectId || !config.apiKey) {
    throw new Error(
      "Firebase settings are missing. Copy apps/landing/.env.example to apps/landing/.env and fill in the NEXT_PUBLIC_FIREBASE_* values.",
    );
  }
  return getFirestore(getApps().length ? getApp() : initializeApp(config));
}
