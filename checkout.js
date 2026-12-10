(function () {

    'use strict';

    const SETTINGS = {

        currency:         'R',
        shippingFee:      80,      
        freeProvince:     'Gauteng',   // delivery is free in this province only
        demoMode:         false,    
        processingMs:     2800,    
        storageKey:       'pirara-bag',
        saveOrders:       true     // saves orders in Supabase (see db.js)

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

    function buildCard() {

        return `
            <div class="co-scene">
                <div class="co-card" id="co-card">

                    <div class="co-face co-face-front">

                        <div class="co-card-top">
                            <div class="co-chip"></div>
                            <div class="co-card-tier">PLATINUM</div>
                        </div>

                        <div class="co-card-number" id="co-face-number">•••• •••• •••• ••••</div>

                        <div class="co-card-bottom">
                            <div>
                                <div class="co-card-label">CARDHOLDER NAME</div>
                                <div class="co-card-value" id="co-face-name">YOUR NAME</div>
                            </div>

                            <div>
                                <div class="co-card-label">EXPIRES</div>
                                <div class="co-card-value" id="co-face-expiry">MM/YY</div>
                            </div>

                            <div class="co-card-brand" id="co-face-brand">VISA</div>
                        </div>

                    </div>

                    <div class="co-face co-face-back">
                        <div class="co-stripe"></div>
                        <div class="co-signature" id="co-face-cvv">•••</div>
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

        const demoNote = SETTINGS.demoMode
            ? `<p class="co-demo-note">
                   Demo mode: no money is taken${SETTINGS.saveOrders ? ', but your order details are saved so we can test tracking' : ' and nothing is saved or sent'}.
                   Please do not type real card details.
               </p>`
            : '';

        // Only claim "secure" once a real payment gateway is connected
        const secureNote = SETTINGS.demoMode
            ? ''
            : `<div class="co-secure">
                   <span>🔒 Secure checkout</span>
               </div>`;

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


                    <!-- Step 3: payment -->
                    <section class="co-panel" id="co-panel-3" data-step="3" hidden>

                        ${demoNote}

                        <div class="co-pay-layout" id="co-pay-layout">

                            <!-- Left: the animated card and the result message -->
                            <div class="co-card-col">

                                ${buildCard()}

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
                                    </div>
                                </div>

                            </div>

                            <!-- Right: the payment form -->
                            <div class="co-form-col">

                                <h2 class="co-title">Payment details</h2>
                                <p class="co-hint">Enter your card information to complete the transaction.</p>

                                <form id="co-payment-form" novalidate>

                                    <div class="co-form">

                                        <div class="co-field is-wide">
                                            <label for="co-card-name">Cardholder name</label>
                                            <input id="co-card-name" type="text" autocomplete="cc-name">
                                            <small class="co-error" id="co-card-name-error"></small>
                                        </div>

                                        <div class="co-field is-wide">
                                            <label for="co-card-number">Card number</label>
                                            <input id="co-card-number" type="text" inputmode="numeric" autocomplete="cc-number" placeholder="0000 0000 0000 0000">
                                            <small class="co-error" id="co-card-number-error"></small>
                                        </div>

                                        <div class="co-field">
                                            <label for="co-card-expiry">Expiry date</label>
                                            <input id="co-card-expiry" type="text" inputmode="numeric" autocomplete="cc-exp" placeholder="MM/YY" maxlength="5">
                                            <small class="co-error" id="co-card-expiry-error"></small>
                                        </div>

                                        <div class="co-field">
                                            <label for="co-card-cvv">CVV / CVC</label>
                                            <input id="co-card-cvv" type="password" inputmode="numeric" autocomplete="cc-csc" placeholder="•••" maxlength="4">
                                            <small class="co-error" id="co-card-cvv-error"></small>
                                        </div>

                                    </div>

                                    <div class="co-amount">
                                        <span>Payment amount</span>
                                        <strong id="co-amount"></strong>
                                    </div>

                                    <small class="co-error" id="co-pay-error"></small>

                                    <button type="submit" class="co-btn co-btn-pay" id="co-pay-button"></button>

                                    ${secureNote}

                                </form>

                                <div class="co-actions">
                                    <button type="button" class="co-btn co-btn-ghost co-btn-icon" data-action="to-shipping" aria-label="Back"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg></button>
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
        el('co-pay-button').textContent = 'Pay ' + formatMoney(totals.total) + ' now';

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

    function expiryIsValid(value) {

        const match = /^(0[1-9]|1[0-2])\/(\d{2})$/.exec(value);

        if (!match) {
            return false;
        }

        const month = Number(match[1]);
        const year  = 2000 + Number(match[2]);

        // A card works until the END of its expiry month
        const endOfMonth = new Date(year, month, 0, 23, 59, 59);

        return endOfMonth >= new Date();
    }

    function validatePayment() {

        return runChecks([

            {
                id:      'co-card-name',
                test:    function (v) { return v.trim().length >= 3; },
                message: 'Enter the name on the card'
            },
            {
                id:      'co-card-number',
                test:    function (v) {
                    const digits = v.replace(/\D/g, '');
                    return digits.length >= 13 && digits.length <= 19;
                },
                message: 'Enter a valid card number'
            },
            {
                id:      'co-card-expiry',
                test:    expiryIsValid,
                message: 'Use a future date like 12/28'
            },
            {
                id:      'co-card-cvv',
                test:    function (v) { return /^\d{3,4}$/.test(v); },
                message: '3 or 4 digits'
            }

        ]);
    }


    /* ======================================================
       8. THE LIVE CARD (typing updates the card picture)
       ====================================================== */

    function detectBrand(digits) {

        if (/^4/.test(digits))                return 'VISA';
        if (/^(5[1-5]|2[2-7])/.test(digits))  return 'MASTERCARD';
        if (/^3[47]/.test(digits))            return 'AMEX';

        return 'CARD';
    }

    function formatCardNumber(raw) {

        const digits = raw.replace(/\D/g, '').slice(0, 19);

        return digits.replace(/(.{4})/g, '$1 ').trim();
    }

    function formatExpiry(raw) {

        const digits = raw.replace(/\D/g, '').slice(0, 4);

        if (digits.length < 3) {
            return digits;
        }

        return digits.slice(0, 2) + '/' + digits.slice(2);
    }

    function updateCardFace() {

        const digits = el('co-card-number').value.replace(/\D/g, '');
        const name   = el('co-card-name').value.trim();
        const expiry = el('co-card-expiry').value;
        const cvv    = el('co-card-cvv').value;

        // Number: show typed digits, fill the rest with dots
        const chars = digits.split('');

        while (chars.length < 16) {
            chars.push('•');
        }

        el('co-face-number').textContent = chars.join('').replace(/(.{4})/g, '$1 ').trim();
        el('co-face-name').textContent   = name !== '' ? name : 'YOUR NAME';
        el('co-face-expiry').textContent = expiry !== '' ? expiry : 'MM/YY';
        el('co-face-brand').textContent  = detectBrand(digits);
        el('co-face-cvv').textContent    = cvv !== '' ? cvv : '•••';
    }

    function flipCard(showBack) {

        el('co-card').classList.toggle('is-flipped', showBack);
    }

    function connectPaymentInputs() {

        const numberInput = el('co-card-number');
        const expiryInput = el('co-card-expiry');
        const cvvInput    = el('co-card-cvv');
        const nameInput   = el('co-card-name');

        numberInput.addEventListener('input', function () {
            numberInput.value = formatCardNumber(numberInput.value);
            updateCardFace();
        });

        expiryInput.addEventListener('input', function () {
            expiryInput.value = formatExpiry(expiryInput.value);
            updateCardFace();
        });

        cvvInput.addEventListener('input', function () {
            cvvInput.value = cvvInput.value.replace(/\D/g, '').slice(0, 4);
            updateCardFace();
        });

        nameInput.addEventListener('input', updateCardFace);

        // Turn the card over while the CVV box is selected
        cvvInput.addEventListener('focus', function () { flipCard(true);  });
        cvvInput.addEventListener('blur',  function () { flipCard(false); });
    }


    /* ======================================================
       9. PAYING (processing animation, then success)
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

    // Loads Supabase and db.js only when an order is actually being saved
    function loadDb() {

        if (window.pkdb) {
            return Promise.resolve();
        }

        return loadScript('db.js?v=20261210b')
            .then(function () {
                if (!window.pkdb) {
                    throw new Error('The order service did not load');
                }
            });
    }

    function processPayment(order) {

        /*
            DEMO ONLY.
            This pretends to process a payment and always succeeds.

            To take real payments, replace this function with your gateway,
            for example redirect to a PayFast / Yoco / Ozow hosted payment page
            using order.total and order.shipping. Do not send card numbers
            from this page.
        */

        // Save the order in Supabase (prices are re-checked on the server)
        if (SETTINGS.saveOrders) {

            return loadDb()
                .then(function () {

                    const items = order.items.map(function (item) {
                        return {
                            category: item.category || String(item.id).split('-')[0],
                            name:     item.productName || item.name,
                            size:     item.size || '',
                            colour:   item.colour || '',
                            qty:      item.qty
                        };
                    });

                    return window.pkdb.placeOrder(order.shipping, items);
                })
                .then(function (orderNumber) {
                    return { orderNumber: orderNumber };
                });
        }

        return new Promise(function (resolve) {

            setTimeout(function () {
                resolve({
                    orderNumber: 'PK-' + Math.floor(100000 + Math.random() * 900000)
                });
            }, SETTINGS.processingMs);
        });
    }

    function setStatus(iconHtml, title, text) {

        el('co-status-icon').innerHTML    = iconHtml;
        el('co-status-title').textContent = title;
        el('co-status-text').textContent  = text;
    }

    function resetPaymentView() {

        const card = el('co-card');

        el('co-pay-layout').classList.remove('is-result');
        card.classList.remove('is-processing', 'is-success', 'is-flipped');

        el('co-done').hidden = true;
        el('co-track').hidden = true;
        el('co-pay-error').textContent = '';
        el('co-pay-button').disabled   = false;

        // Make the card picture match whatever is in the form right now
        updateCardFace();
    }

    function clearPaymentForm() {

        // Clears what was typed. The card picture keeps showing the details
        // until the customer leaves this screen (see resetPaymentView).
        ['co-card-name', 'co-card-number', 'co-card-expiry', 'co-card-cvv'].forEach(function (id) {
            el(id).value = '';
            setError(id, '');
        });
    }

    function showProcessing() {

        const card = el('co-card');

        el('co-pay-layout').classList.add('is-result');

        card.classList.remove('is-flipped', 'is-success');
        card.classList.add('is-processing');

        setStatus(
            '<div class="co-spinner"></div>',
            'Processing Secure Transaction...',
            'Please keep this window open.'
        );

        el('co-done').hidden = true;
        el('co-track').hidden = true;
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
            window.location.href = 'track.html?order=' + encodeURIComponent(number);
        }

        button.disabled = true;

        copyText(number).then(function () {
            button.textContent = 'Copied ✓';
            setTimeout(go, 700);
        }).catch(go);   // if copying is blocked, still go to the tracking page
    }

    function showSuccess(result, total) {

        const card = el('co-card');

        card.classList.remove('is-processing');
        card.classList.add('is-success');

        const checkIcon = `
            <svg class="co-check" viewBox="0 0 56 56" aria-hidden="true">
                <circle cx="28" cy="28" r="25"></circle>
                <path d="M16 29 L25 38 L41 20"></path>
            </svg>
        `;

        let message = 'Order ' + result.orderNumber + ' for ' + formatMoney(total) + '.';

        if (SETTINGS.demoMode) {
            message += ' This was a demo, so no payment was taken.';
        }

        setStatus(checkIcon, 'Payment Successful!', message);

        el('co-done').hidden = false;
        el('co-track').hidden = false;
        lastOrderNumber = result.orderNumber;
        el('co-done').focus();

        // The order is done, so empty the bag
        state.cart = [];
        saveCart();
        updateBagLabel();

        clearPaymentForm();
    }

    function showFailure(error) {

        el('co-pay-layout').classList.remove('is-result');
        el('co-card').classList.remove('is-processing');
        el('co-pay-button').disabled = false;

        // The reason in brackets helps us fix problems; it can be removed later
        const reason = error ? (error.code || error.message || '') : '';

        if (error && window.console) {
            console.error('Order could not be saved:', error);
        }

        el('co-pay-error').textContent = 'Something went wrong. Please try again.' +
            (reason ? ' (' + String(reason).slice(0, 120) + ')' : '');
    }

    async function handlePayment(event) {

        event.preventDefault();

        if (state.isPaying || !validatePayment()) {
            return;
        }

        const totals = calculateTotals();

        state.isPaying = true;
        el('co-pay-button').disabled = true;

        showProcessing();

        try {
            const result = await processPayment({
                total:    totals.total,
                items:    state.cart,
                shipping: state.shipping
            });

            showSuccess(result, totals.total);
        }
        catch (error) {
            showFailure(error);
        }

        state.isPaying = false;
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
        el('co-payment-form').addEventListener('submit', handlePayment);

        el('co-deliver-province').addEventListener('change', function (event) {
            state.province = event.target.value;
            saveProvince();
            renderBag();
        });

        document.addEventListener('keydown', handleKey);

        connectPaymentInputs();
        updateCardFace();
        updateBagLabel();

       
        const bagButton = el('bag');

        if (bagButton) {
            bagButton.addEventListener('click', openCheckout);
        }

       
        const addButton = el('add');

        if (addButton) {
            addButton.addEventListener('click', addToCart);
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
    window.pirara = { addToBag: addToCart };

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', start);
    }
    else {
        start();
    }

})();
