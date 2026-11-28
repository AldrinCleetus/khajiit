import { initializeApp, getApps } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { getStorage } from 'firebase-admin/storage';

const app =
  getApps().length > 0
    ? getApps()[0]
    : initializeApp({
        projectId: process.env.FIREBASE_PROJECT_ID || 'khajiit-market-7832',
      });

export const auth = getAuth(app);
export const storage = getStorage(app);
