// db.js - talks to Supabase. Load it AFTER the supabase-js script:
//
//   <script src="https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/dist/umd/supabase.js"></script>
//   <script src="db.js?v=20261209b"></script>
//
// Paste your Project URL and the "anon" / publishable key from
// Supabase > Project Settings > API. These two are safe to publish:
// the database rules (see supabase-setup.sql) protect the data.
// NEVER paste the "service_role" key here.

(function () {
    'use strict';

    const SUPABASE_URL = 'https://YOUR-PROJECT-REF.supabase.co';
    const SUPABASE_KEY = 'YOUR-ANON-PUBLIC-KEY';

    const sb = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);

    // customer: { name, email, phone, street, city, postal, province }
    // items:    [{ category: 'tee', name: 'chelete', size: 'M', colour: 'Black', qty: 1 }]
    // Returns the order number, e.g. 'PK-123456'
    async function placeOrder(customer, items) {
        const res = await sb.rpc('place_order', { p_customer: customer, p_items: items });
        if (res.error) { throw new Error(res.error.message); }
        return res.data;
    }

    // Returns { status, date, courier, tracking, note } or null if not found
    async function trackOrder(orderNumber) {
        const res = await sb.rpc('track_order', { p_order: String(orderNumber).trim().toUpperCase() });
        if (res.error) { throw new Error(res.error.message); }
        return res.data || null;
    }

    window.pkdb = { placeOrder: placeOrder, trackOrder: trackOrder };
})();
