import { initializeApp } from 'firebase/app';
import { initializeAuth, browserSessionPersistence, browserPopupRedirectResolver, GoogleAuthProvider, signInWithPopup } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';

const config = window.staffFirebase;
export const firebaseConfigured = Boolean(config);
const app = config && initializeApp(config);
export const auth = app && initializeAuth(app, { persistence: browserSessionPersistence });
export const db = app && getFirestore(app);
export function googleLogin() {
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({prompt: 'select_account'});
  return signInWithPopup(auth, provider, browserPopupRedirectResolver);
}
