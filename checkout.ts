
import { createClient } from 'npm:@supabase/supabase-js@2';

const YOCO_SECRET_KEY = Deno.env.get('YOCO_SECRET_KEY') ?? '';
const SITE_URL = (Deno.env.get('SITE_URL') ?? '').replace(/\/+$/, '');   // e.g. https://stark630.github.io/pirarakota

const supabase = createClient(
    Deno.env.get('SUPABASE_URL')!,
    Deno.env.get('SB_SECRET_KEY') ?? Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
    { auth: { persistSession: false } }
);

/* ---------- PRICES: keep these in step with product.js ---------- */

const SHIPPING_FEE = 80;            // rand
const FREE_PROVINCE = 'Gauteng';    // delivery is free in this province only

const TEE_PRICE = 760;
const TEES: Record<string, number> = {
    'chelete': TEE_PRICE,
    'ka lezaza': TEE_PRICE,
    'chomi tsa bahumi': TEE_PRICE,
    'tee 4': TEE_PRICE,
    'strata ke office': TEE_PRICE,
    'manyikinyoso': TEE_PRICE,
    'ditlo namela runx': TEE_PRICE,
    'kota gaena kotana': TEE_PRICE,
    'ke chopper bonice': TEE_PRICE,
    'jacaranda city': 780,
    'mkhwanazi x motjeka': TEE_PRICE,
    'thapelo di landile': TEE_PRICE,
    'se palletse maspala': TEE_PRICE,
    'tooluse tsa strata': 700,
    'tseyere ka legeja': TEE_PRICE,
    'bosso ya dibosso': TEE_PRICE,
    '2 lefatshe': TEE_PRICE,
    'chipi nthwe boima': TEE_PRICE,
    'issa country': TEE_PRICE,
};

const ACCESSORIES: Record<string, number> = {
    'bucket hat': 700,
    'suede cap': 650,
    'sunglasses': 700,
};

const TEE_SIZES = ['S', 'M', 'L', 'XL'];

const PROVINCES = ['Eastern Cape', 'Free State', 'Gauteng', 'KwaZulu-Natal', 'Limpopo',
    'Mpumalanga', 'North West', 'Northern Cape', 'Western Cape'];

const CORS = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'content-type, apikey, authorization, x-client-info',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

function reply(body: unknown, status = 200): Response {
    return new Response(JSON.stringify(body), {
        status,
        headers: { ...CORS, 'Content-Type': 'application/json' },
    });
}

class Problem extends Error { }   // a message that is safe to show to the customer

const text = (v: unknown, max: number) => String(v ?? '').trim().slice(0, max);

function cleanCustomer(raw: any) {
    if (!raw || typeof raw !== 'object') throw new Problem('Missing delivery details.');

    const c = {
        name: text(raw.name, 200),
        email: text(raw.email, 200),
        phone: text(raw.phone, 50),
        street: text(raw.street, 300),
        city: text(raw.city, 100),
        postal: text(raw.postal, 10),
        province: text(raw.province, 50),
    };

    if (c.name.length < 3) throw new Problem('Enter your full name.');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(c.email)) throw new Problem('Enter a valid email address.');
    if (c.phone.replace(/\D/g, '').length < 9) throw new Problem('Enter a valid phone number.');
    if (c.street.length < 5) throw new Problem('Enter your street address.');
    if (c.city.length < 2) throw new Problem('Enter your city or town.');
    if (!/^\d{4}$/.test(c.postal)) throw new Problem('Enter a 4-digit postal code.');
    if (!PROVINCES.includes(c.province)) throw new Problem('Choose a province.');

    return c;
}

function cleanItems(raw: any) {
    if (!Array.isArray(raw) || raw.length === 0 || raw.length > 30) throw new Problem('Your bag is empty.');

    let subtotal = 0;

    const items = raw.map((it: any) => {
        const key = text(it?.name, 120).toLowerCase();
        const isTee = key in TEES;
        const isAccessory = key in ACCESSORIES;
        if (!isTee && !isAccessory) throw new Problem('One of the items in your bag is not available.');

        const qty = Number(it.qty);
        if (!Number.isInteger(qty) || qty < 1 || qty > 20) throw new Problem('Bad quantity.');

        const size = text(it.size, 10);
        if (isTee && !TEE_SIZES.includes(size)) throw new Problem('Choose a size for every tee.');

        const price = isTee ? TEES[key] : ACCESSORIES[key];
        subtotal += price * qty;

        return {
            category: isTee ? 'tee' : 'hat',       // what the order system expects
            name: text(it.name, 120),
            size: isTee ? size : (size || 'One size'),
            colour: text(it.colour, 20),
            qty,
        };
    });

    return { items, subtotal };
}

async function createCheckout(body: any): Promise<Response> {

    if (!YOCO_SECRET_KEY || !SITE_URL) {
        console.error('YOCO_SECRET_KEY or SITE_URL is not set');
        return reply({ error: 'Payments are not set up yet.' }, 500);
    }

    const customer = cleanCustomer(body.customer);
    const { items, subtotal } = cleanItems(body.items);

    const shipping = customer.province === FREE_PROVINCE ? 0 : SHIPPING_FEE;
    const totalCents = (subtotal + shipping) * 100;

    if (totalCents < 200) throw new Problem('The total must be at least R2.');  

    const { data: draft, error: saveError } = await supabase
        .from('checkouts')
        .insert({ customer, items, subtotal_cents: subtotal * 100, shipping_cents: shipping * 100, total_cents: totalCents })
        .select('id')
        .single();

    if (saveError || !draft) {
        console.error('could not save checkout', saveError);
        return reply({ error: 'Could not start your payment. Please try again.' }, 500);
    }

    const back = `${SITE_URL}/index.html?pay=${draft.id}`;

    const yoco = await fetch('https://payments.yoco.com/api/checkouts', {
        method: 'POST',
        headers: {
            'Authorization': `Bearer ${YOCO_SECRET_KEY}`,
            'Content-Type': 'application/json',
            'Idempotency-Key': draft.id,
        },
        body: JSON.stringify({
            amount: totalCents,               
            currency: 'ZAR',
            successUrl: `${back}&r=ok`,
            cancelUrl: `${back}&r=cancel`,
            failureUrl: `${back}&r=fail`,
            metadata: { draftId: draft.id },
        }),
    });

    const result = await yoco.json().catch(() => null);

    if (!yoco.ok || !result?.id || !result?.redirectUrl) {
        console.error('Yoco refused the checkout', yoco.status, JSON.stringify(result));
        await supabase.from('checkouts')
            .update({ status: 'failed', note: `Yoco error ${yoco.status}`, updated_at: new Date().toISOString() })
            .eq('id', draft.id);
        return reply({ error: 'Could not reach the payment service. Please try again.' }, 502);
    }

    await supabase.from('checkouts')
        .update({ yoco_checkout_id: result.id, updated_at: new Date().toISOString() })
        .eq('id', draft.id);

    return reply({ ref: draft.id, redirectUrl: result.redirectUrl });
}

async function checkoutStatus(body: any): Promise<Response> {

    const ref = text(body.ref, 40);
    if (!/^[0-9a-f-]{36}$/i.test(ref)) throw new Problem('Unknown payment.');

    const { data } = await supabase
        .from('checkouts')
        .select('status, order_number, total_cents')
        .eq('id', ref)
        .maybeSingle();

    if (!data) return reply({ error: 'Unknown payment.' }, 404);
    let status = 'pending';
    if (data.status === 'paid' && data.order_number) status = 'paid';
    else if (data.status === 'failed') status = 'failed';
    else if (['paid', 'fulfilling', 'paid_unfulfilled', 'review'].includes(data.status)) status = 'processing';

    return reply({
        status,
        orderNumber: status === 'paid' ? data.order_number : null,
        totalCents: data.total_cents,
    });
}

Deno.serve(async (req: Request) => {

    if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
    if (req.method !== 'POST') return reply({ error: 'Not found' }, 404);

    try {
        const body = await req.json();

        if (body?.action === 'create') return await createCheckout(body);
        if (body?.action === 'status') return await checkoutStatus(body);

        return reply({ error: 'Unknown request.' }, 400);
    }
    catch (e) {
        if (e instanceof Problem) return reply({ error: e.message }, 400);
        console.error(e);
        return reply({ error: 'Something went wrong. Please try again.' }, 500);
    }
});
