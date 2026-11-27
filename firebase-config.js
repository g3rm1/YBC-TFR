// Configuration Firebase du site (Console Firebase > Paramètres du projet > Vos applications > Config).
// Ces valeurs ne sont pas secrètes : elles identifient le projet. La sécurité repose sur
// les règles Firestore (firestore.rules) et sur la restriction au domaine ci-dessous.
export const firebaseConfig = {
  apiKey: "REMPLACER_PAR_VOTRE_API_KEY",
  authDomain: "REMPLACER.firebaseapp.com",
  projectId: "REMPLACER",
  storageBucket: "REMPLACER.appspot.com",
  messagingSenderId: "REMPLACER",
  appId: "REMPLACER"
};

// Seuls les comptes Google de ce domaine peuvent se connecter.
// Si vous le changez, changez-le aussi dans firestore.rules.
export const ALLOWED_DOMAIN = "yoobic.com";
