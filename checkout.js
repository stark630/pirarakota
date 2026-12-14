(function () {

    'use strict';

    const SETTINGS = {

        currency:     'R',
        shippingFee:  80,
        freeProvince: 'Gauteng',                  // delivery is free in this province only
        storageKey:   'pirara-bag',
        pendingKey:   'pirara-pending-payment',   // remembers a payment that was started, so it can be confirmed later
        returnParam:  'pay'                       // Yoco sends the customer back with ?pay=<reference>

    };

    const PROVINCES = [
        'Eastern Cape',
        'Free State',
        'Gauteng',
        'KwaZulu-Natal',
        'Limpopo',
        'Mpumalanga',
        'North West',
        'Northern Cape',
        'Western Cape'
    ];

    const state = {

        cart:     [],
        step:     1,
        isPaying: false,
        shipping: {},
        province: ''     // where the order is going (chosen on the bag page)

    };

    

    function el(id) {
        return document.getElementById(id);
    }

    function formatMoney(amount) {
        const text = amount.toLocaleString('en-US', {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2
        });

        return SETTINGS.currency + text;
    }

    function escapeHtml(text) {
        return String(text)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;');
    }



    

    function loadCart() {

        try {
            const saved = localStorage.getItem(SETTINGS.storageKey);
            const list  = saved ? JSON.parse(saved) : [];

            return Array.isArray(list)
                ? list.filter(function (item) {
                    return item && typeof item.price === 'number' && item.qty > 0;
                })
                : [];
        }
        catch (error) {
            return [];
        }
    }

    function saveCart() {

        try {
            localStorage.setItem(SETTINGS.storageKey, JSON.stringify(state.cart));
        }
        catch (error) {
            
            
        }
    }

    function loadProvince() {

        try {
            const saved = localStorage.getItem('pirara-province') || '';

            return PROVINCES.indexOf(saved) > -1 ? saved : '';
        }
        catch (error) {
            return '';
        }
    }

    function saveProvince() {

        try {
            localStorage.setItem('pirara-province', state.province);
        }
        catch (error) {
        }
    }

    function getSelectedProduct() {

        
        
        if (typeof P === 'undefined' || typeof cur === 'undefined') {
            return null;
        }

        const product = P[cur];

        if (!product) {
            return null;
        }

        return {
            id:       cur,
            name:     product.n,
            price:    product.p,
            category: cur
        };
    }

    function addToCart(product) {

        // product page sends its own item; otherwise use the selected tab
        product = (product && product.id) ? product : getSelectedProduct();

        if (!product) {
            return;
        }

        const existing = state.cart.find(function (item) {
            return item.id === product.id;
        });

        if (existing) {
            existing.qty += 1;
        }
        else {
            state.cart.push({
                id:          product.id,
                name:        product.name,
                price:       product.price,
                qty:         1,
                category:    product.category || '',
                productName: product.productName || '',
                size:        product.size || '',
                colour:      product.colour || ''
            });
        }

        saveCart();
        updateBagLabel();
    }

    function changeQuantity(id, change) {

        const item = state.cart.find(function (entry) {
            return entry.id === id;
        });

        if (!item) {
            return;
        }

        item.qty += change;

        if (item.qty <= 0) {
            removeItem(id);
            return;
        }

        saveCart();
        updateBagLabel();
        renderBag();
    }

    function removeItem(id) {

        state.cart = state.cart.filter(function (entry) {
            return entry.id !== id;
        });

        saveCart();
        updateBagLabel();
        renderBag();
    }

    function countItems() {

        return state.cart.reduce(function (sum, item) {
            return sum + item.qty;
        }, 0);
    }

    function calculateTotals() {

        const subtotal = state.cart.reduce(function (sum, item) {
            return sum + item.price * item.qty;
        }, 0);

        const known = state.province !== '';
        let shipping = 0;

        // free in Gauteng only; every other province pays the shipping fee
        if (subtotal > 0 && known && state.province !== SETTINGS.freeProvince) {
            shipping = SETTINGS.shippingFee;
        }

        return {
            subtotal: subtotal,
            shipping: shipping,
            total:    subtotal + shipping,
            known:    known
        };
    }

    function updateBagLabel() {

        const bagButton = el('bag');

        if (!bagButton) return;

        // The button shows only a bag icon with a small number on it (no words).
        // If the icon is not in the page yet (e.g. product.html), add it.
        let badge = bagButton.querySelector('#bagCount');
        if (!badge) {
            bagButton.innerHTML =
                '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" ' +
                'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
                '<path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z"/>' +
                '<line x1="3" y1="6" x2="21" y2="6"/><path d="M16 10a4 4 0 0 1-8 0"/></svg>' +
                '<span id="bagCount"></span>';
            badge = bagButton.querySelector('#bagCount');
        }

        const n = countItems();
        badge.textContent = n;
        badge.hidden = n === 0;        
        bagButton.setAttribute('aria-label', 'Bag, ' + n + (n === 1 ? ' item' : ' items'));
    }

    function buildShippingFields() {

        const provinceOptions = PROVINCES.map(function (name) {
            return '<option value="' + name + '">' + name + '</option>';
        }).join('');

        return `
            <div class="co-field is-wide">
                <label for="co-name">Full name</label>
                <input id="co-name" type="text" autocomplete="name">
                <small class="co-error" id="co-name-error"></small>
            </div>

            <div class="co-field">
                <label for="co-email">Email</label>
                <input id="co-email" type="email" autocomplete="email">
                <small class="co-error" id="co-email-error"></small>
            </div>

            <div class="co-field">
                <label for="co-phone">Phone</label>
                <input id="co-phone" type="tel" autocomplete="tel">
                <small class="co-error" id="co-phone-error"></small>
            </div>

            <div class="co-field is-wide">
                <label for="co-street">Street address</label>
                <input id="co-street" type="text" autocomplete="street-address">
                <small class="co-error" id="co-street-error"></small>
            </div>

            <div class="co-field">
                <label for="co-city">City / town</label>
                <input id="co-city" type="text" autocomplete="address-level2">
                <small class="co-error" id="co-city-error"></small>
            </div>

            <div class="co-field">
                <label for="co-postal">Postal code</label>
                <input id="co-postal" type="text" inputmode="numeric" maxlength="4" autocomplete="postal-code">
                <small class="co-error" id="co-postal-error"></small>
            </div>

            <div class="co-field is-wide">
                <label for="co-province">Province</label>
                <select id="co-province" autocomplete="address-level1">
                    <option value="">Choose a province</option>
                    ${provinceOptions}
                </select>
                <small class="co-error" id="co-province-error"></small>
            </div>
        `;
    }

    // A picture of a card for the payment step. It is decoration only: no card details are typed
    // or stored here. The customer enters their card on Yoco's own page.
    function buildCard() {

        return `
            <div class="co-scene" aria-hidden="true">
                <div class="co-card" id="co-card">
                    <div class="co-face">

                        <div class="co-card-top">
                            <div class="co-chip"></div>
                            <div class="co-card-tier">PIRARA KOTA</div>
                        </div>

                        <div class="co-card-number" id="co-face-total">•••• •••• •••• ••••</div>

                        <div class="co-card-bottom">
                            <div>
                                <div class="co-card-label">NAME</div>
                                <div class="co-card-value" id="co-face-name">—</div>
                            </div>

                            <div>
                                <div class="co-card-label">DELIVER TO</div>
                                <div class="co-card-value" id="co-face-province">—</div>
                            </div>

                            <div class="co-card-brand">Yoco</div>
                        </div>

                    </div>
                </div>
            </div>
        `;
    }

    function provinceOptions() {

        return PROVINCES.map(function (name) {
            return '<option value="' + name + '">' + name + '</option>';
        }).join('');
    }

    function buildCheckout() {

        return `
            <div class="co-overlay" id="co-overlay" role="dialog" aria-modal="true" aria-label="Checkout">
                <div class="co-window">

                    <!-- Top bar: brand, the three steps, close button -->
                    <div class="co-topbar">

                        <div class="co-brand">Pirara Kota</div>

                        <div class="co-steps">
                            <div class="co-step" data-step="1">
                                <span class="co-step-dot">1</span>
                                <span class="co-step-label">Bag</span>
                            </div>

                            <div class="co-step" data-step="2">
                                <span class="co-step-dot">2</span>
                                <span class="co-step-label">Shipping</span>
                            </div>

                            <div class="co-step" data-step="3">
                                <span class="co-step-dot">3</span>
                                <span class="co-step-label">Payment</span>
                            </div>
                        </div>

                        <button type="button" class="co-close" data-action="close" aria-label="Close checkout">✕</button>

                    </div>


                    <!-- Step 1: the bag -->
                    <section class="co-panel" id="co-panel-1" data-step="1">

                        <h2 class="co-title">Your bag</h2>
                        <p class="co-hint" id="co-bag-hint"></p>

                        <ul class="co-items" id="co-items"></ul>

                        <div class="co-deliver">
                            <label for="co-deliver-province">Where are we delivering?</label>
                            <select id="co-deliver-province">
                                <option value="">Choose a province</option>
                                ${provinceOptions()}
                            </select>
                        </div>

                        <div class="co-totals" id="co-totals"></div>

                        <div class="co-actions">
                            <button type="button" class="co-btn co-btn-ghost" data-action="close">
                                Keep shopping
                            </button>

                            <button type="button" class="co-btn co-btn-primary" id="co-to-shipping" data-action="to-shipping">
                                Continue to shipping
                            </button>
                        </div>

                    </section>


                    <!-- Step 2: shipping details -->
                    <section class="co-panel" id="co-panel-2" data-step="2" hidden>

                        <h2 class="co-title">Shipping details</h2>
                        <p class="co-hint">Where should we send your order? We deliver nationwide in South Africa. To change the province, go back to your bag.</p>

                        <form id="co-shipping-form" novalidate>

                            <div class="co-form">
                                ${buildShippingFields()}
                            </div>

                            <div class="co-actions">
                                <button type="button" class="co-btn co-btn-ghost co-btn-icon" data-action="to-bag" aria-label="Back"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg></button>
                                <button type="submit" class="co-btn co-btn-primary">Continue to payment</button>
                            </div>

                        </form>

                    </section>


                    <!-- Step 3: review and pay with Yoco -->
                    <section class="co-panel" id="co-panel-3" data-step="3" hidden>

                        <div class="co-pay" id="co-pay">

                            ${buildCard()}

                            <div class="co-pay-main">

                                <h2 class="co-title">Review and pay</h2>
                                <p class="co-hint">Check your details, then pay securely on Yoco's payment page. You will be brought back here afterwards.</p>

                                <div class="co-review" id="co-review"></div>

                                <div class="co-amount">
                                    <span>Payment amount</span>
                                    <strong id="co-amount"></strong>
                                </div>

                                <small class="co-error" id="co-pay-error"></small>

                                <button type="button" class="co-btn co-btn-pay" id="co-pay-button" data-action="pay"></button>

                                <div class="co-secure">
                                    <span>🔒 Card payments are handled by Yoco. We never see or store your card details.</span>
                                </div>

                                <div class="co-actions">
                                    <button type="button" class="co-btn co-btn-ghost co-btn-icon" data-action="to-shipping" aria-label="Back"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg></button>
                                </div>

                            </div>

                            <!-- Shown while we send you to Yoco, confirm your payment, or when something goes wrong -->
                            <div class="co-status" id="co-status" aria-live="polite">
                                <div id="co-status-icon"></div>
                                <h3 class="co-status-title" id="co-status-title"></h3>
                                <p class="co-status-text" id="co-status-text"></p>

                                <div class="co-result-actions">
                                    <button type="button" class="co-btn co-btn-primary" id="co-done" data-action="done" hidden>
                                        Back to shop
                                    </button>
                                    <button type="button" class="co-btn co-btn-ghost" id="co-track" data-action="track" hidden>
                                        Track order
                                    </button>
                                    <button type="button" class="co-btn co-btn-primary" id="co-retry" data-action="retry" hidden>
                                        Try again
                                    </button>
                                    <button type="button" class="co-btn co-btn-primary" id="co-recheck" data-action="recheck" hidden>
                                        Check again
                                    </button>
                                </div>
                            </div>

                        </div>

                    </section>

                </div>
            </div>
        `;
    }

    function renderTotals() {

        const totals = calculateTotals();
        let shipping;

        if (totals.subtotal > 0 && !totals.known) {
            shipping = 'Choose province';
        }
        else if (totals.shipping === 0 && totals.subtotal > 0) {
            shipping = 'Free';
        }
        else {
            shipping = formatMoney(totals.shipping);
        }

        el('co-totals').innerHTML = `
            <div class="co-totals-row">
                <span>Subtotal</span>
                <span>${formatMoney(totals.subtotal)}</span>
            </div>

            <div class="co-totals-row">
                <span>Shipping</span>
                <span>${shipping}</span>
            </div>

            <div class="co-totals-row is-total">
                <span>Total</span>
                <span>${formatMoney(totals.total)}</span>
            </div>
        `;

        el('co-amount').textContent     = formatMoney(totals.total);
        el('co-pay-button').textContent = 'Pay ' + formatMoney(totals.total) + ' with Yoco';

        el('co-deliver-province').value = state.province;

        let hint = 'Check your items, then continue to shipping.';

        if (totals.subtotal > 0) {
            if (!totals.known) {
                hint = 'Choose where we are delivering to see your total.';
            }
            else if (state.province === SETTINGS.freeProvince) {
                hint = 'Free delivery to Gauteng.';
            }
            else {
                hint = 'Delivery outside Gauteng is ' + formatMoney(SETTINGS.shippingFee) + '.';
            }
        }

        el('co-bag-hint').textContent = hint;
    }

    function renderBag() {

        const list       = el('co-items');
        const nextButton = el('co-to-shipping');

        if (state.cart.length === 0) {
            list.innerHTML     = '<li class="co-empty">Your bag is empty.</li>';
            nextButton.disabled = true;
            renderTotals();
            return;
        }

        nextButton.disabled = !state.province;

        list.innerHTML = state.cart.map(function (item) {

            return `
                <li class="co-item">

                    <div>
                        <div class="co-item-name">${escapeHtml(item.name)}</div>
                        <div class="co-item-price">${formatMoney(item.price)} each</div>
                    </div>

                    <div class="co-qty">
                        <button type="button" data-action="minus" data-id="${escapeHtml(item.id)}" aria-label="Remove one">−</button>
                        <span>${item.qty}</span>
                        <button type="button" data-action="plus" data-id="${escapeHtml(item.id)}" aria-label="Add one">+</button>
                    </div>

                    <button type="button" class="co-remove" data-action="remove" data-id="${escapeHtml(item.id)}">
                        Remove
                    </button>

                </li>
            `;
        }).join('');

        renderTotals();
    }

    function goToStep(number) {

        state.step = number;
        el('co-overlay').dataset.step = number;

        document.querySelectorAll('.co-panel').forEach(function (panel) {
            panel.hidden = Number(panel.dataset.step) !== number;
        });

        document.querySelectorAll('.co-step').forEach(function (step) {
            const stepNumber = Number(step.dataset.step);

            step.classList.toggle('is-active', stepNumber === number);
            step.classList.toggle('is-done',   stepNumber < number);
        });

        if (number === 1) {
            renderBag();
        }

        if (number === 2) {
            el('co-province').value    = state.province;
            el('co-province').disabled = true;   // chosen on the bag page, so the total cannot change here
        }

        if (number === 3) {
            renderTotals();
            resetPaymentView();
        }

        el('co-overlay').scrollTop = 0;
    }

    function openCheckout() {

        el('co-overlay').classList.add('is-open');
        document.body.style.overflow = 'hidden';

        goToStep(1);
        syncToVisualViewport();
    }

    function closeCheckout() {

        // Never close while a payment is being processed
        if (state.isPaying) {
            return;
        }

        el('co-overlay').classList.remove('is-open');
        document.body.style.overflow = '';
        syncToVisualViewport();
    }


    /* ======================================================
       7. FORM CHECKS
       ====================================================== */

    function setError(inputId, message) {

        const input   = el(inputId);
        const wrapper = input.closest('.co-field');
        const text    = el(inputId + '-error');

        wrapper.classList.toggle('has-error', message !== '');
        text.textContent = message;
    }

    function runChecks(checks) {

        let firstBad = null;

        checks.forEach(function (check) {

            const value = el(check.id).value;
            const ok    = check.test(value);

            setError(check.id, ok ? '' : check.message);

            if (!ok && !firstBad) {
                firstBad = check.id;
            }
        });

        if (firstBad) {
            el(firstBad).focus();
            return false;
        }

        return true;
    }

    function validateShipping() {

        return runChecks([

            {
                id:      'co-name',
                test:    function (v) { return v.trim().length >= 3; },
                message: 'Enter your full name'
            },
            {
                id:      'co-email',
                test:    function (v) { return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim()); },
                message: 'Enter a valid email address'
            },
            {
                id:      'co-phone',
                test:    function (v) { return v.replace(/\D/g, '').length >= 9; },
                message: 'Enter a valid phone number'
            },
            {
                id:      'co-street',
                test:    function (v) { return v.trim().length >= 5; },
                message: 'Enter your street address'
            },
            {
                id:      'co-city',
                test:    function (v) { return v.trim().length >= 2; },
                message: 'Enter your city or town'
            },
            {
                id:      'co-postal',
                test:    function (v) { return /^\d{4}$/.test(v.trim()); },
                message: 'Enter a 4-digit postal code'
            },
            {
                id:      'co-province',
                test:    function (v) { return v !== ''; },
                message: 'Choose a province'
            }

        ]);
    }


    /* ======================================================
       8. PAYING WITH YOCO
       The customer pays on Yoco's own secure page, so card details never
       touch this website. Our server (a Supabase Edge Function) works out
       the price, asks Yoco for a payment page, and later gets a webhook from
       Yoco saying the payment worked. Only then is the order created.
       ====================================================== */

    function loadScript(src) {

        return new Promise(function (resolve, reject) {
            const s = document.createElement('script');
            s.src     = src;
            s.onload  = resolve;
            s.onerror = reject;
            document.head.appendChild(s);
        });
    }


    // Loads db.js the first time it is needed
    function loadDb() {

        if (window.pkdb) {
            return Promise.resolve();
        }

        return loadScript('db.js?v=%VER%')
            .then(function () {
                if (!window.pkdb) {
                    throw new Error('The order service did not load');
                }
            });
    }

    function wait(ms) {
        return new Promise(function (resolve) { setTimeout(resolve, ms); });
    }

    const SPINNER = '<div class="co-spinner"></div>';

    const CHECK_ICON = `
        <svg class="co-check" viewBox="0 0 56 56" aria-hidden="true">
            <circle cx="28" cy="28" r="25"></circle>
            <path d="M16 29 L25 38 L41 20"></path>
        </svg>
    `;

    // The reference of the payment we are confirming (used by "Check again")
    let checkingRef = '';

    function setStatus(iconHtml, title, text) {

        el('co-status-icon').innerHTML    = iconHtml;
        el('co-status-title').textContent = title;
        el('co-status-text').textContent  = text;
    }

    function showButtons(ids) {

        ['co-done', 'co-track', 'co-retry', 'co-recheck'].forEach(function (id) {
            el(id).hidden = ids.indexOf(id) === -1;
        });
    }

    function showStatusScreen() {
        el('co-pay').classList.add('is-result');
    }

    function renderReview() {

        const s   = state.shipping || {};
        const box = el('co-review');

        if (!s.name) {
            box.innerHTML = '';
            return;
        }

        box.innerHTML = `
            <div class="co-review-row">
                <span>Deliver to</span>
                <span>${escapeHtml(s.name)}<br>${escapeHtml(s.street)}<br>${escapeHtml(s.city)}, ${escapeHtml(s.postal)}<br>${escapeHtml(s.province)}</span>
            </div>
            <div class="co-review-row">
                <span>Contact</span>
                <span>${escapeHtml(s.email)}<br>${escapeHtml(s.phone)}</span>
            </div>
        `;
    }

    // Shows the order total and the customer's name on the card picture
    function updateCardFace(paidTotal) {

        const total = (typeof paidTotal === 'number') ? paidTotal : calculateTotals().total;
        const s     = state.shipping || {};

        el('co-face-total').textContent    = total > 0 ? formatMoney(total) : '•••• •••• •••• ••••';
        el('co-face-name').textContent     = (s.name || '').toUpperCase() || '—';
        el('co-face-province').textContent = s.province || state.province || '—';
    }

    // Red pulse while we work, green glow when the payment is confirmed
    function setCardState(name) {

        const card = el('co-card');

        card.classList.remove('is-processing', 'is-success');

        if (name) {
            card.classList.add(name);
        }
    }

    function resetPaymentView() {

        el('co-pay').classList.remove('is-result');
        showButtons([]);
        setCardState('');

        el('co-pay-error').textContent = '';
        el('co-pay-button').disabled   = false;

        renderReview();
        updateCardFace();
    }

    // What the server needs to price the order (it never trusts prices from this page)
    function itemsForServer() {

        return state.cart.map(function (item) {
            return {
                category: item.category || String(item.id).split('-')[0],
                name:     item.productName || item.name,
                size:     item.size || '',
                colour:   item.colour || '',
                qty:      item.qty
            };
        });
    }

    function rememberPayment(ref) {
        try {
            localStorage.setItem(SETTINGS.pendingKey, JSON.stringify({ ref: ref, at: Date.now() }));
        } catch (e) { }
    }

    function forgetPayment() {
        try {
            localStorage.removeItem(SETTINGS.pendingKey);
        } catch (e) { }
    }

    function showSuccess(orderNumber, total) {

        state.isPaying = false;
        lastOrderNumber = orderNumber;

        showStatusScreen();
        updateCardFace(total);
        setCardState('is-success');

        setStatus(
            CHECK_ICON,
            'Payment Successful!',
            'Order ' + orderNumber + ' for ' + formatMoney(total) + '. Keep your order number, you can use it to track your order.'
        );

        showButtons(['co-done', 'co-track']);
        el('co-done').focus();

        // The order is paid, so empty the bag
        state.cart     = [];
        state.shipping = {};
        saveCart();
        updateBagLabel();
        forgetPayment();
    }

    function showProblem(title, text, buttons) {

        state.isPaying = false;

        showStatusScreen();
        setCardState('');
        setStatus('', title, text);
        showButtons(buttons);
    }

    function showFailure(error, headline) {

        // The reason in brackets helps us fix problems; it can be removed later
        const reason = error ? (error.code || error.message || '') : '';

        if (error && window.console) {
            console.error('Payment problem:', error);
        }

        showProblem(
            headline,
            'Your bag is still saved. Please try again.' + (reason ? ' (' + String(reason).slice(0, 120) + ')' : ''),
            ['co-retry', 'co-done']
        );
    }

    // Step 1: ask the server for a Yoco payment page, then send the customer there
    async function startPayment() {

        if (state.isPaying) {
            return;
        }

        const totals = calculateTotals();

        if (state.cart.length === 0 || !totals.known || !state.shipping.name) {
            return;
        }

        state.isPaying = true;
        el('co-pay-button').disabled   = true;
        el('co-pay-error').textContent = '';

        showStatusScreen();
        setCardState('is-processing');
        setStatus(SPINNER, 'Taking you to Yoco...', 'Please keep this window open.');
        showButtons([]);

        try {
            await loadDb();

            const result = await window.pkdb.startCheckout(state.shipping, itemsForServer());

            if (!result || !/^https:\/\//.test(result.redirectUrl || '')) {
                throw new Error('No payment link was returned');
            }

            rememberPayment(result.ref);

            // isPaying stays true so the window cannot be closed while we leave the page
            window.pirara.goTo(result.redirectUrl);
        }
        catch (error) {
            showFailure(error, 'We could not start your payment');
        }
    }

    // Step 2: back from Yoco. Ask our server (not the web address) whether the payment worked.
    async function confirmPayment(ref, expectFailure) {

        state.isPaying = true;
        checkingRef    = ref;

        showStatusScreen();
        setCardState('is-processing');
        setStatus(SPINNER, 'Confirming your payment...', 'This only takes a few seconds. Please keep this window open.');
        showButtons([]);

        try {
            await loadDb();
        }
        catch (error) {
            showFailure(error, 'We could not check your payment');
            return;
        }

        // Yoco tells our server about the payment a moment after the customer comes back, so ask a few times
        const tries = expectFailure ? 3 : 20;
        let last    = null;

        for (let i = 0; i < tries; i++) {

            try {
                last = await window.pkdb.checkoutStatus(ref);
            }
            catch (error) {
                last = null;
            }

            if (last && last.status === 'paid' && last.orderNumber) {
                showSuccess(last.orderNumber, (last.totalCents || 0) / 100);
                return;
            }

            if (i < tries - 1) {
                await wait(2000);
            }
        }

        if (expectFailure || (last && last.status === 'failed')) {
            showProblem(
                'Payment did not go through',
                'Yoco could not complete the payment. Please try again, or use a different card. Your bag is still saved.',
                ['co-retry', 'co-done']
            );
            return;
        }

        if (last && last.status === 'processing') {
            showProblem(
                'We got your payment',
                'We are still setting up your order. Please do not pay again. Message us on WhatsApp with your name and we will sort it out.',
                ['co-recheck', 'co-done']
            );
            return;
        }

        showProblem(
            'Still confirming your payment',
            'We have not heard back from Yoco yet. If the money left your account, please do not pay again. Your order will appear shortly: tap Check again in a minute.',
            ['co-recheck', 'co-done']
        );
    }

    function showCancelled() {

        showProblem(
            'Payment cancelled',
            'No payment was taken. Your bag is still saved.',
            ['co-retry', 'co-done']
        );
    }

    // The order number of the order that was just placed (used by "Track order")
    let lastOrderNumber = '';

    function copyText(text) {

        // Modern browsers
        if (navigator.clipboard && navigator.clipboard.writeText) {
            return navigator.clipboard.writeText(text);
        }

        // Older browsers: copy from a temporary box
        return new Promise(function (resolve, reject) {
            const box = document.createElement('textarea');
            box.value = text;
            box.setAttribute('readonly', '');
            box.style.position = 'fixed';
            box.style.opacity = '0';
            document.body.appendChild(box);
            box.select();
            try {
                document.execCommand('copy') ? resolve() : reject();
            } catch (e) {
                reject(e);
            }
            document.body.removeChild(box);
        });
    }

    function trackOrder() {

        const number = lastOrderNumber;
        const button = el('co-track');

        if (!number) {
            return;
        }

        function go() {
            window.pirara.goTo('track.html?order=' + encodeURIComponent(number));
        }

        button.disabled = true;

        copyText(number).then(function () {
            button.textContent = 'Copied ✓';
            setTimeout(go, 700);
        }).catch(go);   // if copying is blocked, still go to the tracking page
    }

    // Does the web address say we have just come back from Yoco?
    function readReturn() {

        const params = new URLSearchParams(window.location.search);
        const ref    = params.get(SETTINGS.returnParam);

        if (!ref || !/^[0-9a-f-]{36}$/i.test(ref)) {
            return null;
        }

        const result = params.get('r') || '';

        // Tidy the address bar so refreshing the page does not repeat this
        params.delete(SETTINGS.returnParam);
        params.delete('r');

        const rest = params.toString();

        if (window.history && window.history.replaceState) {
            window.history.replaceState(null, '', window.location.pathname + (rest ? '?' + rest : '') + window.location.hash);
        }

        return { ref: ref, result: result };
    }

    function handleReturn(info) {

        openCheckout();
        goToStep(3);

        if (info.result === 'cancel') {
            showCancelled();
            return;
        }

        confirmPayment(info.ref, info.result === 'fail');
    }

    // The customer paid but never came back (closed the tab): show their order next time they visit
    function checkPendingPayment() {

        let saved = null;

        try {
            saved = JSON.parse(localStorage.getItem(SETTINGS.pendingKey));
        } catch (e) { }

        if (!saved || !saved.ref) {
            return;
        }

        if (Date.now() - saved.at > 6 * 60 * 60 * 1000) {
            forgetPayment();
            return;
        }

        loadDb()
            .then(function () { return window.pkdb.checkoutStatus(saved.ref); })
            .then(function (result) {

                if (result && result.status === 'paid' && result.orderNumber) {
                    openCheckout();
                    goToStep(3);
                    showSuccess(result.orderNumber, (result.totalCents || 0) / 100);
                }
            })
            .catch(function () { });
    }

    function handleShipping(event) {

        event.preventDefault();

        if (!validateShipping()) {
            return;
        }

        state.shipping = {
            name:     el('co-name').value.trim(),
            email:    el('co-email').value.trim(),
            phone:    el('co-phone').value.trim(),
            street:   el('co-street').value.trim(),
            city:     el('co-city').value.trim(),
            postal:   el('co-postal').value.trim(),
            province: el('co-province').value
        };

        goToStep(3);
    }

    function handleClick(event) {

        const overlay = el('co-overlay');

        
        if (event.target === overlay) {
            closeCheckout();
            return;
        }

        const button = event.target.closest('[data-action]');

        if (!button) {
            return;
        }

        const action = button.dataset.action;
        const id     = button.dataset.id;

        if (action === 'close')       closeCheckout();
        if (action === 'to-bag')      goToStep(1);
        if (action === 'to-shipping') goToStep(2);
        if (action === 'plus')        changeQuantity(id, 1);
        if (action === 'minus')       changeQuantity(id, -1);
        if (action === 'remove')      removeItem(id);
        if (action === 'track')       trackOrder();
        if (action === 'pay')         startPayment();

        if (action === 'retry') {
            // after coming back from Yoco the shipping details are gone, so ask for them again
            goToStep(state.shipping && state.shipping.name ? 3 : 2);
        }

        if (action === 'recheck') {
            confirmPayment(checkingRef, false);
        }

        if (action === 'done') {
            closeCheckout();
            goToStep(1);
        }
    }

    function handleKey(event) {

        if (event.key === 'Escape' && el('co-overlay').classList.contains('is-open')) {
            closeCheckout();
        }
    }

    function start() {

        state.cart     = loadCart();
        state.province = loadProvince();

        document.body.insertAdjacentHTML('beforeend', buildCheckout());

        el('co-overlay').addEventListener('click', handleClick);
        el('co-shipping-form').addEventListener('submit', handleShipping);

        el('co-deliver-province').addEventListener('change', function (event) {
            state.province = event.target.value;
            saveProvince();
            renderBag();
        });

        document.addEventListener('keydown', handleKey);

        updateBagLabel();

        // Using the browser's Back button from Yoco's page can show this page as it was: unfreeze it
        window.addEventListener('pageshow', function (event) {
            if (event.persisted && state.isPaying) {
                state.isPaying = false;
                resetPaymentView();
            }
        });

       
        const bagButton = el('bag');

        if (bagButton) {
            bagButton.addEventListener('click', openCheckout);
        }

       
        const addButton = el('add');

        if (addButton) {
            addButton.addEventListener('click', addToCart);
        }

        // Back from Yoco? Confirm the payment. Otherwise see if an earlier payment finished.
        const back = readReturn();

        if (back) {
            handleReturn(back);
        }
        else {
            checkPendingPayment();
        }
    }

    function syncToVisualViewport() {

        const vv = window.visualViewport;
        const overlay = el('co-overlay');

        if (!vv || !overlay) {
            return;
        }

        // visible height (shrinks when the keyboard opens): the card uses it to size itself
        overlay.style.setProperty('--co-vh', vv.height + 'px');
        overlay.classList.toggle('is-short', vv.height < 560);

        if (!overlay.classList.contains('is-open')) {
            overlay.style.top = '';
            overlay.style.bottom = '';
            overlay.style.height = '';
            return;
        }

        // iOS pans the page when the keyboard opens; pull it back
        if (window.scrollX || window.scrollY) {
            window.scrollTo(0, 0);
        }

        overlay.style.bottom = 'auto';
        overlay.style.top = vv.offsetTop + 'px';
        overlay.style.height = vv.height + 'px';
    }

    if (window.visualViewport) {
        window.visualViewport.addEventListener('resize', syncToVisualViewport);
        window.visualViewport.addEventListener('scroll', syncToVisualViewport);
    }

    // lets product.html add an item: window.pirara.addToBag({ id, name, price })
    window.pirara = {
        addToBag: addToCart,
        goTo:     function (url) { window.location.assign(url); }
    };

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', start);
    }
    else {
        start();
    }

})();