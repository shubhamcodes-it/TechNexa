import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import { onSnapshot, doc } from 'firebase/firestore';
import { auth, db, firebaseReady } from './firebase';

const AuthContext = createContext(null);
const ToastContext = createContext(() => {});
export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [ready, setReady] = useState(!firebaseReady);
  useEffect(() => {
    if (!firebaseReady) return;
    let stopProfile = null;
    const stopAuth = onAuthStateChanged(auth, async current => {
      if (stopProfile) stopProfile();
      stopProfile = null;
      if (!current) { setUser(null); setReady(true); return; }
      setReady(false);
      try {
        const token = await current.getIdTokenResult();
        stopProfile = onSnapshot(doc(db, 'users', current.uid), snap => {
          const profile = snap.exists() ? snap.data() : {};
          setUser({ uid: current.uid, email: current.email, ...profile, name: profile.name || current.displayName || 'Your account', photoURL: current.photoURL, role: token.claims.admin ? 'ADMIN' : (profile.role || 'CANDIDATE') });
        }, () => setUser({ uid: current.uid, email: current.email, name: current.displayName || 'Your account', role: 'CANDIDATE' }));
      } catch {
        setUser({ uid: current.uid, email: current.email, name: current.displayName || 'Your account', role: 'CANDIDATE' });
      } finally { setReady(true); }
    });
    return () => { stopAuth(); if (stopProfile) stopProfile(); };
  }, []);
  const value = useMemo(() => ({ user, ready, firebaseReady }), [user, ready]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
export const useAuth = () => useContext(AuthContext);

export function ToastProvider({ children }) {
  const [items, setItems] = useState([]);
  const toast = (message, kind = 'success') => {
    const id = crypto.randomUUID();
    setItems(current => [...current, { id, message, kind }]);
    setTimeout(() => setItems(current => current.filter(item => item.id !== id)), 3600);
  };
  return <ToastContext.Provider value={toast}>{children}<div className="toast-stack" aria-live="polite">{items.map(item => <div className={`toast toast-${item.kind}`} key={item.id}>{item.kind === 'error' ? '!' : '✓'}<span>{item.message}</span></div>)}</div></ToastContext.Provider>;
}
export const useToast = () => useContext(ToastContext);

export function useLoad(loader, key = '') {
  const [state, setState] = useState({ data: null, loading: true, error: null });
  const [version, setVersion] = useState(0);
  useEffect(() => {
    let live = true;
    setState(current => ({ ...current, loading: true, error: null }));
    Promise.resolve().then(loader).then(data => { if (live) setState({ data, loading: false, error: null }); }).catch(error => { if (live) setState({ data: null, loading: false, error }); });
    return () => { live = false; };
  }, [key, version]);
  return { ...state, refresh: () => setVersion(v => v + 1) };
}
