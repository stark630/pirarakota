// placeOrder: the website calls this when a customer pays.
// Prices live HERE, so nobody can change a price in their browser.

const { onCall, HttpsError } = require('firebase-functions/v2/https');
const { initializeApp } = require('firebase-admin/app');
const { getFirestore, FieldValue } = require('firebase-admin/firestore');

initializeApp();
const db = getFirestore();

// Keep these in step with product.js
const PRICES = { tee: 760, hoodie: 850, hat: 280 };
const SHIPPING_FEE = 80;
const FREE_SHIPPING_OVER = 900;

const REQUIRED = ['name', 'email', 'phone', 'street', 'city', 'postal', 'province'];
const text = (v, max) => String(v == null ? '' : v).trim().slice(0, max);

exports.placeOrder = onCall({ region: 'europe-west1', maxInstances: 5 }, async (request) => {
    const customer = request.data && request.data.customer;
    const items = request.data && request.data.items;

    if (!Array.isArray(items) || items.length === 0 || items.length > 30) {
        throw new HttpsError('invalid-argument', 'Your bag is empty.');
    }
    if (!customer) throw new HttpsError('invalid-argument', 'Missing details.');
    for (const k of REQUIRED) {
        if (!text(customer[k], 300)) throw new HttpsError('invalid-argument', 'Missing field: ' + k);
    }

    let subtotal = 0;
    const lines = items.map((it) => {
        const price = PRICES[it.category];
        const qty = Number(it.qty);
        if (!price) throw new HttpsError('invalid-argument', 'Unknown product.');
        if (!Number.isInteger(qty) || qty < 1 || qty > 20) throw new HttpsError('invalid-argument', 'Bad quantity.');
        subtotal += price * qty;
        return {
            category: it.category,
            name: text(it.name, 120),
            size: text(it.size, 10),
            colour: text(it.colour, 20),
            unitPrice: price,
            qty
        };
    });

    const shipping = subtotal < FREE_SHIPPING_OVER ? SHIPPING_FEE : 0;

    const order = {
        customer: {
            name: text(customer.name, 200),
            email: text(customer.email, 200),
            phone: text(customer.phone, 50),
            street: text(customer.street, 300),
            city: text(customer.city, 100),
            postal: text(customer.postal, 10),
            province: text(customer.province, 50)
        },
        items: lines,
        subtotal,
        shipping,
        total: subtotal + shipping,
        paymentStatus: 'demo',   // becomes 'paid' once a real gateway confirms it
        createdAt: FieldValue.serverTimestamp()
    };

    // the order number is the document id, so a clash makes create() fail and we retry
    for (let i = 0; i < 10; i++) {
        const number = 'PK-' + (100000 + Math.floor(Math.random() * 900000));
        try {
            const batch = db.batch();
            batch.create(db.collection('orders').doc(number), order);
            batch.create(db.collection('tracking').doc(number), {
                status: 'placed',
                date: new Date().toISOString().slice(0, 10),
                courier: '',
                tracking: '',
                note: ''
            });
            await batch.commit();
            return { orderNumber: number };
        } catch (e) {
           if (e.code !== 6) {
                console.error('placeOrder save failed:', e);
            throw new HttpsError('internal', 'Could not save your order.'); // 6 = already exists
}
        }
    }
    throw new HttpsError('internal', 'Could not create an order number.');
});
