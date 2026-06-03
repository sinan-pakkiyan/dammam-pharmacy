import { initializeApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyAzQyoWqGKoI8CPBGKzXPUlsWxSSu4Od44",
  authDomain: "dammam-pharmacy.firebaseapp.com",
  projectId: "dammam-pharmacy",
  storageBucket: "dammam-pharmacy.firebasestorage.app",
  messagingSenderId: "307622452071",
  appId: "1:307622452071:web:900a1ff3f925f4f4a86dc2",
  measurementId: "G-3PQ9FFEWZ7"
};

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);
