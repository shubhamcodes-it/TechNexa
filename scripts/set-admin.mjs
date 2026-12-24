import 'dotenv/config';
import { applicationDefault, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { getFirestore } from 'firebase-admin/firestore';

const uid = process.argv[2];
if (!uid || !process.env.FIREBASE_PROJECT_ID) throw new Error('Usage: npm run set-admin -- <firebase-auth-uid> (with FIREBASE_PROJECT_ID set).');
initializeApp({ credential: applicationDefault(), projectId: process.env.FIREBASE_PROJECT_ID });
const auth = getAuth();
const user = await auth.getUser(uid);
await auth.setCustomUserClaims(uid, { ...user.customClaims, admin: true });
await getFirestore().collection('users').doc(uid).set({ name: user.displayName || user.email || 'TechNexa admin', email: user.email || '', role: 'ADMIN', suspendedAt: null, createdAt: new Date(), updatedAt: new Date() }, { merge: true });
console.log(`Granted TechNexa admin access to ${user.email || uid}. Sign out and back in to refresh the custom claim.`);
