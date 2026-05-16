import { initializeApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";
import { getAnalytics } from "firebase/analytics";
import { getAuth } from "firebase/auth";
import { getStorage } from "firebase/storage";
import { getDatabase } from "firebase/database";

const firebaseConfig = {
  apiKey: "AIzaSyD0rH9hg8m_e2p_FHySrP7bST-0RO1Jh3c",
  authDomain: "vehicle-sarathi.firebaseapp.com",
  databaseURL: "https://vehicle-sarathi-default-rtdb.firebaseio.com",
  projectId: "vehicle-sarathi",
  storageBucket: "vehicle-sarathi.firebasestorage.app",
  messagingSenderId: "209320002448",
  appId: "1:209320002448:web:0a554e01cb6d9c49f5e915",
  measurementId: "G-H574P9SJ46"
};

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);
export const auth = getAuth(app);
export const storage = getStorage(app);
export const rtdb = getDatabase(app);
export const analytics = getAnalytics(app);

export default app;
