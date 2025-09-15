
import { config } from 'dotenv';
config();

import '@/ai/genkit';
import admin from 'firebase-admin';
import { firebaseConfig } from '@/lib/firebase-config';

// Initialize Firebase Admin SDK if it hasn't been already.
if (!admin.apps.length) {
  admin.initializeApp({
    credential: admin.credential.applicationDefault(),
    storageBucket: firebaseConfig.storageBucket,
  });
}


import '@/ai/flows/generate-remedies.ts';
import '@/ai/flows/diagnose-text-query.ts';
import '@/ai/flows/translate-text.ts';
import '@/ai/flows/get-weather-info.ts';
import '@/ai/flows/diagnose-image-query.ts';
import '@/ai/flows/summarize-history.ts';
