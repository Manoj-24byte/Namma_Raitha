
import 'dotenv/config'; // Ensure environment variables are loaded
import admin from 'firebase-admin';
import { firebaseConfig } from './firebase-config';

// A simple singleton to ensure we only initialize the admin app once.
// This is necessary because in a serverless environment (like Next.js on Vercel) or
// during hot-reloading in development, the server code can be re-evaluated multiple times.
const initializeAdminApp = () => {
  if (admin.apps.length > 0) {
    return admin.app();
  }

  // When running locally, especially with `next dev`, the service account key
  // needs to be explicitly provided. In a deployed App Hosting environment,
  // Application Default Credentials (ADC) would work automatically.
  try {
    const serviceAccountKey = process.env.FIREBASE_SERVICE_ACCOUNT_KEY;
    if (!serviceAccountKey) {
        throw new Error('FIREBASE_SERVICE_ACCOUNT_KEY environment variable is not set. The application will not be able to authenticate with Firebase services on the server.');
    }
    const serviceAccount = JSON.parse(serviceAccountKey);
    
    console.log("Initializing Firebase Admin SDK with Service Account...");
    return admin.initializeApp({
      credential: admin.credential.cert(serviceAccount),
      storageBucket: firebaseConfig.storageBucket,
    });
  } catch (e: any) {
    console.error(
      'Failed to initialize Firebase Admin SDK with Service Account Key:', e.message
    );
     // Fallback to ADC for deployed environments if key parsing fails
     console.log("Falling back to Application Default Credentials for Firebase Admin SDK...");
    return admin.initializeApp({
        credential: admin.credential.applicationDefault(),
        storageBucket: firebaseConfig.storageBucket,
    });
  }
};

const adminApp = initializeAdminApp();
const adminAuth = admin.auth(adminApp);
const adminStorage = admin.storage(adminApp);

export { admin, adminAuth, adminStorage };
