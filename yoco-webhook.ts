// Supabase Edge Function: yoco-webhook
//
// Yoco calls this by itself when a payment succeeds or fails. It is the ONLY thing that
// turns a pending checkout into a real order, so the website cannot be tricked into
// "paying" by typing a web address.
//
// Secrets it needs: YOCO_WEBHOOK_SECRET (whsec_...), YOCO_SECRET_KEY (only for the one-off setup link)
// Optional: SETUP_TOKEN (see the setup guide, delete it when you are done)

import { createClient } from 'npm:@supabase/supabase-js@2';

const SUPABASE_URL = Deno.env.get('SUPABASE_URL')!;
const supabase = createClient(
    SUPABASE_URL,
    Deno.env.get('SB_SECRET_KEY') ?? Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
    { auth: { persistSession: false } }
);

/* ---------- checking the message really came from Yoco ---------- */

function sameText(a: string, b: string): boolean {
    if (a.length !== b.length) return false;
    let diff = 0;
    for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
    return diff === 0;
}

async function signatureIsValid(raw: string, headers: Headers): Promise<boolean> {

    const id = headers.get('webhook-id');
    const timestamp = headers.get('webhook-timestamp');
    const signatures = headers.get('webhook-signature');

    if (!id || !timestamp || !signatures) return false;

    // reject old messages (replay protection)
    if (Math.abs(Date.now() / 1000 - Number(timestamp)) > 300) return false;

    // more than one secret can be listed, separated by commas (for example a test one and a live one)
    const secrets = (Deno.env.get('YOCO_WEBHOOK_SECRET') ?? '').split(',').map((s) => s.trim()).filter(Boolean);

    for (const secret of secrets) {
        const keyBytes = Uint8Array.from(atob(secret.replace(/^whsec_/, '')), (c) => c.charCodeAt(0));
        const key = await crypto.subtle.importKey('raw', keyBytes, { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
        const signed = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(`${id}.${timestamp}.${raw}`));
        const expected = btoa(String.fromCharCode(...new Uint8Array(signed)));

        for (const part of signatures.split(' ')) {
            const [version, signature] = part.split(',');
            if (version === 'v1' && signature && sameText(signature, expected)) return true;
        }
    }

    return false;
}

/* ---------- turning a paid checkout into an order ---------- */

async function handlePaymentSucceeded(payload: any): Promise<Response> {

    const checkoutId = payload?.metadata?.checkoutId;
    if (!checkoutId) return new Response('ignored', { status: 200 });

    const { data: draft } = await supabase
        .from('checkouts').select('*').eq('yoco_checkout_id', checkoutId).maybeSingle();

    // Yoco sends us every payment on the account, so most are simply not ours
    if (!draft) return new Response('not ours', { status: 200 });
    if (draft.status === 'paid') return new Response('already done', { status: 200 });

    // the amount Yoco took must be the amount we asked for
    if (typeof payload.amount === 'number' && payload.amount !== draft.total_cents) {
        console.error('amount mismatch', payload.amount, draft.total_cents);
        await supabase.from('checkouts')
            .update({ status: 'review', note: `Yoco took ${payload.amount} cents but we expected ${draft.total_cents}`, updated_at: new Date().toISOString() })
            .eq('id', draft.id);
        return new Response('amount mismatch', { status: 200 });
    }
    

    // claim it, so two deliveries of the same message cannot create two orders
    const twoMinutesAgo = new Date(Date.now() - 2 * 60 * 1000).toISOString();
    const { data: claimed } = await supabase
        .from('checkouts')
        .update({ status: 'fulfilling', updated_at: new Date().toISOString() })
        .eq('id', draft.id)
        .or(`status.in.(pending,failed,paid_unfulfilled),and(status.eq.fulfilling,updated_at.lt.${twoMinutesAgo})`)
        .select('id')
        .maybeSingle();

    if (!claimed) return new Response('someone else has it', { status: 200 });

    // create the real order with your existing place_order function
    const { data, error } = await supabase.rpc('place_order', { p_customer: draft.customer, p_items: draft.items });

    let orderNumber = '';
    if (typeof data === 'string') orderNumber = data;
    else if (data && typeof data === 'object') orderNumber = String((data as any).order_number ?? (data as any).orderNumber ?? '');

    if (error || !orderNumber) {
        console.error('place_order failed', error);
        await supabase.from('checkouts')
            .update({ status: 'paid_unfulfilled', note: `place_order failed: ${error?.message ?? 'no order number'}`, updated_at: new Date().toISOString() })
            .eq('id', draft.id);
        return new Response('could not create the order', { status: 500 });   // 500 makes Yoco try again later
    }

    await supabase.from('checkouts')
        .update({ status: 'paid', order_number: orderNumber, paid_at: new Date().toISOString(), updated_at: new Date().toISOString() })
        .eq('id', draft.id);

    return new Response('ok', { status: 200 });
}

async function handlePaymentFailed(payload: any): Promise<Response> {

    const checkoutId = payload?.metadata?.checkoutId;

    if (checkoutId) {
        await supabase.from('checkouts')
            .update({ status: 'failed', updated_at: new Date().toISOString() })
            .eq('yoco_checkout_id', checkoutId)
            .eq('status', 'pending');
    }

    return new Response('ok', { status: 200 });
}

/* ---------- one-off: register this webhook with Yoco ---------- */
// Open  <function web address>?setup=<your SETUP_TOKEN>  once. It asks Yoco to send
// payment messages here and shows you the whsec_ secret (Yoco only shows it once).

async function setupPage(): Promise<Response> {

    const res = await fetch('https://payments.yoco.com/api/webhooks', {
        method: 'POST',
        headers: {
            'Authorization': `Bearer ${Deno.env.get('YOCO_SECRET_KEY')}`,
            'Content-Type': 'application/json',
        },
        body: JSON.stringify({ name: 'Pirara Kota', url: `${SUPABASE_URL}/functions/v1/yoco-webhook` }),
    });

    const body = await res.text();

    return new Response(
        `Yoco answered ${res.status}\n\n${body}\n\nCopy the "secret" (starts with whsec_) into the YOCO_WEBHOOK_SECRET secret.`,
        { status: 200, headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' } }
    );
}


Deno.serve(async (req: Request) => {

    const setupToken = Deno.env.get('SETUP_TOKEN');

    if (req.method === 'GET') {
        const given = new URL(req.url).searchParams.get('setup') ?? '';
        if (setupToken && sameText(given, setupToken)) return await setupPage();
        return new Response('Pirara Kota payments', { status: 200 });
    }

    if (req.method !== 'POST') return new Response('Method not allowed', { status: 405 });

    const raw = await req.text();   // the exact text Yoco signed

    if (!(await signatureIsValid(raw, req.headers))) {
        return new Response('Bad signature', { status: 400 });
    }

    let event: any;
    try { event = JSON.parse(raw); } catch { return new Response('Bad JSON', { status: 400 }); }

    await supabase.from('yoco_events').upsert(
        { webhook_id: req.headers.get('webhook-id'), type: event?.type ?? null, body: event },
        { onConflict: 'webhook_id', ignoreDuplicates: true }
    );

    try {
        if (event?.type === 'payment.succeeded') return await handlePaymentSucceeded(event.payload);
        if (event?.type === 'payment.failed') return await handlePaymentFailed(event.payload);
    } catch (e) {
        console.error(e);
        return new Response('error', { status: 500 });
    }

    return new Response('ignored', { status: 200 });  
});
