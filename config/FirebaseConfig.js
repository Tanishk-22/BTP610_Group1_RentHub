import { initializeApp } from 'firebase/app';
import { getFirestore } from 'firebase/firestore';
import { getAuth } from 'firebase/auth';

const firebaseConfig = {
  apiKey: "AIzaSyB71eNzNZ5SeXSkLO-aWeFLHBabv1jK2U4",
  authDomain: "group1-renthub-83139.firebaseapp.com",
  projectId: "group1-renthub-83139",
  storageBucket: "group1-renthub-83139.firebasestorage.app",
  messagingSenderId: "88936634438",
  appId: "1:88936634438:web:d95197edfa687b395d5247",
  measurementId: "G-L5E9FTW180"
};

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);
export const auth = getAuth(app);