(function () {
    const LINKS = [
        ['Home', 'index.html'],
        ['T-shirts', 'index.html#tees'],
        ['See all tees', 'all-tees.html'],
        ['Hoodies', 'index.html#hoodies'],
        ['See all hoodies', 'all-hoodies.html'],
        ['Accessories', 'index.html#hats'],
        ['See all accessories', 'all-accessories.html'],
        ['Worn by the people', 'index.html#people'],
        ['Track order', 'track.html'],
        ['Return & refund policy', 'returns.html'],
        ['Terms & conditions', 'terms.html'],
        ['Contact', 'index.html#contact']
    ];

    const header = document.querySelector('header');
    if (!header || header.querySelector('.menu-btn')) return;

    const here = location.pathname.split('/').pop() || 'index.html';

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'menu-btn';
    btn.setAttribute('aria-expanded', 'false');
    btn.setAttribute('aria-controls', 'site-menu');
    btn.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M4 7h16M4 12h16M4 17h16"/></svg>';

    const nav = document.createElement('nav');
    nav.id = 'site-menu';
    nav.className = 'menu-panel';
    nav.hidden = true;
    nav.setAttribute('aria-label', 'Site menu');

    LINKS.forEach(function (l) {
        const a = document.createElement('a');
        a.href = l[1];
        a.textContent = l[0];
        if (l[1] === 'track.html') a.className = 'is-track';
        if (l[1].indexOf('#') === -1 && l[1] === here) a.setAttribute('aria-current', 'page');
        a.addEventListener('click', function () { setOpen(false); });
        nav.appendChild(a);
    });

    function setOpen(open) {
        nav.hidden = !open;
        btn.setAttribute('aria-expanded', open ? 'true' : 'false');
    }

    btn.addEventListener('click', function (e) { e.stopPropagation(); setOpen(nav.hidden); });
    document.addEventListener('click', function (e) { if (!nav.hidden && !nav.contains(e.target)) setOpen(false); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !nav.hidden) { setOpen(false); btn.focus(); } });

    header.insertBefore(btn, header.firstChild);
    header.appendChild(nav);
})();
