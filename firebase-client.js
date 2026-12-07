import { getApp, getApps, initializeApp } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-app.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js";

const firebaseConfig = {
  apiKey: "AIzaSyCGhtsJsV0HPsPwO983wyaw5eXgRkveYG4",
  authDomain: "ys-group-9947f.firebaseapp.com",
  projectId: "ys-group-9947f",
  storageBucket: "ys-group-9947f.firebasestorage.app",
  messagingSenderId: "248860826196",
  appId: "1:248860826196:web:4370367906cff7c74d2bc1",
  measurementId: "G-ZN4FHXGGP5"
};

export const app = getApps().length ? getApp() : initializeApp(firebaseConfig);
export const db = getFirestore(app);
export const auth = getAuth(app);
