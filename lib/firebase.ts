import { getApp, getApps, initializeApp } from "firebase/app";

/*
 * Firebase, used for Analytics only. These values are not secrets: every visitor's browser gets them.
 * What protects the project is its security rules and the allowed websites on the API key.
 */
const firebaseConfig = {
  apiKey: "AIzaSyBryKCcABH7-14WevyklKjv7TP7iXGGbbg",
  authDomain: "khabren-45202.firebaseapp.com",
  projectId: "khabren-45202",
  storageBucket: "khabren-45202.firebasestorage.app",
  messagingSenderId: "1030049549140",
  appId: "1:1030049549140:web:7a087d63284e5a99e096c1",
  measurementId: "G-Y00S3JQVTE",
};

export const firebaseApp = () => (getApps().length ? getApp() : initializeApp(firebaseConfig));
