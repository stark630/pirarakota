// db.js - talks to Firebase. In each page that needs it (checkout pages and track.html),
// add these lines BEFORE checkout.js / the track script:
//
//   <script src="https://www.gstatic.com/firebasejs/10.14.1/firebase-app-compat.js"></script>
//   <script src="https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore-compat.js"></script>
//   <script src="https://www.gstatic.com/firebasejs/10.14.1/firebase-functions-compat.js"></script>
//   <script src="db.js?v=1"></script>
//
// Paste your web app config from Firebase console > Project settings > Your apps.
// These values are safe to publish (the security rules protect the data).

(function () {
    'use strict';

    const firebaseConfig = {
        apiKey: 'AIzaSyBXjob5z8nn32R3VB9YDuOFKWvKpAuqtAQ',
        authDomain: 'pirarakota.firebaseapp.com',
        projectId: 'pirarakota',
        appId: '1:764376674715:web:ab2973ae67dfb30a41713e'
    };

    firebase.initializeApp(firebaseConfig);
    const db = firebase.firestore();
    const placeOrderFn = firebase.app().functions('europe-west1').httpsCallable('placeOrder');

    // customer: { name, email, phone, street, city, postal, province }
    // items:    [{ category: 'tee', name: 'chelete', size: 'M', colour: 'Black', qty: 1 }]
    // Returns the order number, e.g. 'PK-123456'
    async function placeOrder(customer, items) {
        const res = await placeOrderFn({ customer: customer, items: items });
        return res.data.orderNumber;
    }

    // Returns { status, date, courier, tracking, note } or null if not found
    async function trackOrder(orderNumber) {
        const snap = await db.collection('tracking').doc(String(orderNumber).trim().toUpperCase()).get();
        return snap.exists ? snap.data() : null;
    }

    window.pkdb = { placeOrder: placeOrder, trackOrder: trackOrder };
})();
