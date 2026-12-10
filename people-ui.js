// Draws the "Worn by" strip on the home page and the person page. Edit people.js, not this file.
(function () {
    const list = (typeof PEOPLE !== 'undefined') ? PEOPLE : [];

    function make(tag, cls, text) {
        const e = document.createElement(tag);
        if (cls) e.className = cls;
        if (text) e.textContent = text;
        return e;
    }

    // a photo box: shows the picture, or "Photo coming soon" if it is missing
    function photoBox(src, alt) {
        const box = make('div', 'pp-photo');
        box.appendChild(make('span', 'pp-ph', 'Photo coming soon'));
        if (src) {
            const img = document.createElement('img');
            img.alt = alt || '';
            img.loading = 'lazy';
            img.onerror = function () { img.remove(); };
            img.src = src;
            box.appendChild(img);
        }
        return box;
    }

    // ---------- home page: 3D ring ----------
    function silhouette(label) {
        const d = make('div', 'pr-sil');
        d.innerHTML = '<svg viewBox="0 0 120 320" aria-hidden="true"><circle cx="60" cy="44" r="27"/><rect x="22" y="78" width="76" height="118" rx="26"/><rect x="33" y="170" width="25" height="148" rx="10"/><rect x="62" y="170" width="25" height="148" rx="10"/></svg>';
        d.appendChild(make('span', '', label || 'Photo coming soon'));
        return d;
    }

    const ringBox = document.getElementById('people-ring');
    if (ringBox) {
        const section = document.getElementById('people');
        if (!list.length) { if (section) section.hidden = true; }
        else {
            const stage = ringBox.querySelector('.ring-stage');
            const capLink = ringBox.querySelector('.ring-link');
            const reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

            // with only a few people, repeat them round the ring so it always looks full
            const reps = Math.max(1, Math.ceil(8 / list.length));
            const slots = [];
            for (let r = 0; r < reps; r++) list.forEach(function (p) { slots.push(p); });
            const S = slots.length, step = 2 * Math.PI / S;

            const items = slots.map(function (p, i) {
                const a = make('a', 'pr-item');
                a.href = 'person.html?p=' + encodeURIComponent(p.id);
                a.dataset.i = i;
                a.draggable = false;
                a.setAttribute('aria-label', 'Get inspired - see what they are wearing');
                if (i >= list.length) { a.tabIndex = -1; a.setAttribute('aria-hidden', 'true'); }
                if (p.photo) {
                    const img = document.createElement('img');
                    img.alt = 'Wearing Pirara';
                    img.draggable = false;
                    img.onerror = function () { img.replaceWith(silhouette()); };
                    img.src = p.photo;
                    a.appendChild(img);
                } else a.appendChild(silhouette());
                stage.appendChild(a);
                return a;
            });

            let pos = 0, target = 0, dragging = false, lastActive = -1, visible = true, lastTouch = 0;
            const wrap = function (n) { return ((n % S) + S) % S; };
            const stamp = function () { lastTouch = performance.now(); };

            function setCaption(p) {
                capLink.href = 'person.html?p=' + encodeURIComponent(p.id);
            }

            // How the ring looks:
            //   desktop: 3 clear people (middle + one each side) and a faded one at each end
            //   mobile:  1 clear person and a faded one peeking in at each side
            // Change the numbers below to adjust. Each list is for distance 0, 1, 2, 3 from the middle.
            const LOOK = {
                desktop: { opacity: [1, 1, .28, 0], scale: [1, .82, .64, .5] },
                mobile: { opacity: [1, .32, 0, 0], scale: [1, .68, .5, .4] }
            };
            function pick(tbl, d) {
                if (d >= 3) return tbl[3];
                const i = Math.floor(d);
                return tbl[i] + (tbl[i + 1] - tbl[i]) * (d - i);
            }
            function isMobile() { return stage.clientWidth < 640; }
            function gapPx() { const w = stage.clientWidth; return isMobile() ? w * .56 : Math.min(w * .26, 360); }

            function layout() {
                const mob = isMobile(), look = mob ? LOOK.mobile : LOOK.desktop, gap = gapPx();
                items.forEach(function (a, i) {
                    let rel = wrap(i - pos);
                    if (rel > S / 2) rel -= S;
                    const d = Math.abs(rel);
                    const op = pick(look.opacity, d), sc = pick(look.scale, d);
                    const bl = mob ? d * .8 : Math.max(0, d - 1) * 1.6;
                    a.style.transform = 'translateX(calc(-50% + ' + (rel * gap).toFixed(1) + 'px)) scale(' + sc.toFixed(3) + ')';
                    a.style.opacity = op.toFixed(3);
                    a.style.filter = bl > .15 ? 'blur(' + bl.toFixed(2) + 'px)' : 'none';
                    a.style.zIndex = Math.round((3 - Math.min(d, 3)) * 30);
                    a.style.visibility = op < .02 ? 'hidden' : 'visible';
                });
                const act = wrap(Math.round(pos));
                if (act !== lastActive) {
                    lastActive = act;
                    setCaption(slots[act]);
                    items.forEach(function (a, i) { a.classList.toggle('is-front', i === act); });
                }
            }

            function tick() {
                if (!dragging) {
                    const d = target - pos;
                    pos = Math.abs(d) > .0005 ? pos + d * (reduce ? 1 : .14) : target;
                }
                if (visible) layout();
                requestAnimationFrame(tick);
            }

            function open(p) { location.href = 'person.html?p=' + encodeURIComponent(p.id); }
            function bringToFront(i) {
                let d = wrap(i - pos);
                if (d > S / 2) d -= S;
                target = Math.round(pos + d);
            }
            function per() { return gapPx(); }   // pixels of dragging per person

            let sx = 0, startPos = 0, moved = false, downItem = null, vx = 0, lastX = 0, lastT = 0;
            stage.addEventListener('pointerdown', function (e) {
                dragging = true; moved = false; stamp();
                sx = lastX = e.clientX; startPos = pos; vx = 0; lastT = performance.now();
                downItem = e.target.closest('.pr-item');
                try { stage.setPointerCapture(e.pointerId); } catch (_) { }
            });
            stage.addEventListener('pointermove', function (e) {
                if (!dragging) return;
                const dx = e.clientX - sx;
                if (Math.abs(dx) > 8) moved = true;
                if (!moved) return;
                const now = performance.now();
                vx = (e.clientX - lastX) / Math.max(1, now - lastT);
                lastX = e.clientX; lastT = now;
                pos = startPos - dx / per();
                target = pos;
                stamp();
            });
            function end(e) {
                if (!dragging) return;
                dragging = false; stamp();
                try { stage.releasePointerCapture(e.pointerId); } catch (_) { }
                if (e.type === 'pointercancel') { target = Math.round(pos); return; }
                if (!moved) {
                    if (downItem) {
                        const i = +downItem.dataset.i;
                        if (i === wrap(Math.round(pos))) open(slots[i]); else bringToFront(i);
                    } else target = Math.round(pos);
                } else {
                    const flick = Math.max(-3, Math.min(3, -vx * 180 / per()));
                    target = Math.round(pos + flick);
                }
            }
            stage.addEventListener('pointerup', end);
            stage.addEventListener('pointercancel', end);

            // the pointer code above handles taps; this handles the keyboard (Enter on a focused person)
            stage.addEventListener('click', function (e) {
                const a = e.target.closest('.pr-item');
                if (!a) return;
                e.preventDefault();
                if (e.detail === 0) {
                    const i = +a.dataset.i;
                    if (i === wrap(Math.round(pos))) open(slots[i]); else bringToFront(i);
                }
            });
            stage.addEventListener('keydown', function (e) {
                if (e.key === 'ArrowRight') { target = Math.round(pos) + 1; stamp(); e.preventDefault(); }
                if (e.key === 'ArrowLeft') { target = Math.round(pos) - 1; stamp(); e.preventDefault(); }
            });
            ringBox.querySelector('.ring-prev').onclick = function () { target = Math.round(pos) - 1; stamp(); };
            ringBox.querySelector('.ring-next').onclick = function () { target = Math.round(pos) + 1; stamp(); };

            // keeps turning by itself, and pauses while the visitor is playing with it
            if ('IntersectionObserver' in window) {
                new IntersectionObserver(function (en) { visible = en[0].isIntersecting; }).observe(stage);
            }
            if (!reduce) {
                setInterval(function () {
                    if (visible && !dragging && performance.now() - lastTouch > 5000) target = Math.round(pos) + 1;
                }, 3200);
            }
            addEventListener('resize', layout);
            layout();
            tick();
        }
    }


    // ---------- what you type in people.js -> products ----------
    // wearing can be a plain sentence, e.g.  'chomi tsa bahumi black, bucket hat, hoodie'
    // or a list of short texts, e.g.  ['chelete L', 'bucket hat'].
    // Spelling does not have to be perfect, and colour (black/white) and size (S/M/L/XL) are optional.
    function squash(s) { return String(s).toLowerCase().replace(/[^a-z0-9]+/g, ''); }

    function distance(a, b) {
        const d = [];
        for (let i = 0; i <= a.length; i++) { d[i] = [i]; }
        for (let j = 1; j <= b.length; j++) { d[0][j] = j; }
        for (let i = 1; i <= a.length; i++) {
            for (let j = 1; j <= b.length; j++) {
                d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
            }
        }
        return d[a.length][b.length];
    }

    function findTee(text) {
        const r = squash(text);
        if (!r || typeof TEES === 'undefined') return null;
        let best = null, bestScore = 0;
        TEES.forEach(function (t) {
            const n = squash(t.n || '');
            if (!n) return;
            let score;
            if (r.indexOf(n) > -1) score = 2 + n.length / 100;
            else if (r.length >= 4 && n.indexOf(r) > -1) score = 1.5;
            else score = 1 - distance(r, n) / Math.max(r.length, n.length);
            if (score > bestScore) { bestScore = score; best = t; }
        });
        return bestScore >= 0.6 ? best : null;
    }

    function readItem(text) {
        if (text && typeof text === 'object') return text;      // the older { tee: '...' } way still works
        let t = ' ' + String(text).toLowerCase().replace(/[()]/g, ' ') + ' ';
        if (/\b(sunglasses|glasses|shades|bucket|hats?|caps?)\b/.test(t) && typeof ACCESSORIES !== 'undefined') {
            const want = /\b(sunglasses|glasses|shades)\b/.test(t) ? 'sunglasses' : /\bcaps?\b/.test(t) ? 'suede cap' : 'bucket hat';
            const acc = ACCESSORIES.find(function (a) { return a.n.toLowerCase() === want; });
            if (acc) {
                const out = { acc: acc.n };
                const cm = t.match(/\b(tan|beige|pink|mustard|brown)\b/);
                if (cm) out.colour = cm[1];
                return out;
            }
        }
        let colour, size;
        t = t.replace(/\b(t-?shirts?|tees?|shirts?|size)\b/g, ' ');
        t = t.replace(/\b(black|blk|b)\b/, function () { colour = 'B'; return ' '; });
        t = t.replace(/\b(white|wht|w)\b/, function () { colour = 'W'; return ' '; });
        t = t.replace(/\b(xl|s|m|l)\b/, function (m) { size = m.toUpperCase(); return ' '; });
        const rest = t.trim();
        const out = {};
        if (size) out.size = size;
        if (/\b(bucket|hats?|caps?)\b/.test(rest)) { out.hat = true; return out; }
        if (/\b(hoodies|hoodie|hoody)\b/.test(rest)) { out.hoodie = true; return out; }
        const tee = findTee(rest);
        if (!tee) return null;
        out.tee = tee.n;
        if (colour) out.colour = colour;
        return out;
    }

    function itemsFor(p) {
        let w = p.wearing;
        if (!w) return [];
        if (!Array.isArray(w)) w = [w];
        const out = [];
        w.forEach(function (x) {
            if (x && typeof x === 'object') { out.push(x); return; }
            String(x).split(/[,;+&\n]|\band\b/i).forEach(function (piece) {
                if (!piece.trim()) return;
                const item = readItem(piece);
                if (item) out.push(item);
                else console.warn('people.js: could not match "' + piece.trim() + '" to a product');
            });
        });
        return out;
    }

    // ---------- person page ----------
    const page = document.getElementById('person-page');
    if (page) {
        const id = new URLSearchParams(location.search).get('p');
        const p = list.find(function (x) { return x.id === id; });

        if (!p) {
            page.appendChild(make('h1', '', 'Not found'));
            page.appendChild(make('p', 'pp-lead', 'We could not find that person.'));
            const back = make('a', 'pp-btn', 'Back to the shop');
            back.href = 'index.html#people';
            page.appendChild(back);
            return;
        }

        document.title = 'Get inspired – Pirara Kota';

        const left = make('div', 'pp-left');
        left.appendChild(photoBox(p.photo, 'Wearing Pirara'));

        const right = make('div', 'pp-right');
        right.appendChild(make('h1', '', 'Get inspired'));

        const grid = make('div', 'pp-grid');

        function card(href, imgSrc, name, priceHtml, size) {
            const a = make('a', 'pp-prod');
            a.href = href;
            a.appendChild(photoBox(imgSrc, name));
            const info = make('div', 'pp-prod-info');
            info.appendChild(make('b', '', name));
            const price = make('span', 'pp-price');
            price.innerHTML = priceHtml;
            info.appendChild(price);
            if (size) info.appendChild(make('small', '', 'Worn in size ' + size));
            info.appendChild(make('em', '', 'Shop this'));
            a.appendChild(info);
            return a;
        }

        function priceOf(k, own) {
            const x = (own && own.p) ? { p: own.p, was: own.was !== undefined ? own.was : (own.p === P[k].p ? (P[k].was || 0) : 0) } : P[k];
            return (x.was ? '<s>R' + x.was + '</s> ' : '') + 'R' + x.p;
        }

        itemsFor(p).forEach(function (w) {
            if (w.acc !== undefined) {
                const acc = ACCESSORIES.find(function (x) { return x.n.toLowerCase() === String(w.acc).toLowerCase(); });
                if (!acc) { console.warn('people.js: no accessory called "' + w.acc + '"'); return; }
                let vi = 0;
                if (w.colour) { const j = acc.v.findIndex(function (v) { return v.c === w.colour; }); if (j > -1) vi = j; }
                const item = { n: acc.n, p: acc.p || P.hat.p, w: acc.p ? (acc.was || 0) : (P.hat.was || 0), v: acc.v, k: 'hat' };
                grid.appendChild(card('product.html?item=' + encodeURIComponent(JSON.stringify(item)),
                    'photos/' + acc.v[vi].a, acc.n + (acc.v[vi].cn ? ' - ' + acc.v[vi].cn : ''), priceOf('hat', acc), w.size));
            } else if (w.tee !== undefined) {
                const t = TEES.find(function (x) { return x.n.toLowerCase() === String(w.tee).toLowerCase(); });
                if (!t) { console.warn('people.js: no tee called "' + w.tee + '" in the TEES list'); return; }
                let vi = 0;
                if (w.colour) { const j = t.v.findIndex(function (v) { return v.c === w.colour; }); if (j > -1) vi = j; }
                const item = { n: t.n, p: t.p || P.tee.p, w: t.was !== undefined ? t.was : ((!t.p || t.p === P.tee.p) ? (P.tee.was || 0) : 0), v: t.v };
                grid.appendChild(card('product.html?item=' + encodeURIComponent(JSON.stringify(item)),
                    'photos/' + t.v[vi].a, t.n || 'Pirara tee', priceOf('tee', t), w.size));
            } else if (w.hat) {
                grid.appendChild(card('index.html#hats', 'photos/category-hat.jpg', P.hat.n, priceOf('hat'), w.size));
            } else if (w.hoodie) {
                grid.appendChild(card('index.html#hoodies', '', P.hoodie.n, priceOf('hoodie'), w.size));
            }
        });

        if (!grid.children.length) right.appendChild(make('p', 'pp-lead', 'Products coming soon.'));
        else right.appendChild(grid);

        const more = make('a', 'pp-btn', 'See everyone');
        more.href = 'index.html#people';
        right.appendChild(more);

        page.appendChild(left);
        page.appendChild(right);
    }
})();
