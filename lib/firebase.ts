
import { initializeApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";
import { initializeAuth } from "firebase/auth";
// @ts-ignore : exporté par Firebase en React Native, absent des types
import { getReactNativePersistence } from "firebase/auth";
import AsyncStorage from "@react-native-async-storage/async-storage";

// Configuration Firebase
const firebaseConfig = {
  apiKey: "AIzaSyA5zjzUqP1i1FWfnQRc2Wlsch4fskOezqs",
  authDomain: "daust-messengers-ea549.firebaseapp.com",
  projectId: "daust-messengers-ea549",
  storageBucket: "daust-messengers-ea549.firebasestorage.app",
  messagingSenderId: "362778858406",
  appId: "1:362778858406:web:3a18077375a24abd58b567",
};

// Initialisation Firebase
const app = initializeApp(firebaseConfig);

// Base de données Firestore
export const db = getFirestore(app);

// Authentification avec conservation de session
export const auth = initializeAuth(app, {
  persistence: getReactNativePersistence(AsyncStorage),
});
