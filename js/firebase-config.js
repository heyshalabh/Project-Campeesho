/**
 * CAMPEESHO Firebase Configuration
 * 
 * IMPORTANT: Replace the placeholder values below with your own
 * Firebase project credentials from the Firebase Console.
 * 
 * Never commit real API keys to public repositories if your
 * security rules are not properly configured.
 */

const firebaseConfig = {
  apiKey: "AIzaSyBfJK7bl3JA0JrQGdxTRJuxiV6IOWED50E",
  authDomain: "campeesho.firebaseapp.com",
  projectId: "campeesho",
  storageBucket: "campeesho.firebasestorage.app",
  messagingSenderId: "1001775761157",
  appId: "1:1001775761157:web:a439488a3c491dc333596c"
};

// Cloudinary (unsigned upload preset recommended for frontend)
const cloudinaryConfig = {
  cloudName: "jm15fuor",
  uploadPreset: "gwtipb4w", // Create an unsigned preset in Cloudinary
  folder: "campeesho"
};

// Initialize Firebase
firebase.initializeApp(firebaseConfig);

const auth = firebase.auth();
const db = firebase.firestore();

// Enable offline persistence
db.enablePersistence({ synchronizeTabs: true }).catch((err) => {
  if (err.code === 'failed-precondition') {
    console.warn('Persistence failed: multiple tabs open');
  } else if (err.code === 'unimplemented') {
    console.warn('Persistence not available in this browser');
  }
});

export { auth, db, cloudinaryConfig, firebaseConfig };
