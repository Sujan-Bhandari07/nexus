import { cert, initializeApp } from "firebase-admin/app";
import { serviceAccountKey } from "@nexus/secret";
import * as admin from "firebase-admin";
import { getApps } from "firebase-admin/app";

export function getFirebaseApp() {
  if (getApps().length) return getApps()[0];
  return initializeApp({ credential: cert(serviceAccountKey as admin.ServiceAccount) });
}
