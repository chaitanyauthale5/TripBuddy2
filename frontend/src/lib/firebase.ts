// Import the functions you need from the SDKs you need
import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";

// Your web app's Firebase configuration
const firebaseConfig = {
  apiKey: "AIzaSyA64XvONqZT_2tX9RYYwxLm1Q555rjMglg",
  authDomain: "gtripbuddy.firebaseapp.com",
  projectId: "gtripbuddy",
  storageBucket: "gtripbuddy.firebasestorage.app",
  messagingSenderId: "519991442721",
  appId: "1:519991442721:web:37a8fa3908a937f2d0d260",
  measurementId: "G-G7XMS8Q0JZ"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);

export { app, auth };
