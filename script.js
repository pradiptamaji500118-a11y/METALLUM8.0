/* ==========================================================================
   METALLUM 8.0 (2027) — COMPLETE INTERACTIVE FRONTEND ENGINE
   Zero-Dependency ES6+ · Mobile-First · Safari & Chrome Safe
   ========================================================================== */
(() => {
  'use strict';

  /* ------------------------------------------------------------------------
     CONFIGURATION (Update these once your backend & Google Cloud OAuth go live)
     ------------------------------------------------------------------------ */
  const CONFIG = {
    STORAGE_THEME_KEY: 'metallum8_theme',
    STORAGE_USER_KEY: 'metallum8_user_session',
    STORAGE_EVENTS_KEY: 'metallum8_registered_events',
    EVENT_PAGE_PATH: 'event/index.html',
    TSHIRT_PRICE_INR: 339,
    MAX_UPLOAD_MB: 5,
    /* Paste your Google Cloud OAuth Client ID here when connecting the backend */
    GOOGLE_CLIENT_ID: ''
  };

  /* Safe storage wrapper (never crashes in Safari Private Mode or file://) */
  const safeStore = {
    get(store, key) {
      try {
        return store.getItem(key);
      } catch {
        return null;
      }
    },
    set(store, key, value) {
      try {
        store.setItem(key, value);
      } catch {
        /* ignore quota / privacy errors */
      }
    },
    remove(store, key) {
      try {
        store.removeItem(key);
      } catch {
        /* ignore */
      }
    }
  };

  const prefersReducedMotion = () =>
    Boolean(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);

  const supportsHoverPointer = () =>
    Boolean(window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)').matches);

  const getSessionUser = () => {
    const raw =
      safeStore.get(window.localStorage, CONFIG.STORAGE_USER_KEY) ||
      safeStore.get(window.sessionStorage, CONFIG.STORAGE_USER_KEY);
    if (!raw) return null;
    try {
      return JSON.parse(raw);
    } catch {
      return null;
    }
  };

  const saveSessionUser = (user, remember = true) => {
    const serialized = JSON.stringify(user);
    if (remember) {
      safeStore.set(window.localStorage, CONFIG.STORAGE_USER_KEY, serialized);
      safeStore.remove(window.sessionStorage, CONFIG.STORAGE_USER_KEY);
    } else {
      safeStore.set(window.sessionStorage, CONFIG.STORAGE_USER_KEY, serialized);
      safeStore.remove(window.localStorage, CONFIG.STORAGE_USER_KEY);
    }
  };

  const clearSessionUser = () => {
    safeStore.remove(window.localStorage, CONFIG.STORAGE_USER_KEY);
    safeStore.remove(window.sessionStorage, CONFIG.STORAGE_USER_KEY);
  };

  const getRegisteredEvents = () => {
    const raw = safeStore.get(window.localStorage, CONFIG.STORAGE_EVENTS_KEY);
    if (!raw) return [];
    try {
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  };

  const addRegisteredEvent = (eventName) => {
    const current = getRegisteredEvents();
    if (!current.includes(eventName)) {
      current.push(eventName);
      safeStore.set(window.localStorage, CONFIG.STORAGE_EVENTS_KEY, JSON.stringify(current));
      return true;
    }
    return false;
  };

  /* Pending accommodation selection if user clicks Book before signing in */
  let pendingRegistrationEvent = null;

  /* ------------------------------------------------------------------------
     1. FLOATING LIQUID-GLASS TOAST NOTIFICATIONS
     ------------------------------------------------------------------------ */
  let toastContainer = null;

  function showToast(message, type = 'info') {
    if (!toastContainer) {
      toastContainer = document.createElement('div');
      toastContainer.className = 'toast-stack';
      toastContainer.setAttribute('aria-live', 'polite');
      toastContainer.setAttribute('aria-atomic', 'true');
      document.body.appendChild(toastContainer);
    }

    const icons = { success: '✓', error: '!', info: '✦' };
    const toast = document.createElement('div');
    toast.className = `glass-toast toast-${type}`;

    const iconEl = document.createElement('span');
    iconEl.className = 'toast-icon';
    iconEl.setAttribute('aria-hidden', 'true');
    iconEl.textContent = icons[type] || icons.info;

    const msgEl = document.createElement('span');
    msgEl.className = 'toast-msg';
    msgEl.textContent = message;

    toast.append(iconEl, msgEl);
    toastContainer.appendChild(toast);

    while (toastContainer.children.length > 3) {
      toastContainer.firstElementChild.remove();
    }

    requestAnimationFrame(() => toast.classList.add('is-visible'));

    const dismiss = () => {
      toast.classList.remove('is-visible');
      setTimeout(() => toast.remove(), 400);
    };

    const timer = setTimeout(dismiss, 4200);
    toast.addEventListener('click', () => {
      clearTimeout(timer);
      dismiss();
    });
  }

  /* ------------------------------------------------------------------------
     2. UNIFIED LIQUID-GLASS MODAL MANAGER (SIZE CHART & GOOGLE AUTH)
     ------------------------------------------------------------------------ */
  const modalTimers = new WeakMap();

  function openModal(modalEl) {
    if (!modalEl) return;
    const existingTimer = modalTimers.get(modalEl);
    if (existingTimer) {
      clearTimeout(existingTimer);
      modalTimers.delete(modalEl);
    }
    modalEl.removeAttribute('hidden');
    modalEl.hidden = false;
    void modalEl.offsetWidth;
    requestAnimationFrame(() => {
      modalEl.classList.add('is-open');
    });
    document.body.classList.add('modal-open');
  }

  function closeModal(modalEl) {
    if (!modalEl || modalEl.hidden) return;
    modalEl.classList.remove('is-open');

    const timer = setTimeout(() => {
      modalEl.hidden = true;
      modalTimers.delete(modalEl);
      const anyOpen = document.querySelector('.glass-modal-backdrop.is-open');
      if (!anyOpen) {
        document.body.classList.remove('modal-open');
      }
    }, 300);

    modalTimers.set(modalEl, timer);
  }

  function closeAllModals() {
    document.querySelectorAll('.glass-modal-backdrop.is-open').forEach((m) => closeModal(m));
  }

  function initModals() {
    document.addEventListener('click', (event) => {
      if (!(event.target instanceof Element)) return;

      const closeTrigger = event.target.closest('[data-close-modal]');
      if (closeTrigger) {
        const targetId = closeTrigger.getAttribute('data-close-modal');
        closeModal(document.getElementById(targetId));
        return;
      }

      if (event.target.classList.contains('glass-modal-backdrop')) {
        closeModal(event.target);
      }
    });

    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape') {
        closeAllModals();
      }
    });
  }

  /* ------------------------------------------------------------------------
     3. AUTOMATIC IMAGE FALLBACK HANDLER (POSTERS, TEAM PHOTOS, MERCH, QR)
     ------------------------------------------------------------------------ */
  function initImageFallbacks() {
    const managedImages = document.querySelectorAll(
      '.event-poster-img, .member-photo, .tee-img, .qr-img'
    );

    managedImages.forEach((img) => {
      const markBroken = () => img.classList.add('img-broken');
      const markLoaded = () => img.classList.remove('img-broken');

      img.addEventListener('error', markBroken);
      img.addEventListener('load', () => {
        if (img.naturalWidth > 0) markLoaded();
        else markBroken();
      });

      /* Handle images that already failed before script ran */
      if (img.complete) {
        if (img.naturalWidth === 0) markBroken();
        else markLoaded();
      }
    });
  }

  /* ------------------------------------------------------------------------
     4. THEME WAVE ORIGIN TRACKING & PERSISTENCE
     ------------------------------------------------------------------------ */
  function initThemeWave() {
    const themeSwitch = document.getElementById('theme-switch');
    const themeToggleLabel = document.querySelector('.theme-orb-toggle');
    if (!themeSwitch) return;

    const updateWaveOrigin = () => {
      if (!themeToggleLabel) return;
      const rect = themeToggleLabel.getBoundingClientRect();
      if (!rect.width && !rect.height) return;
      const x = Math.round(rect.left + rect.width / 2);
      const y = Math.round(rect.top + rect.height / 2);
      document.documentElement.style.setProperty('--wave-x', `${x}px`);
      document.documentElement.style.setProperty('--wave-y', `${y}px`);
    };

    const savedTheme = safeStore.get(window.localStorage, CONFIG.STORAGE_THEME_KEY);
    if (savedTheme === 'light') {
      themeSwitch.checked = true;
    } else if (savedTheme === 'dark') {
      themeSwitch.checked = false;
    }

    updateWaveOrigin();
    window.addEventListener('resize', updateWaveOrigin, { passive: true });
    window.addEventListener('orientationchange', () => setTimeout(updateWaveOrigin, 150));

    themeSwitch.addEventListener('change', () => {
      updateWaveOrigin();
      const mode = themeSwitch.checked ? 'light' : 'dark';
      safeStore.set(window.localStorage, CONFIG.STORAGE_THEME_KEY, mode);
      if (themeToggleLabel) {
        themeToggleLabel.setAttribute(
          'title',
          mode === 'light' ? 'Switch to Obsidian Dark Mode' : 'Switch to Frosted Light Mode'
        );
      }
    });
  }

  /* ------------------------------------------------------------------------
     5. NAVIGATION, AUTO-CLOSING MOBILE DRAWER & SMOOTH ANCHOR SCROLLING
     ------------------------------------------------------------------------ */
  function scrollToHash(hash) {
    if (!hash || hash === '#') return;
    const target = document.querySelector(hash);
    if (!target) return;

    const navCapsule = document.querySelector('.nav-capsule');
    const navOffset = navCapsule ? navCapsule.getBoundingClientRect().height + 26 : 96;
    const targetTop = target.getBoundingClientRect().top + window.scrollY - navOffset;

    window.scrollTo({
      top: Math.max(0, targetTop),
      behavior: prefersReducedMotion() ? 'auto' : 'smooth'
    });

    if (window.history && window.history.pushState) {
      window.history.pushState(null, '', hash);
    }
  }

  function initNavigation() {
    const navToggle = document.getElementById('nav-toggle');
    const navDock = document.querySelector('.nav-dock');
    const hamburger = document.querySelector('.hamburger-btn');

    const closeDrawer = () => {
      if (!navToggle || !navToggle.checked) return;
      navToggle.checked = false;
      if (hamburger) hamburger.setAttribute('aria-expanded', 'false');
    };

    if (navToggle && hamburger) {
      hamburger.setAttribute('aria-expanded', String(navToggle.checked));
      navToggle.addEventListener('change', () => {
        hamburger.setAttribute('aria-expanded', String(navToggle.checked));
      });
    }

    /* Automatically close menu whenever ANY drawer link or menu action is tapped */
    document.querySelectorAll('[data-close-drawer="true"], .drawer-link').forEach((el) => {
      el.addEventListener('click', closeDrawer);
    });

    /* Close menu when tapping outside the floating nav dock */
    document.addEventListener('click', (event) => {
      if (navToggle && navToggle.checked && navDock && event.target !== navToggle && !navDock.contains(event.target)) {
        closeDrawer();
      }
    });

    /* Close menu on Escape key */
    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape') closeDrawer();
    });

    /* Smooth anchor scrolling for internal hash links (excluding event register links) */
    document.querySelectorAll('a[href^="#"]:not(.btn-event-register)').forEach((anchor) => {
      anchor.addEventListener('click', (event) => {
        const hash = anchor.getAttribute('href');
        if (!hash || hash === '#' || !hash.startsWith('#')) return;
        const target = document.querySelector(hash);
        if (!target) return;

        event.preventDefault();
        closeDrawer();
        scrollToHash(hash);
      });
    });

    /* Highlight active section pill while scrolling */
    const sections = Array.from(document.querySelectorAll('main section[id]'));
    const navItems = Array.from(document.querySelectorAll('.nav-pill, .drawer-link'));
    if (!sections.length || !navItems.length || !('IntersectionObserver' in window)) return;

    const sectionObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          const activeHash = `#${entry.target.id}`;
          navItems.forEach((link) => {
            link.classList.toggle('is-active', link.getAttribute('href') === activeHash);
          });
        });
      },
      { rootMargin: '-28% 0px -60% 0px', threshold: 0.01 }
    );

    sections.forEach((section) => sectionObserver.observe(section));
  }

  /* ------------------------------------------------------------------------
     6. LIVE COUNTDOWN TO 01 FEB 2027 (DYNAMIC FROM data-target-date)
     ------------------------------------------------------------------------ */
  function initCountdown() {
    const grid = document.querySelector('.countdown-grid[data-target-date]');
    if (!grid) return;

    const targetMs = Date.parse(grid.getAttribute('data-target-date'));
    if (Number.isNaN(targetMs)) return;

    const units = {
      days: grid.querySelector('[data-unit="days"]'),
      hours: grid.querySelector('[data-unit="hours"]'),
      minutes: grid.querySelector('[data-unit="minutes"]'),
      seconds: grid.querySelector('[data-unit="seconds"]')
    };

    const liveChip = document.querySelector('.telemetry-card .live-chip');
    const prevValues = {};
    let timerId = null;

    const updateUnit = (key, rawValue) => {
      const el = units[key];
      if (!el) return;
      const formatted = String(rawValue).padStart(2, '0');
      if (prevValues[key] !== formatted) {
        el.textContent = formatted;
        if (prevValues[key] !== undefined && !prefersReducedMotion()) {
          el.classList.remove('tick-pop');
          void el.offsetWidth;
          el.classList.add('tick-pop');
        }
        prevValues[key] = formatted;
      }
    };

    const tick = () => {
      const diff = targetMs - Date.now();
      if (diff <= 0) {
        updateUnit('days', 0);
        updateUnit('hours', 0);
        updateUnit('minutes', 0);
        updateUnit('seconds', 0);
        if (liveChip) liveChip.textContent = 'LIVE NOW';
        if (timerId) clearInterval(timerId);
        return;
      }

      const totalSec = Math.floor(diff / 1000);
      updateUnit('days', Math.floor(totalSec / 86400));
      updateUnit('hours', Math.floor((totalSec % 86400) / 3600));
      updateUnit('minutes', Math.floor((totalSec % 3600) / 60));
      updateUnit('seconds', totalSec % 60);
    };

    tick();
    timerId = setInterval(tick, 1000);
  }

  /* ------------------------------------------------------------------------
     7. SCROLL PROGRESS, ELEVATED NAVBAR & UNIVERSAL BOUNCY SCROLL REVEALS
     ------------------------------------------------------------------------ */
  function initScrollEffects() {
    const progressBar = document.querySelector('.scroll-progress');
    const navDock = document.querySelector('.nav-dock');
    const orbs = Array.from(document.querySelectorAll('.molten-orb'));

    const supportsScrollTimeline =
      typeof CSS !== 'undefined' && CSS.supports && CSS.supports('animation-timeline', 'scroll()');
    const supportsViewTimeline =
      typeof CSS !== 'undefined' && CSS.supports && CSS.supports('animation-timeline', 'view()');

    let ticking = false;

    const onScroll = () => {
      if (ticking) return;
      ticking = true;

      requestAnimationFrame(() => {
        const scrollTop = window.scrollY || document.documentElement.scrollTop || 0;

        if (navDock) {
          navDock.classList.toggle('is-scrolled', scrollTop > 24);
        }

        if (progressBar && !supportsScrollTimeline) {
          const scrollable = document.documentElement.scrollHeight - window.innerHeight;
          const ratio = scrollable > 0 ? Math.min(1, Math.max(0, scrollTop / scrollable)) : 0;
          progressBar.style.transform = `scaleX(${ratio})`;
        }

        if (!prefersReducedMotion() && orbs.length) {
          const factor = Math.min(scrollTop, 2800);
          orbs.forEach((orb, idx) => {
            const speed = (idx + 1) * 0.032;
            const direction = idx % 2 === 0 ? -1 : 1;
            orb.style.marginTop = `${(factor * speed * direction).toFixed(1)}px`;
          });
        }

        ticking = false;
      });
    };

    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });

    /* Universal bouncy reveal fallback (essential for iOS Safari / Firefox) */
    if (!supportsViewTimeline && !prefersReducedMotion() && 'IntersectionObserver' in window) {
      const revealEls = Array.from(document.querySelectorAll('.reveal-up'));
      if (revealEls.length) {
        document.documentElement.classList.add('js-reveal-ready');

        const revealObserver = new IntersectionObserver(
          (entries, observer) => {
            entries.forEach((entry) => {
              if (!entry.isIntersecting) return;
              entry.target.classList.add('is-revealed');
              observer.unobserve(entry.target);
            });
          },
          { rootMargin: '0px 0px -6% 0px', threshold: 0.06 }
        );

        revealEls.forEach((el) => revealObserver.observe(el));
      }
    }
  }

  /* ------------------------------------------------------------------------
     8. DESKTOP 3D LIQUID-GLASS TILT & CURSOR SPOTLIGHT
     ------------------------------------------------------------------------ */
  function initGlassTilt() {
    if (!supportsHoverPointer() || prefersReducedMotion()) return;

    const tiltCards = document.querySelectorAll('[data-tilt="true"]');
    const MAX_TILT = 5;

    tiltCards.forEach((card) => {
      const isFloating = card.classList.contains('float-slow');

      card.addEventListener('pointermove', (event) => {
        const rect = card.getBoundingClientRect();
        if (!rect.width || !rect.height) return;

        const px = (event.clientX - rect.left) / rect.width;
        const py = (event.clientY - rect.top) / rect.height;

        card.style.setProperty('--mx', `${(px * 100).toFixed(1)}%`);
        card.style.setProperty('--my', `${(py * 100).toFixed(1)}%`);

        if (!isFloating) {
          const rotY = (px - 0.5) * (MAX_TILT * 2);
          const rotX = (0.5 - py) * (MAX_TILT * 2);
          card.style.transform = `perspective(950px) rotateX(${rotX.toFixed(2)}deg) rotateY(${rotY.toFixed(2)}deg) translateY(-8px) scale(1.015)`;
        }
      });

      card.addEventListener('pointerleave', () => {
        card.style.removeProperty('--mx');
        card.style.removeProperty('--my');
        if (!isFloating) {
          card.style.transform = '';
        }
      });
    });
  }

  /* ------------------------------------------------------------------------
     9. EVENTS ROUTING, LIVE ACCOMMODATION BOOKING & TEAM FILTER STAGGER
     ------------------------------------------------------------------------ */
  let syncSessionUI = () => {};

  function generateRefCode(prefix, length = 5) {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let suffix = '';
    for (let i = 0; i < length; i += 1) {
      suffix += chars[Math.floor(Math.random() * chars.length)];
    }
    return `${prefix}-${suffix}`;
  }

  function resolveEventId(card, triggerEl) {
    const directId =
      triggerEl?.getAttribute('data-event-info') ||
      card?.getAttribute('data-event-id');
    if (directId) return directId.trim();

    const fallbackTitle =
      triggerEl?.getAttribute('data-event-register') ||
      card?.querySelector('.event-body h3, h3')?.textContent ||
      '';
    return fallbackTitle
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');
  }

  function buildAccommodationModal(db) {
    let modal = document.getElementById('accommodation-modal');
    if (modal) return modal;

    modal = document.createElement('div');
    modal.id = 'accommodation-modal';
    modal.className = 'glass-modal-backdrop';
    modal.setAttribute('role', 'dialog');
    modal.setAttribute('aria-modal', 'true');
    modal.setAttribute('aria-labelledby', 'stay-modal-title');
    modal.hidden = true;

    modal.innerHTML = `
      <div class="glass-modal-card glass-heavy size-modal-card">
        <div class="modal-top-bar">
          <div>
            <span class="mono-tag modal-kicker">STANDARD PACKAGE · ₹799</span>
            <h3 id="stay-modal-title">Book Campus Accommodation</h3>
          </div>
          <button type="button" class="modal-close-btn glass" data-close-modal="accommodation-modal" aria-label="Close accommodation booking">✕</button>
        </div>

        <form class="modal-scroll-body" id="accommodation-booking-form" novalidate>
          <p class="modal-desc" id="stay-modal-desc">
            Confirm your contact details below to reserve your 3 Days / 2 Nights IIEST Shibpur campus stay pass (includes Welcome Kit, Merch &amp; Meals).
          </p>

          <div class="float-field">
            <input type="text" id="stay-full-name" placeholder=" " autocomplete="name" required />
            <label for="stay-full-name">Full Name</label>
          </div>

          <div class="float-field">
            <input type="tel" id="stay-phone" placeholder=" " autocomplete="tel" required />
            <label for="stay-phone">WhatsApp / Phone Number (+91)</label>
          </div>

          <div class="float-field">
            <input type="text" id="stay-college" placeholder=" " autocomplete="organization" required />
            <label for="stay-college">College / Institution</label>
          </div>

          <button type="submit" class="btn-glass-primary btn-lg full-width" id="stay-confirm-btn">
            <span>Confirm Stay Request · ₹799</span>
          </button>
        </form>
      </div>
    `;

    document.body.appendChild(modal);

    const form = modal.querySelector('#accommodation-booking-form');
    const nameInput = modal.querySelector('#stay-full-name');
    const phoneInput = modal.querySelector('#stay-phone');
    const collegeInput = modal.querySelector('#stay-college');
    const submitBtn = modal.querySelector('#stay-confirm-btn');

    form.addEventListener('submit', async (event) => {
      event.preventDefault();
      const fullName = nameInput.value.trim();
      const phone = phoneInput.value.trim();
      const college = collegeInput.value.trim();
      const phoneDigits = phone.replace(/\D/g, '');

      if (fullName.length < 2) {
        showToast('Enter your full name.', 'error');
        return;
      }
      if (phoneDigits.length < 10 || phoneDigits.length > 13) {
        showToast('Enter a valid 10-digit WhatsApp/mobile number.', 'error');
        return;
      }
      if (college.length < 2) {
        showToast('Enter your college or institution name.', 'error');
        return;
      }

      if (!db?.isConfigured) {
        showToast('Supabase is not configured in supabase-config.js.', 'error');
        return;
      }

      const { data: sessionData } = await db.client.auth.getSession();
      const authUser = sessionData?.session?.user;
      if (!authUser) {
        closeModal(modal);
        scrollToHash('#login');
        showToast('Please sign in first to book campus accommodation.', 'info');
        return;
      }

      const btnSpan = submitBtn.querySelector('span');
      const prevLabel = btnSpan ? btnSpan.textContent : 'Confirm Stay Request · ₹799';
      submitBtn.disabled = true;
      if (btnSpan) btnSpan.textContent = 'Saving Booking...';

      const profile = await db.fetchProfile(authUser);
      const bookingRef = generateRefCode('MT8-STAY', 5);

      /* Save accommodation booking to Postgres */
      const { error } = await db.client.from('accommodation_bookings').insert({
        booking_ref: bookingRef,
        user_id: authUser.id,
        metallum_id: profile?.id || null,
        full_name: fullName,
        email: authUser.email || profile?.email || '',
        phone,
        college,
        package_name: 'Standard Package (3D/2N)',
        amount_inr: 799,
        status: 'requested'
      });

      if (error) {
        submitBtn.disabled = false;
        if (btnSpan) btnSpan.textContent = prevLabel;

        if (error.code === '23505') {
          const { data: existing } = await db.client
            .from('accommodation_bookings')
            .select('booking_ref, status')
            .eq('user_id', authUser.id)
            .maybeSingle();

          closeModal(modal);
          showToast(
            existing
              ? `You already booked Campus Stay (${existing.booking_ref} · ${existing.status.toUpperCase()}).`
              : 'You already have an active accommodation booking.',
            'info'
          );
          return;
        }

        showToast(error.message || 'Could not save accommodation booking. Try again.', 'error');
        return;
      }

      /* Also sync phone & college into user profile if previously blank (e.g. Google OAuth) */
      if (!profile?.phone || !profile?.college) {
        await db.client
          .from('profiles')
          .update({
            full_name: fullName,
            phone,
            college
          })
          .eq('id', authUser.id);
      }

      const refreshedProfile = await db.fetchProfile(authUser);
      const refreshedActivity = await db.fetchUserActivity(authUser);
      syncSessionUI(refreshedProfile, refreshedActivity);

      submitBtn.disabled = false;
      if (btnSpan) btnSpan.textContent = prevLabel;
      closeModal(modal);

      showToast(
        `Campus Stay requested! Booking Ref: ${bookingRef}. Hospitality team will reach out.`,
        'success'
      );
    });

    return modal;
  }

  function initEventsAndTeam() {
    const db = window.METALLUM_DB;

    /* Route "More Info" and "Register" buttons to dedicated event/index.html page */
    document.addEventListener('click', (event) => {
      if (!(event.target instanceof Element)) return;

      const infoBtn = event.target.closest('.btn-event-info');
      if (infoBtn) {
        event.preventDefault();
        const card = infoBtn.closest('.event-card');
        const eventId = resolveEventId(card, infoBtn);
        const query = eventId ? `?event=${encodeURIComponent(eventId)}` : '';
        window.location.href = `${CONFIG.EVENT_PAGE_PATH}${query}`;
        return;
      }

      const regBtn = event.target.closest('.btn-event-register');
      if (regBtn) {
        event.preventDefault();
        const card = regBtn.closest('.event-card');
        const eventId = resolveEventId(card, regBtn);
        const query = eventId
          ? `?event=${encodeURIComponent(eventId)}&action=register#register-section`
          : '#register-section';
        window.location.href = `${CONFIG.EVENT_PAGE_PATH}${query}`;
      }
    });

    /* Live Supabase Accommodation Booking Flow */
    const stayBtn = document.querySelector('.stay-pass-card .btn-glass-primary');
    const stayModal = buildAccommodationModal(db);

    if (stayBtn) {
      stayBtn.addEventListener('click', async (event) => {
        if (!db?.isConfigured) return;

        const { data: sessionData } = await db.client.auth.getSession();
        const authUser = sessionData?.session?.user;

        if (!authUser) {
          const loginRadio = document.getElementById('mode-login');
          if (loginRadio) loginRadio.checked = true;
          showToast('Sign in or create your Metallum ID to book the ₹799 Stay Pass.', 'info');
          return; /* Smooth anchor scroll takes them to #login */
        }

        event.preventDefault();

        /* Check if user already has a booking */
        const { data: existing } = await db.client
          .from('accommodation_bookings')
          .select('booking_ref, status')
          .eq('user_id', authUser.id)
          .maybeSingle();

        if (existing) {
          showToast(
            `Stay Pass already active: ${existing.booking_ref} (${existing.status.toUpperCase()})`,
            'info'
          );
          return;
        }

        /* Pre-fill modal with current profile info */
        const profile = await db.fetchProfile(authUser);
        const nameEl = stayModal.querySelector('#stay-full-name');
        const phoneEl = stayModal.querySelector('#stay-phone');
        const collegeEl = stayModal.querySelector('#stay-college');

        if (nameEl) nameEl.value = profile?.name || '';
        if (phoneEl) phoneEl.value = profile?.phone || '';
        if (collegeEl) collegeEl.value = profile?.college || '';

        openModal(stayModal);
      });
    }

    /* Staggered card bounce when switching Events or Team filters */
    const animateVisibleCards = (selector) => {
      if (prefersReducedMotion()) return;
      let idx = 0;
      document.querySelectorAll(selector).forEach((card) => {
        const parentHidden = card.closest('.event-group, .team-tier-group');
        if (parentHidden && window.getComputedStyle(parentHidden).display === 'none') return;
        card.style.animation = 'none';
        void card.offsetWidth;
        card.style.animation = `cardPop 0.48s cubic-bezier(0.34, 1.56, 0.64, 1) ${Math.min(idx, 10) * 45}ms both`;
        idx += 1;
      });
    };

    document.querySelectorAll('input[name="event-filter"]').forEach((radio) => {
      radio.addEventListener('change', () => animateVisibleCards('.event-card'));
    });

    document.querySelectorAll('input[name="team-filter"]').forEach((radio) => {
      radio.addEventListener('change', () => animateVisibleCards('.team-card'));
    });
  }

  /* ------------------------------------------------------------------------
     10. OFFICIAL METALLUM T-SHIRT MERCHANDISE — LIVE SUPABASE UPLOAD & ORDER
     ------------------------------------------------------------------------ */
  function initTshirtSection() {
    const db = window.METALLUM_DB;
    const upiIdEl = document.getElementById('tshirt-upi-id');
    const payeeEl = document.getElementById('tshirt-payee-name');
    const copyBtn = document.getElementById('copy-upi-btn');
    const payNowBtn = document.getElementById('upi-pay-now-btn');
    const sizeChartBtn = document.getElementById('open-size-chart-btn');
    const sizeChartModal = document.getElementById('size-chart-modal');

    const orderForm = document.getElementById('tshirt-order-form');
    const fileInput = document.getElementById('tshirt-screenshot');
    const dropzone = document.getElementById('screenshot-dropzone');
    const uploadTitle = document.getElementById('upload-status-title');
    const uploadSub = document.getElementById('upload-status-sub');

    const ALLOWED_MIME = new Set(['image/png', 'image/jpeg', 'image/webp']);

    const resolveImageMime = (file) => {
      if (file.type === 'image/jpg') return 'image/jpeg';
      if (ALLOWED_MIME.has(file.type)) return file.type;
      const lower = (file.name || '').toLowerCase();
      if (lower.endsWith('.png')) return 'image/png';
      if (lower.endsWith('.jpg') || lower.endsWith('.jpeg')) return 'image/jpeg';
      if (lower.endsWith('.webp')) return 'image/webp';
      return null;
    };

    /* Sync Pay Now UPI deep link dynamically with whatever UPI ID is in HTML */
    const syncUpiLink = () => {
      if (!payNowBtn || !upiIdEl) return;
      const upiId = upiIdEl.textContent.trim();
      const rawPayee = payeeEl ? payeeEl.textContent.trim() : 'Metallum 8.0';
      const payeeName = rawPayee.startsWith('[') ? 'Metallum 8.0 IIESTS' : rawPayee;
      const params = new URLSearchParams({
        pa: upiId,
        pn: payeeName,
        am: String(CONFIG.TSHIRT_PRICE_INR),
        cu: 'INR',
        tn: 'Metallum 8.0 Official T-Shirt'
      });
      payNowBtn.setAttribute('href', `upi://pay?${params.toString()}`);
    };

    syncUpiLink();

    if (payNowBtn) {
      payNowBtn.addEventListener('click', () => {
        if (supportsHoverPointer()) {
          showToast('On desktop, scan the QR code or copy the UPI ID using your phone.', 'info');
        }
      });
    }

    /* Copy UPI ID with Clipboard API + Legacy Fallback */
    if (copyBtn && upiIdEl) {
      copyBtn.addEventListener('click', async () => {
        const textToCopy = upiIdEl.textContent.trim();
        let copied = false;

        if (navigator.clipboard && navigator.clipboard.writeText) {
          try {
            await navigator.clipboard.writeText(textToCopy);
            copied = true;
          } catch {
            copied = false;
          }
        }

        if (!copied) {
          const temp = document.createElement('textarea');
          temp.value = textToCopy;
          temp.setAttribute('readonly', '');
          temp.style.position = 'fixed';
          temp.style.opacity = '0';
          document.body.appendChild(temp);
          temp.select();
          try {
            copied = document.execCommand('copy');
          } catch {
            copied = false;
          }
          temp.remove();
        }

        if (copied) {
          const prevText = copyBtn.textContent;
          copyBtn.textContent = 'Copied ✓';
          showToast(`Copied UPI ID: ${textToCopy}`, 'success');
          setTimeout(() => {
            copyBtn.textContent = prevText;
          }, 1800);
        } else {
          showToast(`UPI ID: ${textToCopy}`, 'info');
        }
      });
    }

    /* Open T-Shirt Size Chart Modal */
    if (sizeChartBtn && sizeChartModal) {
      sizeChartBtn.addEventListener('click', () => openModal(sizeChartModal));
    }

    /* Payment Screenshot File Selection & Validation */
    const resetDropzone = () => {
      if (dropzone) dropzone.classList.remove('has-file', 'is-invalid');
      if (uploadTitle) uploadTitle.textContent = 'Tap to upload payment screenshot';
      if (uploadSub) uploadSub.textContent = `PNG, JPG or WEBP · Max ${CONFIG.MAX_UPLOAD_MB} MB`;
    };

    if (fileInput && dropzone) {
      fileInput.addEventListener('change', () => {
        const file = fileInput.files && fileInput.files[0];
        if (!file) {
          resetDropzone();
          return;
        }

        const validMime = resolveImageMime(file);
        if (!validMime) {
          fileInput.value = '';
          resetDropzone();
          dropzone.classList.add('is-invalid');
          showToast('Please upload a PNG, JPG, or WEBP screenshot.', 'error');
          return;
        }

        const sizeMb = file.size / (1024 * 1024);
        if (sizeMb > CONFIG.MAX_UPLOAD_MB) {
          fileInput.value = '';
          resetDropzone();
          dropzone.classList.add('is-invalid');
          showToast(`Screenshot exceeds ${CONFIG.MAX_UPLOAD_MB} MB limit.`, 'error');
          return;
        }

        dropzone.classList.remove('is-invalid');
        dropzone.classList.add('has-file');
        const shortName = file.name.length > 32 ? `${file.name.slice(0, 29)}...` : file.name;
        if (uploadTitle) uploadTitle.textContent = `✓ ${shortName}`;
        if (uploadSub) uploadSub.textContent = `${sizeMb.toFixed(2)} MB · Ready to upload`;
      });
    }

    /* Live Supabase Upload + T-Shirt Order Insert */
    if (orderForm) {
      const nameInput = document.getElementById('tshirt-name');
      const phoneInput = document.getElementById('tshirt-phone');
      const deptInput = document.getElementById('tshirt-roll');
      const submitBtn = document.getElementById('tshirt-submit-btn');

      const setErr = (input, msg) => {
        const field = input.closest('.float-field');
        if (!field) return;
        field.classList.add('is-invalid');
        let errEl = field.querySelector('.field-error');
        if (!errEl) {
          errEl = document.createElement('span');
          errEl.className = 'field-error';
          field.appendChild(errEl);
        }
        errEl.textContent = msg;
      };

      const clearErr = (input) => {
        const field = input.closest('.float-field');
        if (!field) return;
        field.classList.remove('is-invalid');
        const errEl = field.querySelector('.field-error');
        if (errEl) errEl.textContent = '';
      };

      [nameInput, phoneInput].forEach((inp) => {
        if (inp) inp.addEventListener('input', () => clearErr(inp));
      });

      orderForm.addEventListener('submit', async (event) => {
        event.preventDefault();
        let valid = true;

        if (!nameInput || nameInput.value.trim().length < 2) {
          if (nameInput) setErr(nameInput, 'Enter your full name');
          valid = false;
        }

        const digits = phoneInput ? phoneInput.value.replace(/\D/g, '') : '';
        if (digits.length < 10 || digits.length > 13) {
          if (phoneInput) setErr(phoneInput, 'Enter a valid 10-digit mobile number');
          valid = false;
        }

        const file = fileInput && fileInput.files ? fileInput.files[0] : null;
        const mime = file ? resolveImageMime(file) : null;
        if (!file || !mime) {
          if (dropzone) dropzone.classList.add('is-invalid');
          valid = false;
        }

        if (!valid) {
          if (!prefersReducedMotion()) {
            orderForm.classList.remove('shake-error');
            void orderForm.offsetWidth;
            orderForm.classList.add('shake-error');
          }
          showToast('Complete all details and attach a PNG/JPG/WEBP payment screenshot.', 'error');
          return;
        }

        if (!db?.isConfigured) {
          showToast('Paste your Supabase URL & Publishable Key in supabase-config.js first.', 'error');
          return;
        }

        const size = orderForm.querySelector('input[name="tshirt_size"]:checked')?.value || 'M';
        const btnSpan = submitBtn?.querySelector('span');
        const originalText = btnSpan ? btnSpan.textContent : 'Place T-Shirt Order · ₹339';

        if (submitBtn) submitBtn.disabled = true;
        if (btnSpan) btnSpan.textContent = 'Uploading Screenshot...';

        try {
          const orderRef = generateRefCode('MT8-TEE', 5);
          const ext = mime === 'image/png' ? 'png' : mime === 'image/webp' ? 'webp' : 'jpg';
          const storagePath = `receipts/${orderRef}-${Date.now()}.${ext}`;

          /* 1. Upload UPI payment screenshot to private tshirt-receipts bucket */
          const { error: uploadError } = await db.client.storage
            .from('tshirt-receipts')
            .upload(storagePath, file, {
              contentType: mime,
              cacheControl: '3600',
              upsert: false
            });

          if (uploadError) {
            throw new Error(uploadError.message || 'Screenshot upload failed.');
          }

          if (btnSpan) btnSpan.textContent = 'Saving Order...';

          /* 2. Attach user_id if signed in (guests stay null per RLS policy) */
          const { data: sessionData } = await db.client.auth.getSession();
          const authUserId = sessionData?.session?.user?.id || null;

          /* 3. Insert order row (no .select() so anon guests pass anti-scraping RLS) */
          const { error: insertError } = await db.client.from('tshirt_orders').insert({
            order_ref: orderRef,
            user_id: authUserId,
            full_name: nameInput.value.trim(),
            phone: phoneInput.value.trim(),
            department: deptInput ? deptInput.value.trim() : '',
            size,
            amount_inr: CONFIG.TSHIRT_PRICE_INR,
            screenshot_path: storagePath,
            payment_status: 'pending'
          });

          if (insertError) {
            throw new Error(insertError.message || 'Order could not be saved.');
          }

          orderForm.reset();
          resetDropzone();
          showToast(
            `Order ${orderRef} saved (Size ${size})! Finance team will verify your UPI receipt.`,
            'success'
          );
        } catch (err) {
          showToast(err.message || 'Something went wrong submitting your T-shirt order.', 'error');
        } finally {
          if (submitBtn) submitBtn.disabled = false;
          if (btnSpan) btnSpan.textContent = originalText;
        }
      });
    }
  }

  /* ------------------------------------------------------------------------
     11. INTERACTIVE AUTH PORTAL — LIVE SUPABASE EMAIL, GOOGLE & PASSWORD RESET
     ------------------------------------------------------------------------ */
  function buildForgotPasswordModal(db) {
    let modal = document.getElementById('forgot-password-modal');
    if (modal) return modal;

    modal = document.createElement('div');
    modal.id = 'forgot-password-modal';
    modal.className = 'glass-modal-backdrop';
    modal.setAttribute('role', 'dialog');
    modal.setAttribute('aria-modal', 'true');
    modal.setAttribute('aria-labelledby', 'forgot-modal-title');
    modal.hidden = true;

    modal.innerHTML = `
      <div class="glass-modal-card glass-heavy size-modal-card">
        <div class="modal-top-bar">
          <div>
            <span class="mono-tag modal-kicker">ACCOUNT RECOVERY</span>
            <h3 id="forgot-modal-title">Reset Your Password</h3>
          </div>
          <button type="button" class="modal-close-btn glass" data-close-modal="forgot-password-modal" aria-label="Close password reset">✕</button>
        </div>

        <form class="modal-scroll-body" id="forgot-password-form" novalidate>
          <p class="modal-desc">
            Enter your registered email address and we will send you a secure one-click password reset link.
          </p>

          <div class="float-field">
            <input type="email" id="reset-email-input" placeholder=" " autocomplete="email" required />
            <label for="reset-email-input">Registered Email Address</label>
          </div>

          <button type="submit" class="btn-glass-primary btn-lg full-width" id="reset-submit-btn">
            <span>Send Reset Link</span>
          </button>
        </form>
      </div>
    `;

    document.body.appendChild(modal);

    const form = modal.querySelector('#forgot-password-form');
    const emailInput = modal.querySelector('#reset-email-input');
    const submitBtn = modal.querySelector('#reset-submit-btn');

    form.addEventListener('submit', async (event) => {
      event.preventDefault();
      const email = emailInput.value.trim();

      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
        showToast('Enter a valid email address.', 'error');
        return;
      }

      if (!db?.isConfigured) {
        showToast('Add your Supabase URL & Key in supabase-config.js first.', 'error');
        return;
      }

      const redirectTo = db.getRedirectUrl('#login');
      if (!redirectTo) {
        showToast('Open the site via http://localhost:5500 (Live Server) to send reset links.', 'error');
        return;
      }

      const btnSpan = submitBtn.querySelector('span');
      submitBtn.disabled = true;
      if (btnSpan) btnSpan.textContent = 'Sending Link...';

      const { error } = await db.client.auth.resetPasswordForEmail(email, { redirectTo });

      submitBtn.disabled = false;
      if (btnSpan) btnSpan.textContent = 'Send Reset Link';

      if (error) {
        showToast(error.message || 'Could not send reset email. Try again.', 'error');
        return;
      }

      form.reset();
      closeModal(modal);
      showToast(`Password reset link sent to ${email}. Check your inbox!`, 'success');
    });

    return modal;
  }

  function buildNewPasswordModal(db) {
    let modal = document.getElementById('new-password-modal');
    if (modal) return modal;

    modal = document.createElement('div');
    modal.id = 'new-password-modal';
    modal.className = 'glass-modal-backdrop';
    modal.setAttribute('role', 'dialog');
    modal.setAttribute('aria-modal', 'true');
    modal.setAttribute('aria-labelledby', 'new-pw-modal-title');
    modal.hidden = true;

    modal.innerHTML = `
      <div class="glass-modal-card glass-heavy size-modal-card">
        <div class="modal-top-bar">
          <div>
            <span class="mono-tag modal-kicker">PASSWORD RECOVERY</span>
            <h3 id="new-pw-modal-title">Set a New Password</h3>
          </div>
          <button type="button" class="modal-close-btn glass" data-close-modal="new-password-modal" aria-label="Close">✕</button>
        </div>

        <form class="modal-scroll-body" id="new-password-form" novalidate>
          <p class="modal-desc">Choose a strong new password (at least 6 characters) for your METALLUM 8.0 account.</p>

          <div class="float-field">
            <input type="password" id="new-pw-input" placeholder=" " autocomplete="new-password" required />
            <label for="new-pw-input">New Password</label>
          </div>

          <div class="float-field">
            <input type="password" id="new-pw-confirm" placeholder=" " autocomplete="new-password" required />
            <label for="new-pw-confirm">Confirm New Password</label>
          </div>

          <button type="submit" class="btn-glass-primary btn-lg full-width" id="new-pw-submit">
            <span>Update Password</span>
          </button>
        </form>
      </div>
    `;

    document.body.appendChild(modal);

    const form = modal.querySelector('#new-password-form');
    const pw1 = modal.querySelector('#new-pw-input');
    const pw2 = modal.querySelector('#new-pw-confirm');
    const submitBtn = modal.querySelector('#new-pw-submit');

    form.addEventListener('submit', async (event) => {
      event.preventDefault();
      if (!pw1.value || pw1.value.length < 6) {
        showToast('New password must be at least 6 characters.', 'error');
        return;
      }
      if (pw1.value !== pw2.value) {
        showToast('Passwords do not match.', 'error');
        return;
      }

      const btnSpan = submitBtn.querySelector('span');
      submitBtn.disabled = true;
      if (btnSpan) btnSpan.textContent = 'Updating...';

      const { error } = await db.client.auth.updateUser({ password: pw1.value });

      submitBtn.disabled = false;
      if (btnSpan) btnSpan.textContent = 'Update Password';

      if (error) {
        showToast(error.message || 'Could not update password.', 'error');
        return;
      }

      form.reset();
      closeModal(modal);
      showToast('Password updated! You are now signed in.', 'success');
    });

    return modal;
  }

  function initAuthPortal() {
    const db = window.METALLUM_DB;
    const authConsole = document.querySelector('.auth-console');
    const loginForm = document.getElementById('login-form');
    const signupForm = document.getElementById('signup-form');
    const navLoginBtn = document.querySelector('.nav-login-btn');
    const navLoginText = navLoginBtn?.querySelector('span');

    const EYE_OPEN_SVG = `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/></svg>`;
    const EYE_OFF_SVG = `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10.73 5.08A10.43 10.43 0 0 1 12 5c6.4 0 10 7 10 7a13.16 13.16 0 0 1-1.67 2.68"/><path d="M6.61 6.61A13.526 13.526 0 0 0 2 12s3.6 7 10 7a9.74 9.74 0 0 0 5.39-1.61"/><line x1="2" y1="2" x2="22" y2="22"/><path d="M14.12 14.12a3 3 0 1 1-4.24-4.24"/></svg>`;

    /* Inject Show/Hide Password eye toggles */
    document.querySelectorAll('.float-field input[type="password"]').forEach((input) => {
      const wrapper = input.closest('.float-field');
      if (!wrapper || wrapper.querySelector('.pw-toggle-btn')) return;

      wrapper.classList.add('has-pw-toggle');
      const toggleBtn = document.createElement('button');
      toggleBtn.type = 'button';
      toggleBtn.className = 'pw-toggle-btn';
      toggleBtn.setAttribute('aria-label', 'Show password');
      toggleBtn.innerHTML = EYE_OPEN_SVG;

      toggleBtn.addEventListener('click', () => {
        const isHidden = input.type === 'password';
        input.type = isHidden ? 'text' : 'password';
        toggleBtn.innerHTML = isHidden ? EYE_OFF_SVG : EYE_OPEN_SVG;
        toggleBtn.setAttribute('aria-label', isHidden ? 'Hide password' : 'Show password');
        input.focus();
      });

      wrapper.appendChild(toggleBtn);
    });

    /* Live Password Strength Meter on Sign Up */
    const signupPassword = document.getElementById('signup-password');
    if (signupPassword && signupPassword.closest('.float-field')) {
      const meter = document.createElement('div');
      meter.className = 'pw-strength';
      meter.innerHTML = `
        <div class="pw-strength-bar"><span class="pw-strength-fill"></span></div>
        <span class="pw-strength-label mono-tag"></span>
      `;
      signupPassword.closest('.float-field').insertAdjacentElement('afterend', meter);

      const fill = meter.querySelector('.pw-strength-fill');
      const label = meter.querySelector('.pw-strength-label');

      signupPassword.addEventListener('input', () => {
        const val = signupPassword.value;
        if (!val) {
          meter.classList.remove('is-active');
          fill.style.width = '0%';
          label.textContent = '';
          return;
        }

        meter.classList.add('is-active');
        let score = 0;
        if (val.length >= 6) score += 1;
        if (val.length >= 10) score += 1;
        if (/[A-Z]/.test(val) && /[a-z]/.test(val)) score += 1;
        if (/\d/.test(val) && /[^A-Za-z0-9]/.test(val)) score += 1;

        const levels = [
          { w: '25%', text: 'WEAK', color: '#ff4d79' },
          { w: '50%', text: 'FAIR', color: '#ff8a3d' },
          { w: '75%', text: 'STRONG', color: '#38e8ff' },
          { w: '100%', text: 'ALLOY-GRADE', color: '#22c55e' }
        ];
        const stage = levels[Math.min(Math.max(score - 1, 0), levels.length - 1)];
        fill.style.width = stage.w;
        fill.style.background = stage.color;
        label.textContent = stage.text;
        label.style.color = stage.color;
      });
    }

    /* Active Session Banner inside the Auth Console */
    let sessionBanner = null;
    if (authConsole) {
      sessionBanner = document.createElement('div');
      sessionBanner.className = 'glass';
      sessionBanner.style.cssText =
        'display:none;padding:1rem 1.15rem;border-radius:18px;gap:0.65rem;flex-direction:column;';
      authConsole.insertBefore(sessionBanner, authConsole.firstElementChild);
    }

    const renderSessionBanner = (user, registeredList = null) => {
      if (!sessionBanner) return;
      if (!user) {
        sessionBanner.style.display = 'none';
        sessionBanner.innerHTML = '';
        return;
      }

      const events = Array.isArray(registeredList) ? registeredList : getRegisteredEvents();
      sessionBanner.style.display = 'flex';
      sessionBanner.innerHTML = '';

      const topRow = document.createElement('div');
      topRow.style.cssText =
        'display:flex;align-items:center;justify-content:space-between;gap:0.75rem;flex-wrap:wrap;';

      const infoWrap = document.createElement('div');
      const idTag = document.createElement('span');
      idTag.className = 'live-chip';
      const roleSuffix = user.isAdmin ? ' · ADMIN' : user.provider ? ` · ${user.provider}` : '';
      idTag.textContent = `${user.id}${roleSuffix}`;

      const nameLine = document.createElement('strong');
      nameLine.style.cssText = 'display:block;margin-top:0.35rem;font-size:0.96rem;';
      nameLine.textContent = `Signed in as ${user.name}`;

      infoWrap.append(idTag, nameLine);

      const actionWrap = document.createElement('div');
      actionWrap.style.cssText = 'display:flex;align-items:center;gap:0.45rem;';

      if (user.isAdmin) {
        const adminLink = document.createElement('a');
        adminLink.href = 'admin/index.html';
        adminLink.className = 'btn-glass-primary btn-sm';
        adminLink.textContent = 'Admin Panel';
        actionWrap.appendChild(adminLink);
      }

      const signOutBtn = document.createElement('button');
      signOutBtn.type = 'button';
      signOutBtn.className = 'btn-glass-ghost btn-sm';
      signOutBtn.textContent = 'Sign Out';
      signOutBtn.addEventListener('click', async () => {
        signOutBtn.disabled = true;
        if (db?.isConfigured) {
          await db.client.auth.signOut();
          db.clearCachedSession();
        } else {
          clearSessionUser();
        }
        syncSessionUI(null);
        showToast('Signed out of METALLUM 8.0 Portal.', 'info');
      });

      actionWrap.appendChild(signOutBtn);
      topRow.append(infoWrap, actionWrap);
      sessionBanner.appendChild(topRow);

      if (events.length) {
        const regLine = document.createElement('p');
        regLine.style.cssText = 'font-size:0.8rem;color:var(--text-secondary);line-height:1.45;';
        regLine.textContent = `Active Entries (${events.length}): ${events.join(' · ')}`;
        sessionBanner.appendChild(regLine);
      }
    };

    syncSessionUI = (user, registeredList = null) => {
      if (navLoginBtn && navLoginText) {
        if (user && user.name) {
          const firstName = user.name.trim().split(/\s+/)[0].slice(0, 10);
          navLoginText.textContent = firstName;
          navLoginBtn.setAttribute('title', `Signed in as ${user.name} (${user.id})`);
           document.querySelectorAll('.nav-login-btn').forEach((btn) => {
              btn.classList.add('is-logged-in');
              btn.setAttribute('href', 'profile/index.html');
              btn.setAttribute('title', 'Open My Metallum Pass');
            });
        } else {
          navLoginText.textContent = 'Login';
          navLoginBtn.setAttribute('title', 'Login / Register');
           document.querySelectorAll('.nav-login-btn').forEach((btn) => {
              btn.classList.remove('is-logged-in');
              btn.setAttribute('href', '#login');
              btn.removeAttribute('title');
            });
        }
      }
      renderSessionBanner(user, registeredList);
    };

    /* Hydrate Live Session + Profile from Supabase */
    let activeUid = null;
     let authGuardPromise = null;

    const cleanOAuthUrl = () => {
      if (
        window.history?.replaceState &&
        (window.location.search.includes('code=') || window.location.hash.includes('access_token='))
      ) {
        window.history.replaceState(null, '', `${window.location.pathname}#login`);
      }
    };

    const hydrateFromAuthUser = async (authUser, announce = false) => {
      if (!authUser || !db?.isConfigured) {
        activeUid = null;
        if (db?.clearCachedSession) db.clearCachedSession();
        syncSessionUI(null);
        return;
      }

      /* Guard: reject brand-new Google OAuth accounts created from the Login tab */
      const authIntent = safeStore.get(window.sessionStorage, 'metallum_auth_intent');
      if (authIntent === 'login' && !authGuardPromise) {
        safeStore.remove(window.sessionStorage, 'metallum_auth_intent');
        authGuardPromise = (async () => {
          const { data: wasRejected, error: rpcError } = await db.client.rpc('reject_if_unregistered_login');
          if (!rpcError && wasRejected) {
            await db.client.auth.signOut();
            db.clearCachedSession?.();
            syncSessionUI(null);
            cleanOAuthUrl();
            const signupRadio = document.getElementById('mode-signup');
            if (signupRadio) signupRadio.checked = true;
            showToast('No account found for this email. Please Sign Up first.', 'error');
            return true;
          }
          return false;
        })().finally(() => {
          authGuardPromise = null;
        });
      } else if (authIntent) {
        safeStore.remove(window.sessionStorage, 'metallum_auth_intent');
      }

      if (authGuardPromise) {
        const rejected = await authGuardPromise;
        if (rejected) return;
      }

      const isNewSignIn = activeUid !== authUser.id;
      activeUid = authUser.id;

      const profile = await db.fetchProfile(authUser);
      const activity = await db.fetchUserActivity(authUser);
      syncSessionUI(profile, activity);
      cleanOAuthUrl();

      if (announce && isNewSignIn && profile) {
        showToast(`Welcome, ${profile.name}! Your Metallum ID is ${profile.id}`, 'success');
      }
    };

    /* Wire Supabase Auth State Listener (Handles Google OAuth Return & Password Recovery) */
    const newPasswordModal = buildNewPasswordModal(db);

    if (db?.isConfigured) {
      db.client.auth.getSession().then(({ data }) => {
        if (data?.session?.user) {
          hydrateFromAuthUser(data.session.user, false);
        } else {
          db.clearCachedSession();
          syncSessionUI(null);
        }
      });

      db.client.auth.onAuthStateChange((event, session) => {
        if (event === 'PASSWORD_RECOVERY') {
          openModal(newPasswordModal);
          return;
        }
        if (event === 'SIGNED_IN' && session?.user) {
          hydrateFromAuthUser(session.user, true);
        } else if (event === 'SIGNED_OUT') {
          activeUid = null;
          db.clearCachedSession();
          syncSessionUI(null);
        }
      });
    } else {
      syncSessionUI(getSessionUser());
    }

    /* Field Validation Helpers */
    const setFieldError = (input, message) => {
      const field = input.closest('.float-field');
      if (!field) return;
      field.classList.add('is-invalid');
      let errEl = field.querySelector('.field-error');
      if (!errEl) {
        errEl = document.createElement('span');
        errEl.className = 'field-error';
        field.appendChild(errEl);
      }
      errEl.textContent = message;
    };

    const clearFieldError = (input) => {
      const field = input.closest('.float-field');
      if (!field) return;
      field.classList.remove('is-invalid');
      const errEl = field.querySelector('.field-error');
      if (errEl) errEl.textContent = '';
    };

    document.querySelectorAll('#login .float-field input').forEach((input) => {
      input.addEventListener('input', () => clearFieldError(input));
    });

    const isValidEmail = (val) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(val.trim());
    const isValidPhone = (val) => {
      const digits = val.replace(/\D/g, '');
      return digits.length >= 10 && digits.length <= 13;
    };

    const triggerShake = (form) => {
      if (prefersReducedMotion()) return;
      form.classList.remove('shake-error');
      void form.offsetWidth;
      form.classList.add('shake-error');
    };

    /* Capture Forgot Password Click Before Smooth Anchor Scroll Runs */
    const forgotModal = buildForgotPasswordModal(db);
    document.addEventListener(
      'click',
      (event) => {
        if (!(event.target instanceof Element)) return;
        const forgotLink = event.target.closest('.forgot-link');
        if (!forgotLink) return;

        event.preventDefault();
        event.stopImmediatePropagation();
        openModal(forgotModal);

        const loginEmailVal = document.getElementById('login-email')?.value?.trim() || '';
        const resetInput = forgotModal.querySelector('#reset-email-input');
        if (resetInput) {
          if (isValidEmail(loginEmailVal)) resetInput.value = loginEmailVal;
          setTimeout(() => resetInput.focus(), 140);
        }
      },
      true
    );

    /* Real Log In Form Submit */
    if (loginForm) {
      loginForm.addEventListener('submit', async (event) => {
        event.preventDefault();
        const emailInput = document.getElementById('login-email');
        const passInput = document.getElementById('login-password');
        const submitBtn = loginForm.querySelector('.auth-submit-btn');
        const submitText = submitBtn?.querySelector('span');

        const email = emailInput.value.trim();
        let valid = true;

        if (/^MT27-/i.test(email)) {
          setFieldError(emailInput, 'Sign in using your registered Email (your Metallum ID loads automatically)');
          valid = false;
        } else if (!isValidEmail(email)) {
          setFieldError(emailInput, 'Enter a valid email address');
          valid = false;
        }

        if (!passInput.value || passInput.value.length < 6) {
          setFieldError(passInput, 'Password must be at least 6 characters');
          valid = false;
        }

        if (!valid) {
          triggerShake(loginForm);
          showToast('Please fix the highlighted fields to sign in.', 'error');
          return;
        }

        if (!db?.isConfigured) {
          showToast('Paste your Supabase URL & Publishable Key in supabase-config.js first.', 'error');
          return;
        }

        const originalLabel = submitText ? submitText.textContent : 'Enter Metallum 8.0';
        if (submitBtn) submitBtn.disabled = true;
        if (submitText) submitText.textContent = 'Signing In...';

        const { data, error } = await db.client.auth.signInWithPassword({
          email,
          password: passInput.value
        });

        if (submitBtn) submitBtn.disabled = false;
        if (submitText) submitText.textContent = originalLabel;

        if (error) {
          triggerShake(loginForm);
          const msg = error.message?.toLowerCase().includes('email not confirmed')
            ? 'Please verify your email from the confirmation link we sent you.'
            : error.message || 'Invalid email or password.';
          showToast(msg, 'error');
          return;
        }

        loginForm.reset();
        if (data?.user) {
          await hydrateFromAuthUser(data.user, true);
        }
      });
    }

    /* Real Sign Up Form Submit (Triggers Auto MT27-XXXXX Creation in Postgres) */
    if (signupForm) {
      signupForm.addEventListener('submit', async (event) => {
        event.preventDefault();
        const nameInput = document.getElementById('signup-name');
        const emailInput = document.getElementById('signup-email');
        const phoneInput = document.getElementById('signup-phone');
        const collegeInput = document.getElementById('signup-college');
        const passInput = document.getElementById('signup-password');
        const submitBtn = signupForm.querySelector('.auth-submit-btn');
        const submitText = submitBtn?.querySelector('span');

        let valid = true;

        if (!nameInput.value.trim() || nameInput.value.trim().length < 2) {
          setFieldError(nameInput, 'Enter your full name');
          valid = false;
        }
        if (!isValidEmail(emailInput.value)) {
          setFieldError(emailInput, 'Enter a valid email address');
          valid = false;
        }
        if (!isValidPhone(phoneInput.value)) {
          setFieldError(phoneInput, 'Enter a valid 10-digit phone number');
          valid = false;
        }
        if (!collegeInput.value.trim() || collegeInput.value.trim().length < 2) {
          setFieldError(collegeInput, 'Enter your college or organisation');
          valid = false;
        }
        if (!passInput.value || passInput.value.length < 6) {
          setFieldError(passInput, 'Use at least 6 characters');
          valid = false;
        }

        if (!valid) {
          triggerShake(signupForm);
          showToast('Check the highlighted fields to forge your Metallum ID.', 'error');
          return;
        }

        if (!db?.isConfigured) {
          showToast('Paste your Supabase URL & Publishable Key in supabase-config.js first.', 'error');
          return;
        }

        const originalLabel = submitText ? submitText.textContent : 'Forge My Account';
        if (submitBtn) submitBtn.disabled = true;
        if (submitText) submitText.textContent = 'Forging Metallum ID...';

        const redirectTo = db.getRedirectUrl('#login');
         const metallumId = generateRefCode('MT27', 5);
        const { data, error } = await db.client.auth.signUp({
          email: emailInput.value.trim(),
          password: passInput.value,
          options: {
            emailRedirectTo: redirectTo || undefined,
            data: {
               metallum_id: metallumId,
              full_name: nameInput.value.trim(),
              phone: phoneInput.value.trim(),
              college: collegeInput.value.trim(),
              role: signupForm.querySelector('input[name="role"]:checked')?.value || 'external'
            }
          }
        });

        if (submitBtn) submitBtn.disabled = false;
        if (submitText) submitText.textContent = originalLabel;

        if (error) {
          triggerShake(signupForm);
          showToast(error.message || 'Sign up failed. Try again.', 'error');
          return;
        }

        signupForm.reset();
        const meter = signupForm.querySelector('.pw-strength');
        if (meter) meter.classList.remove('is-active');

        /* If Confirm Email is ON, session is null until the user clicks their email link */
        if (data?.session?.user) {
          await hydrateFromAuthUser(data.session.user, true);
        } else {
          const loginRadio = document.getElementById('mode-login');
          if (loginRadio) loginRadio.checked = true;
          showToast('Account created! Check your email inbox to confirm and activate your Metallum ID.', 'success');
        }
      });
    }

    /* Real Google OAuth Sign-In (Both Log In & Sign Up buttons) */
    document.querySelectorAll('.btn-google-auth[data-provider="google"]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        if (!db?.isConfigured) {
          showToast('Paste your Supabase URL & Publishable Key in supabase-config.js first.', 'error');
          return;
        }

        const redirectTo = db.getRedirectUrl('#login');
        if (!redirectTo) {
          showToast('Run your site via http://localhost:5500 (VS Code Live Server) for Google OAuth.', 'error');
          return;
        }

        const labelSpan = btn.querySelector('span');
        const originalText = labelSpan ? labelSpan.textContent : 'Continue with Google';
        btn.disabled = true;
        if (labelSpan) labelSpan.textContent = 'Redirecting to Google...';

         /* Detect whether the user clicked from the Sign Up tab or the Login tab */
         const signupRadio = document.getElementById('mode-signup');
         const isSignup =
           Boolean(btn.closest('#signup-form')) ||
            (!btn.closest('#login-form') && Boolean(signupRadio?.checked));
         
         safeStore.set(window.sessionStorage, 'metallum_auth_intent', isSignup ? 'signup' : 'login');
         
        const { error } = await db.client.auth.signInWithOAuth({
          provider: 'google',
          options: {
            redirectTo,
            queryParams: {
              prompt: 'select_account'
            }
          }
        });

        if (error) {
          btn.disabled = false;
          if (labelSpan) labelSpan.textContent = originalText;
          showToast(error.message || 'Google Sign-In failed.', 'error');
        }
      });
    });
  }

  /* ------------------------------------------------------------------------
     12. BOOTSTRAP ALL MODULES SAFELY
     ------------------------------------------------------------------------ */
  const boot = () => {
    initModals();
    initImageFallbacks();
    initThemeWave();
    initNavigation();
    initCountdown();
    initScrollEffects();
    initGlassTilt();
    initEventsAndTeam();
    initTshirtSection();
    initAuthPortal();
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
