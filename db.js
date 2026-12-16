// db.js - talks to Supabase (public, safe-to-share keys only).
//
//   trackOrder(number)            -> the delivery status of an order
//   startCheckout(customer, items) -> asks our "checkout" Edge Function for a Yoco payment page
//   checkoutStatus(reference)     -> asks whether a payment has been confirmed
//
// Prices are worked out on the server (never in the browser), and an order is only
// created after Yoco confirms the payment.

(function () {
    'use strict';

    const SUPABASE_URL = 'https://iaglmbukrgjxgyckeeyp.supabase.co';
    const SUPABASE_KEY = 'sb_publishable_ZKenMTpiwKfMfREHOMthvA_a89Vlixt';

    // The name Supabase gave your checkout function (see Edge Functions in Supabase).
    // Supabase picks names like "dynamic-handler" and does not let you change them.
    const CHECKOUT_FUNCTION = 'dynamic-handler';

    async function send(url, headers, body) {
        let res;
        try {
            res = await fetch(url, {
                method: 'POST',
                headers: headers,
                body: JSON.stringify(body)
            });
        } catch (e) {
            throw new Error('Could not reach the server. Check your internet and try again.');
        }

        let data = null;
        try { data = await res.json(); } catch (e) { }

        if (!res.ok) {
            throw new Error((data && (data.error || data.message || data.hint)) || ('Server error ' + res.status));
        }
        return data;
    }

    // a database function (used for order tracking)
    function rpc(name, body) {
        return send(SUPABASE_URL + '/rest/v1/rpc/' + name,
            { 'apikey': SUPABASE_KEY, 'Content-Type': 'application/json' }, body);
    }

    // one of our Edge Functions (used for payments)
    function edge(name, body) {
        return send(SUPABASE_URL + '/functions/v1/' + name,
            { 'Content-Type': 'application/json' }, body);
    }

    // customer: { name, email, phone, street, city, postal, province }
    // items:    [{ category: 'tee', name: 'chelete', size: 'M', colour: 'Black', qty: 1 }]
    // Returns { ref, redirectUrl }: send the customer to redirectUrl to pay
    function startCheckout(customer, items) {
        return edge(CHECKOUT_FUNCTION, { action: 'create', customer: customer, items: items });
    }

    // Returns { status: 'pending' | 'paid' | 'processing' | 'failed', orderNumber, totalCents }
    function checkoutStatus(ref) {
        return edge(CHECKOUT_FUNCTION, { action: 'status', ref: ref });
    }

    async function trackOrder(orderNumber) {
        const data = await rpc('track_order', { p_order: String(orderNumber).trim().toUpperCase() });
        return data || null;
    }

    window.pkdb = { startCheckout: startCheckout, checkoutStatus: checkoutStatus, trackOrder: trackOrder };
})();
