import { cert, getApps, initializeApp } from 'firebase-admin/app';
import { getMessaging } from 'firebase-admin/messaging';

const getRequiredEnv = (name) => {
  const value = process.env[name];
  if (!value || !String(value).trim()) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return String(value);
};

const getFirebasePrivateKey = () => getRequiredEnv('FIREBASE_PRIVATE_KEY').replace(/\\n/g, '\n');

export const getFirebaseMessaging = () => {
  const app =
    getApps()[0] ||
    initializeApp({
      credential: cert({
        projectId: getRequiredEnv('FIREBASE_PROJECT_ID'),
        clientEmail: getRequiredEnv('FIREBASE_CLIENT_EMAIL'),
        privateKey: getFirebasePrivateKey()
      })
    });

  return getMessaging(app);
};
