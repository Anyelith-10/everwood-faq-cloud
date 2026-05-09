import { initializeApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyANpZsjsNSvbzZzKvq5rLRTZE3BVl0CKiU",
  authDomain: "everwood-faq-cloud-389b6.firebaseapp.com",
  projectId: "everwood-faq-cloud-389b6",
  storageBucket: "everwood-faq-cloud-389b6.firebasestorage.app",
  messagingSenderId: "995730051143",
  appId: "1:995730051143:web:3dfbabe73ae66b4fb1a162",
  measurementId: "G-MZF2P7XSRE"
};

const app = initializeApp(firebaseConfig);

export const db = getFirestore(app);