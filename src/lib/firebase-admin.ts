
import admin from 'firebase-admin';
import { firebaseConfig } from './firebase-config';

// A simple singleton to ensure we only initialize the admin app once.
// This is necessary because in a serverless environment (like Next.js on Vercel) or
// during hot-reloading in development, the server code can be re-evaluated multiple times.
const initializeAdminApp = () => {
  if (admin.apps.length > 0) {
    return admin.app();
  }

  return admin.initializeApp({
    credential: admin.credential.applicationDefault(),
    storageBucket: firebaseConfig.storageBucket,
  });
};

const adminApp = initializeAdminApp();
const adminAuth = admin.auth(adminApp);
const adminStorage = admin.storage(adminApp);

export { admin, adminAuth, adminStorage };
