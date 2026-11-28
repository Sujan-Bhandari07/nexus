import { cert, initializeApp } from 'firebase-admin';
import path from 'path';

const keyPath = path.join(
  __dirname,
  '..',
  '..',
  '..',
  'serviceAccountKey.json',
);

export const app = initializeApp({
  credential: cert(keyPath),
});