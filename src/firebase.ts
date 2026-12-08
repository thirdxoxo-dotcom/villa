import { initializeApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider } from 'firebase/auth';
import { doc, getDocFromServer, getFirestore } from 'firebase/firestore';
import firebaseConfig from '../firebase-applet-config.json';

export const VILLA_PARADISE_ID = 'villa-paradise';
export const VILLA_PARADISE_COLLECTIONS = {
  spaces: 'villa-paradise-spaces',
  bookings: 'villa-paradise-bookings',
  inquiries: 'villa-paradise-inquiries',
  users: 'villa-paradise-users',
  admins: 'villa-paradise-admins',
} as const;

export const VILLA_PARADISE_BOOTSTRAP_ADMIN_EMAIL = 'thirdxoxo@gmail.com';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

export const FIREBASE_DB_ID = firebaseConfig.firestoreDatabaseId;
export const FIREBASE_PROJECT_ID = firebaseConfig.projectId;

async function testConnection(): Promise<void> {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration for database:', firebaseConfig.firestoreDatabaseId);
    }
  }
}

void testConnection();
