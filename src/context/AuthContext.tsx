import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  User,
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  reload,
  sendEmailVerification,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
} from 'firebase/auth';
import { doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore';
import {
  VILLA_PARADISE_BOOTSTRAP_ADMIN_EMAIL,
  VILLA_PARADISE_COLLECTIONS,
  VILLA_PARADISE_ID,
  auth,
  db,
  googleProvider,
} from '../firebase';
import { VillaParadiseUser } from '../types/villaParadise';
import { OperationType, handleFirestoreError } from '../utils/firestoreErrors';

interface AuthContextValue {
  authReady: boolean;
  user: User | null;
  profile: VillaParadiseUser | null;
  isAdmin: boolean;
  loading: boolean;
  signInWithGoogle: () => Promise<void>;
  signInWithEmail: (email: string, password: string) => Promise<void>;
  signUpWithEmail: (
    displayName: string,
    email: string,
    password: string,
    phone: string,
  ) => Promise<{ needsVerification: boolean }>;
  resendVerification: () => Promise<void>;
  refreshAuthUser: () => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<VillaParadiseUser | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [loading, setLoading] = useState(true);

  const syncUserRecord = useCallback(async (firebaseUser: User, fallbackPhone = '') => {
    const isBootstrapAdmin =
      firebaseUser.email?.toLowerCase() === VILLA_PARADISE_BOOTSTRAP_ADMIN_EMAIL &&
      firebaseUser.emailVerified;

    // Check trusted admin registry in villa-paradise-admins
    let hasAdminDoc = false;
    if (firebaseUser.emailVerified) {
      const adminPath = `${VILLA_PARADISE_COLLECTIONS.admins}/${firebaseUser.uid}`;
      try {
        const adminSnap = await getDoc(doc(db, VILLA_PARADISE_COLLECTIONS.admins, firebaseUser.uid));
        hasAdminDoc = adminSnap.exists();
      } catch (err) {
        handleFirestoreError(err, OperationType.GET, adminPath);
      }
    }

    const adminGranted = isBootstrapAdmin || hasAdminDoc;
    setIsAdmin(adminGranted);

    // Sync user profile in villa-paradise-users (requires verified email per Firestore rules)
    if (!firebaseUser.emailVerified || !firebaseUser.email) {
      setProfile(null);
      return;
    }

    const userPath = `${VILLA_PARADISE_COLLECTIONS.users}/${firebaseUser.uid}`;
    try {
      const userRef = doc(db, VILLA_PARADISE_COLLECTIONS.users, firebaseUser.uid);
      const userSnap = await getDoc(userRef);

      if (userSnap.exists()) {
        const data = userSnap.data() as Omit<VillaParadiseUser, 'id'>;
        setProfile({ id: userSnap.id, ...data });
        if (data.role === 'admin') {
          setIsAdmin(true);
        }
      } else {
        const safeName = (
          firebaseUser.displayName?.trim() ||
          firebaseUser.email.split('@')[0] ||
          'Villa Paradise Guest'
        ).slice(0, 100);
        const safeEmail = firebaseUser.email.trim().slice(0, 160);
        const safePhone = fallbackPhone.trim().slice(0, 40);

        const newUserDoc = {
          venueId: VILLA_PARADISE_ID,
          userId: firebaseUser.uid,
          displayName: safeName,
          email: safeEmail,
          phone: safePhone,
          role: 'guest' as const,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        };

        await setDoc(userRef, newUserDoc);
        setProfile({
          id: firebaseUser.uid,
          venueId: 'villa-paradise',
          userId: firebaseUser.uid,
          displayName: safeName,
          email: safeEmail,
          phone: safePhone,
          role: adminGranted ? 'admin' : 'guest',
        });
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, userPath);
    }
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      setUser(firebaseUser);
      setAuthReady(true);
      if (firebaseUser) {
        setLoading(true);
        try {
          await syncUserRecord(firebaseUser);
        } catch (err) {
          console.error('Failed to sync Villa Paradise user profile:', err);
        } finally {
          setLoading(false);
        }
      } else {
        setProfile(null);
        setIsAdmin(false);
        setLoading(false);
      }
    });

    return unsubscribe;
  }, [syncUserRecord]);

  const signInWithGoogle = useCallback(async () => {
    const result = await signInWithPopup(auth, googleProvider);
    await syncUserRecord(result.user);
  }, [syncUserRecord]);

  const signInWithEmail = useCallback(
    async (email: string, password: string) => {
      const result = await signInWithEmailAndPassword(auth, email.trim(), password);
      await syncUserRecord(result.user);
    },
    [syncUserRecord],
  );

  const signUpWithEmail = useCallback(
    async (displayName: string, email: string, password: string, phone: string) => {
      const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
      await updateProfile(cred.user, { displayName: displayName.trim().slice(0, 100) });
      if (!cred.user.emailVerified) {
        await sendEmailVerification(cred.user);
      }
      await syncUserRecord(cred.user, phone);
      return { needsVerification: !cred.user.emailVerified };
    },
    [syncUserRecord],
  );

  const resendVerification = useCallback(async () => {
    if (auth.currentUser && !auth.currentUser.emailVerified) {
      await sendEmailVerification(auth.currentUser);
    }
  }, []);

  const refreshAuthUser = useCallback(async () => {
    if (auth.currentUser) {
      await reload(auth.currentUser);
      setUser({ ...auth.currentUser });
      await syncUserRecord(auth.currentUser);
    }
  }, [syncUserRecord]);

  const logout = useCallback(async () => {
    await signOut(auth);
    setProfile(null);
    setIsAdmin(false);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        authReady,
        user,
        profile,
        isAdmin,
        loading,
        signInWithGoogle,
        signInWithEmail,
        signUpWithEmail,
        resendVerification,
        refreshAuthUser,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
