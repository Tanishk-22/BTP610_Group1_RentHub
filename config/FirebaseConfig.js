import { initializeApp } from 'firebase/app';
import { getFirestore } from 'firebase/firestore';
import { getAuth } from 'firebase/auth';

const firebaseConfig = {
  apiKey: "Add-Your-Db-Credentials-Here",
  authDomain: "Add-Your-Db-Credentials-Here",
  projectId: "Add-Your-Db-Credentials-Here",
  storageBucket: "Add-Your-Db-Credentials-Here",
  messagingSenderId: "Add-Your-Db-Credentials-Here",
  appId: "Add-Your-Db-Credentials-Here",
  measurementId: "Add-Your-Db-Credentials-Here"
};

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);
export const auth = getAuth(app);