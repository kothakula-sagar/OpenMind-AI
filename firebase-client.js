import { initializeApp } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-app.js";
import { getAuth, createUserWithEmailAndPassword, signInWithEmailAndPassword, signOut, onAuthStateChanged, sendEmailVerification, sendPasswordResetEmail, reload, getIdToken, GoogleAuthProvider, signInWithPopup } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-auth.js";
import { getFirestore, doc, collection, getDoc, getDocs, addDoc, deleteDoc, setDoc, writeBatch, serverTimestamp, query, orderBy, limit } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore-lite.js";
import { firebaseConfig, aiEndpoint } from "./firebase-config.js";
export const configured = ["apiKey","authDomain","projectId","appId"].every(key=>typeof firebaseConfig[key]==="string"&&firebaseConfig[key].trim());
const app = configured ? initializeApp(firebaseConfig) : null;
export const auth = app ? getAuth(app) : null;
export const db = app ? getFirestore(app) : null;
export { createUserWithEmailAndPassword, signInWithEmailAndPassword, signOut, onAuthStateChanged, sendEmailVerification, sendPasswordResetEmail, reload, getIdToken, GoogleAuthProvider, signInWithPopup, doc, collection, getDoc, getDocs, addDoc, deleteDoc, setDoc, writeBatch, serverTimestamp, query, orderBy, limit, aiEndpoint };
