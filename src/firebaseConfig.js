// firebaseConfig.js
import { initializeApp } from 'firebase/app';
import { initializeAuth, getReactNativePersistence } from 'firebase/auth';
import ReactNativeAsyncStorage from '@react-native-async-storage/async-storage';
import { APP_ENV } from './config';

/**
 * One Firebase project per world (src/config.ts, APP_ENV). These web configs
 * are public by design (they name the project; access is enforced by
 * Firebase Auth and the backend), so they live in the code.
 */
const PROJECTS = {
  production: {
    apiKey: "AIzaSyAXF4qgP-1Ikb_go9uZPHAbdoReKLd8U1o",
    authDomain: "pledgetrial.firebaseapp.com",
    projectId: "pledgetrial",
    storageBucket: "pledgetrial.firebasestorage.app",
    messagingSenderId: "1052661908414",
    appId: "1:1052661908414:web:222704e8db5194216aafef",
    measurementId: "G-D5H76LKXV2",
  },
  // The pledge-dev project: fake users and pledges only (owner, 20 Nov 2026).
  development: {
    apiKey: "AIzaSyAdP9wTR3dLL4ltaV_tZnRdyerZkWZGifM",
    authDomain: "pledge-dev-af6de.firebaseapp.com",
    projectId: "pledge-dev-af6de",
    storageBucket: "pledge-dev-af6de.firebasestorage.app",
    messagingSenderId: "734403702265",
    // The iOS app's id (GoogleService-Info.dev.plist); Auth needs no web app.
    appId: "1:734403702265:ios:70f4f1cddebfa76026a128",
  },
};

const firebaseConfig = PROJECTS[APP_ENV];
if (!firebaseConfig) {
  throw new Error(
    `No Firebase project configured for "${APP_ENV}". Add its web config to PROJECTS in src/firebaseConfig.js.`
  );
}

const app = initializeApp(firebaseConfig);
const auth = initializeAuth(app, {
  persistence: getReactNativePersistence(ReactNativeAsyncStorage)
});

export { auth };
