/* Sabr ka Phal: Google sign-in and cloud sync. Load after tabs.js */

// PASTE your own config from the Firebase console here
const firebaseConfig = {
  apiKey: "AIzaSyCKiL9-mU_vW6FhonRfNFfcmxKF3PB85rI",
  authDomain: "webd-87e7d.firebaseapp.com",
  projectId: "webd-87e7d",
  storageBucket: "webd-87e7d.firebasestorage.app",
  messagingSenderId: "229547708819",
  appId: "1:229547708819:web:a93ec9391a41831fe41866",
  measurementId: "G-9RKKYCRQNV"
};


(function () {
  if (!window.firebase || firebaseConfig.apiKey === "PASTE_HERE") return;

  firebase.initializeApp(firebaseConfig);
  const auth = firebase.auth();
  const store = firebase.firestore();
  let busy = false;

  $("backup").insertAdjacentHTML("afterbegin",
    '<div class="row"><button id="login">Sign in with Google</button></div>' +
    '<p class="tag" id="cloud">Not signed in. Data is only on this device.</p>');

  // Everything this app saves, except alarm timestamps
  const snapshot = () => JSON.stringify(Object.keys(localStorage)
    .filter(k => k.startsWith("sabr_") && !k.endsWith("rang"))
    .sort()
    .map(k => [k, localStorage.getItem(k)]));

  async function sync() {
    const user = auth.currentUser;
    if (!user || busy) return;
    busy = true;

    try {
      const ref = store.collection("users").doc(user.uid);
      const cloud = (await ref.get({ source: "server" })).data();
      const state = load("cloud_state", {});
      const same = state.uid === user.uid;
      const local = snapshot();
      const changed = !same || local !== state.data;

      // Did another device save something newer?
      if (cloud && (!same || cloud.stamp !== state.stamp) && cloud.data !== local) {
        const useCloud = !mine() || !changed || confirm(
          "Your cloud copy is different.\nOK: use the cloud copy.\nCancel: keep this device’s data.");

        if (useCloud) {
          JSON.parse(cloud.data).forEach(([k, v]) => localStorage.setItem(k, v));
          keep("cloud_state", { uid: user.uid, stamp: cloud.stamp, data: snapshot() });
          location.reload();
          return;
        }
      }

      let stamp = cloud && cloud.stamp;

      if (!cloud || cloud.data !== local) {
        stamp = Date.now();
        await ref.set({ data: local, stamp });
      }

      keep("cloud_state", { uid: user.uid, stamp, data: local });
      $("cloud").textContent = "Synced as " + user.email + " ✅";
    } catch (e) {
      $("cloud").textContent = "Couldn’t sync. Will try again.";
      console.error(e);
    }

    busy = false;
  }

  $("login").addEventListener("click", () => {
    if (auth.currentUser) {
      auth.signOut();
      return;
    }

    auth.signInWithPopup(new firebase.auth.GoogleAuthProvider())
      .catch(e => toast("Sign in failed: " + e.code));
  });

  auth.onAuthStateChanged(user => {
    $("login").textContent = user ? "Sign out" : "Sign in with Google";
    if (user) sync();
    else $("cloud").textContent = "Not signed in. Data is only on this device.";
  });

  setInterval(() => { if (!document.hidden) sync(); }, 15000);
})();