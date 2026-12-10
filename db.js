
(function () {
    'use strict';

    const SUPABASE_URL = 'https://iaglmbukrgjxgyckeeyp.supabase.co';
    const SUPABASE_KEY = 'sb_publishable_ZKenMTpiwKfMfREHOMthvA_a89Vlixt';

    async function rpc(name, body) {
        let res;
        try {
            res = await fetch(SUPABASE_URL + '/rest/v1/rpc/' + name, {
                method: 'POST',
                headers: { 'apikey': SUPABASE_KEY, 'Content-Type': 'application/json' },
                body: JSON.stringify(body)
            });
        } catch (e) {
            throw new Error('Could not reach the server. Check your internet and try again.');
        }

        let data = null;
        try { data = await res.json(); } catch (e) { }

        if (!res.ok) {
            throw new Error((data && (data.message || data.hint)) || ('Server error ' + res.status));
        }
        return data;
    }

    async function placeOrder(customer, items) {
        return rpc('place_order', { p_customer: customer, p_items: items });
    }

    async function trackOrder(orderNumber) {
        const data = await rpc('track_order', { p_order: String(orderNumber).trim().toUpperCase() });
        return data || null;
    }

    window.pkdb = { placeOrder: placeOrder, trackOrder: trackOrder };
})();
