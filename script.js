(() => {
    'use strict';

    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const $ = (sel, ctx = document) => ctx.querySelector(sel);
    const $$ = (sel, ctx = document) => Array.from(ctx.querySelectorAll(sel));

    /* ---------- Navbar: scrolled state + progress bar ---------- */
    const nav = $('#nav');
    const progress = $('.scroll-progress');

    const onScroll = () => {
        const y = window.scrollY;
        nav.classList.toggle('is-scrolled', y > 24);
        const max = document.documentElement.scrollHeight - window.innerHeight;
        progress.style.setProperty('--progress', max > 0 ? (y / max).toFixed(4) : 0);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();

    /* ---------- Mobile menu ---------- */
    const toggle = $('#navToggle');
    const setMenu = (open) => {
        nav.classList.toggle('is-open', open);
        toggle.setAttribute('aria-expanded', String(open));
        toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    };
    toggle.addEventListener('click', () => setMenu(!nav.classList.contains('is-open')));
    $$('.nav__link').forEach((link) => link.addEventListener('click', () => setMenu(false)));
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') setMenu(false); });

    /* ---------- Active nav link ---------- */
    const links = $$('.nav__link');
    const sectionObserver = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
            if (!entry.isIntersecting) return;
            links.forEach((l) => l.classList.toggle('is-active', l.getAttribute('href') === `#${entry.target.id}`));
        });
    }, { rootMargin: '-45% 0px -50% 0px' });
    ['about', 'skills', 'projects', 'contact'].forEach((id) => {
        const el = document.getElementById(id);
        if (el) sectionObserver.observe(el);
    });

    /* ---------- Reveal on scroll (with stagger per group) ---------- */
    const revealEls = $$('.reveal');
    revealEls.forEach((el) => {
        const siblings = $$(':scope > .reveal', el.parentElement);
        const idx = siblings.indexOf(el);
        if (idx > 0) el.style.setProperty('--delay', `${Math.min(idx, 6) * 0.08}s`);
    });

    if (reduceMotion || !('IntersectionObserver' in window)) {
        revealEls.forEach((el) => el.classList.add('is-visible'));
    } else {
        const revealObserver = new IntersectionObserver((entries, obs) => {
            entries.forEach((entry) => {
                if (!entry.isIntersecting) return;
                entry.target.classList.add('is-visible');
                obs.unobserve(entry.target);
            });
        }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
        revealEls.forEach((el) => revealObserver.observe(el));
    }

    /* ---------- Count-up stats ---------- */
    const animateCount = (el) => {
        const target = parseFloat(el.dataset.count);
        const decimals = parseInt(el.dataset.decimals || '0', 10);
        if (reduceMotion) { el.textContent = target.toFixed(decimals); return; }
        const duration = 1400;
        const start = performance.now();
        const tick = (now) => {
            const p = Math.min((now - start) / duration, 1);
            const eased = 1 - Math.pow(1 - p, 3);
            el.textContent = (target * eased).toFixed(decimals);
            if (p < 1) requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
    };
    const countObserver = new IntersectionObserver((entries, obs) => {
        entries.forEach((entry) => {
            if (!entry.isIntersecting) return;
            animateCount(entry.target);
            obs.unobserve(entry.target);
        });
    }, { threshold: 0.3 });
    $$('[data-count]').forEach((el) => countObserver.observe(el));

    /* ---------- Typed role ---------- */
    const typed = $('#typed');
    if (typed && !reduceMotion) {
        let words = [];
        try { words = JSON.parse(typed.dataset.words); } catch (_) { words = []; }
        if (words.length > 1) {
            let w = 0, c = words[0].length, deleting = true;
            const step = () => {
                const word = words[w];
                c += deleting ? -1 : 1;
                typed.textContent = word.slice(0, c);
                let delay = deleting ? 40 : 85;
                if (!deleting && c === word.length) { deleting = true; delay = 1800; }
                else if (deleting && c === 0) { deleting = false; w = (w + 1) % words.length; delay = 300; }
                setTimeout(step, delay);
            };
            setTimeout(step, 2200);
        }
    }

    /* ---------- Terminal typing ---------- */
    const terminal = $('#terminal');
    if (terminal) {
        const lines = $$('.t-line', terminal);
        if (reduceMotion) {
            lines.forEach((l) => l.classList.add('is-shown'));
        } else {
            const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
            const run = async () => {
                await sleep(700);
                for (const line of lines) {
                    if (line.dataset.type === 'cmd') {
                        const textEl = $('.t-text', line);
                        const full = textEl.textContent;
                        textEl.textContent = '';
                        line.classList.add('is-shown');
                        for (let i = 1; i <= full.length; i++) {
                            textEl.textContent = full.slice(0, i);
                            await sleep(28 + Math.random() * 30);
                        }
                        await sleep(380);
                    } else {
                        line.classList.add('is-shown');
                        await sleep(260);
                    }
                }
            };
            run();
        }
    }

    /* ---------- Card spotlight (follows cursor) ---------- */
    if (window.matchMedia('(hover: hover)').matches) {
        $$('.spotlight').forEach((card) => {
            card.addEventListener('pointermove', (e) => {
                const r = card.getBoundingClientRect();
                card.style.setProperty('--mx', `${e.clientX - r.left}px`);
                card.style.setProperty('--my', `${e.clientY - r.top}px`);
            });
        });
    }

    /* ---------- Toast ---------- */
    const toast = $('#toast');
    let toastTimer;
    const showToast = (msg) => {
        toast.textContent = msg;
        toast.classList.add('is-shown');
        clearTimeout(toastTimer);
        toastTimer = setTimeout(() => toast.classList.remove('is-shown'), 2400);
    };

    /* ---------- Copy email ---------- */
    const copyBtn = $('#copyEmail');
    const email = $('#emailText').textContent.trim();
    copyBtn.addEventListener('click', async () => {
        try {
            await navigator.clipboard.writeText(email);
        } catch (_) {
            const ta = document.createElement('textarea');
            ta.value = email;
            document.body.appendChild(ta);
            ta.select();
            document.execCommand('copy');
            ta.remove();
        }
        const label = $('span', copyBtn);
        label.textContent = 'Copied';
        $('i', copyBtn).className = 'fas fa-check';
        showToast('Email copied to clipboard');
        setTimeout(() => {
            label.textContent = 'Copy';
            $('i', copyBtn).className = 'far fa-copy';
        }, 2000);
    });

    /* ---------- Contact form -> mailto ---------- */
    const form = $('#contactForm');
    form.addEventListener('submit', (e) => {
        e.preventDefault();
        let valid = true;
        $$('input, textarea', form).forEach((field) => {
            const ok = field.checkValidity() && field.value.trim() !== '';
            field.parentElement.classList.toggle('is-invalid', !ok);
            if (!ok) valid = false;
        });
        if (!valid) { showToast('Please fill in every field with a valid email'); return; }

        const name = $('#cName').value.trim();
        const from = $('#cEmail').value.trim();
        const msg = $('#cMsg').value.trim();
        const subject = encodeURIComponent(`Portfolio contact from ${name}`);
        const body = encodeURIComponent(`${msg}\n\n— ${name} (${from})`);
        window.location.href = `mailto:${email}?subject=${subject}&body=${body}`;
        showToast('Opening your email app…');
    });
    $$('input, textarea', form).forEach((field) =>
        field.addEventListener('input', () => field.parentElement.classList.remove('is-invalid')));

    /* ---------- Footer year ---------- */
    const year = $('#year');
    if (year) year.textContent = new Date().getFullYear();
})();
