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

  /* Pending event selection if user clicks Register before signing in */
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
     2. UNIFIED LIQUID-GLASS MODAL MANAGER
     ------------------------------------------------------------------------ */
  const modalTimers = new WeakMap();

  function openModal(modalEl) {
    if (!modalEl) return;
    const existingTimer = modalTimers.get(modalEl);
    if (existingTimer) {
      clearTimeout(existingTimer);
      modalTimers.delete(modalEl);
    }
    modalEl.hidden = false;
    void modalEl.offsetWidth;
    modalEl.classList.add('is-open');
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
      if (navToggle && navToggle.checked && navDock && !navDock.contains(event.target)) {
        closeDrawer();
      }
    });

    /* Close menu on Escape key */
    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape') closeDrawer();
    });

    /* Smooth anchor scrolling for all internal hash links */
    document.querySelectorAll('a[href^="#"]').forEach((anchor) => {
      anchor.addEventListener('click', (event) => {
        const hash = anchor.getAttribute('href');
        if (!hash || hash === '#') return;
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
     9. EVENTS: MORE INFO MODAL, REGISTER FLOW & TEAM TIER STAGGER
     ------------------------------------------------------------------------ */
  let syncSessionUI = () => {};

  function handleEventRegistration(eventName) {
    if (!eventName) return;
    const user = getSessionUser();

    if (user) {
      const added = addRegisteredEvent(eventName);
      syncSessionUI(user);
      if (added) {
        showToast(`Registered for ${eventName} under ${user.id}!`, 'success');
      } else {
        showToast(`You are already registered for ${eventName} (${user.id}).`, 'info');
      }
      return;
    }

    pendingRegistrationEvent = eventName;
    const signupRadio = document.getElementById('mode-signup');
    if (signupRadio) signupRadio.checked = true;

    scrollToHash('#login');
    showToast(`Sign in or create your Metallum ID to register for ${eventName}.`, 'info');
  }

  function initEventsAndTeam() {
    const eventModal = document.getElementById('event-info-modal');
    const modalKicker = document.getElementById('event-modal-kicker');
    const modalTitle = document.getElementById('event-modal-title');
    const modalBody = document.getElementById('event-modal-body');
    const modalRegisterBtn = document.getElementById('event-modal-register-btn');

    /* Open "More Info" Modal from each event card's <template> */
    document.querySelectorAll('.btn-event-info[data-event-info]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const card = btn.closest('.event-card');
        if (!card || !eventModal || !modalBody) return;

        const title = card.querySelector('.event-body h3')?.textContent?.trim() || 'Event Details';
        const badge = card.querySelector('.poster-badge')?.textContent?.trim() || 'METALLUM 8.0 EVENT';
        const template = card.querySelector('.event-details-template');

        if (modalKicker) modalKicker.textContent = badge;
        if (modalTitle) modalTitle.textContent = title;

        modalBody.innerHTML = '';
        if (template && template.content) {
          modalBody.appendChild(template.content.cloneNode(true));
        }

        if (modalRegisterBtn) {
          modalRegisterBtn.setAttribute('data-event-register', title);
        }

        openModal(eventModal);
      });
    });

    /* Handle "Register" buttons on Event Cards */
    document.querySelectorAll('.btn-event-register[data-event-register]').forEach((btn) => {
      btn.addEventListener('click', (event) => {
        const eventName = btn.getAttribute('data-event-register');
        const user = getSessionUser();
        if (user) {
          event.preventDefault();
        }
        handleEventRegistration(eventName);
      });
    });

    /* Handle "Register Now" button inside the More Info Modal */
    if (modalRegisterBtn) {
      modalRegisterBtn.addEventListener('click', (event) => {
        event.preventDefault();
        const eventName = modalRegisterBtn.getAttribute('data-event-register');
        closeModal(eventModal);
        setTimeout(() => handleEventRegistration(eventName), 220);
      });
    }

    /* Accommodation Book button handoff */
    const stayBtn = document.querySelector('.stay-pass-card .btn-glass-primary');
    if (stayBtn) {
      stayBtn.addEventListener('click', (event) => {
        const user = getSessionUser();
        if (user) {
          event.preventDefault();
          addRegisteredEvent('Campus Accommodation (₹799)');
          syncSessionUI(user);
          showToast(`Accommodation Pass reserved for ${user.name} (${user.id})!`, 'success');
        } else {
          pendingRegistrationEvent = 'Campus Accommodation (₹799)';
          const signupRadio = document.getElementById('mode-signup');
          if (signupRadio) signupRadio.checked = true;
          showToast('Sign in or forge your Metallum ID to book the ₹799 Stay Pass.', 'info');
        }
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
     10. OFFICIAL METALLUM T-SHIRT MERCHANDISE & UPI ORDER FLOW (#tshirt)
     ------------------------------------------------------------------------ */
  function initTshirtSection() {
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

        if (!file.type.startsWith('image/')) {
          fileInput.value = '';
          resetDropzone();
          dropzone.classList.add('is-invalid');
          showToast('Please upload an image file (PNG, JPG, or WEBP).', 'error');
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
        if (uploadSub) uploadSub.textContent = `${sizeMb.toFixed(2)} MB · Ready to submit`;
      });
    }

    /* Validate & Submit T-Shirt Order Form */
    if (orderForm) {
      const nameInput = document.getElementById('tshirt-name');
      const phoneInput = document.getElementById('tshirt-phone');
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

      orderForm.addEventListener('submit', (event) => {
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

        const hasScreenshot = Boolean(fileInput && fileInput.files && fileInput.files.length > 0);
        if (!hasScreenshot) {
          if (dropzone) dropzone.classList.add('is-invalid');
          valid = false;
        }

        if (!valid) {
          if (!prefersReducedMotion()) {
            orderForm.classList.remove('shake-error');
            void orderForm.offsetWidth;
            orderForm.classList.add('shake-error');
          }
          showToast('Complete all details and attach your UPI payment screenshot.', 'error');
          return;
        }

        const size = orderForm.querySelector('input[name="tshirt_size"]:checked')?.value || 'M';
        const btnSpan = submitBtn?.querySelector('span');
        const originalText = btnSpan ? btnSpan.textContent : 'Place T-Shirt Order · ₹339';

        if (submitBtn) submitBtn.disabled = true;
        if (btnSpan) btnSpan.textContent = 'Submitting Order...';

        setTimeout(() => {
          const orderRef = `MT8-TEE-${Math.floor(1000 + Math.random() * 9000)}`;
          if (submitBtn) submitBtn.disabled = false;
          if (btnSpan) btnSpan.textContent = originalText;

          orderForm.reset();
          resetDropzone();

          showToast(
            `Order ${orderRef} received (Size ${size})! We will verify your UPI payment soon.`,
            'success'
          );
        }, 700);
      });
    }
  }

  /* ------------------------------------------------------------------------
     11. INTERACTIVE AUTH PORTAL + WORKING GOOGLE SIGN-IN FLOW (#login)
     ------------------------------------------------------------------------ */
  function buildGooglePickerModal(onAccountSelect) {
    let modal = document.getElementById('google-auth-modal');
    if (modal) return modal;

    modal = document.createElement('div');
    modal.id = 'google-auth-modal';
    modal.className = 'glass-modal-backdrop';
    modal.setAttribute('role', 'dialog');
    modal.setAttribute('aria-modal', 'true');
    modal.setAttribute('aria-labelledby', 'google-modal-title');
    modal.hidden = true;

    modal.innerHTML = `
      <div class="glass-modal-card glass-heavy size-modal-card">
        <div class="modal-top-bar">
          <div style="display:flex;align-items:center;gap:0.75rem;">
            <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true">
              <path fill="#EA4335" d="M12 5.04c1.64 0 3.12.56 4.28 1.67l3.21-3.21C17.55 1.69 14.99.6 12 .6 7.36.6 3.35 3.26 1.4 7.14l3.75 2.91C6.05 7.21 8.78 5.04 12 5.04z"/>
              <path fill="#4285F4" d="M23.49 12.27c0-.85-.08-1.68-.22-2.47H12v4.68h6.44c-.28 1.5-1.13 2.77-2.4 3.63l3.7 2.87c2.16-1.99 3.75-4.93 3.75-8.71z"/>
              <path fill="#FBBC05" d="M5.15 14.05A7.01 7.01 0 0 1 4.78 12c0-.72.13-1.41.37-2.05L1.4 7.04A11.38 11.38 0 0 0 .6 12c0 1.84.44 3.58 1.22 5.12l3.33-3.07z"/>
              <path fill="#34A853" d="M12 23.4c3.24 0 5.96-1.07 7.95-2.91l-3.7-2.87c-1.07.72-2.45 1.15-4.25 1.15-3.22 0-5.95-2.17-6.85-5.08L1.82 16.76C3.78 20.69 7.6 23.4 12 23.4z"/>
            </svg>
            <div>
              <span class="mono-tag modal-kicker">SIGN IN WITH GOOGLE</span>
              <h3 id="google-modal-title">Continue to METALLUM 8.0</h3>
            </div>
          </div>
          <button type="button" class="modal-close-btn glass" data-close-modal="google-auth-modal" aria-label="Close Google Sign-In">✕</button>
        </div>

        <form class="modal-scroll-body" id="google-quick-form" novalidate>
          <p class="modal-desc">
            Enter your Google account details below to sign in instantly. (Once your backend OAuth Client ID is added to <code>CONFIG.GOOGLE_CLIENT_ID</code>, this connects directly to live Google OAuth.)
          </p>

          <div class="float-field">
            <input type="text" id="google-quick-name" placeholder=" " autocomplete="name" required />
            <label for="google-quick-name">Your Google Display Name</label>
          </div>

          <div class="float-field">
            <input type="email" id="google-quick-email" placeholder=" " autocomplete="email" required />
            <label for="google-quick-email">Gmail / Google Account Email</label>
          </div>

          <button type="submit" class="btn-glass-primary btn-lg full-width">
            <span>Continue with Google Account</span>
          </button>
        </form>
      </div>
    `;

    document.body.appendChild(modal);

    const quickForm = modal.querySelector('#google-quick-form');
    const gName = modal.querySelector('#google-quick-name');
    const gEmail = modal.querySelector('#google-quick-email');

    quickForm.addEventListener('submit', (event) => {
      event.preventDefault();
      const nameVal = gName.value.trim();
      const emailVal = gEmail.value.trim();
      const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(emailVal);

      if (nameVal.length < 2 || !emailOk) {
        showToast('Enter your name and a valid Google email address.', 'error');
        return;
      }

      closeModal(modal);
      quickForm.reset();
      onAccountSelect({ name: nameVal, email: emailVal, provider: 'Google' });
    });

    return modal;
  }

  function initAuthPortal() {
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

    const renderSessionBanner = (user) => {
      if (!sessionBanner) return;
      if (!user) {
        sessionBanner.style.display = 'none';
        sessionBanner.innerHTML = '';
        return;
      }

      const events = getRegisteredEvents();
      sessionBanner.style.display = 'flex';
      sessionBanner.innerHTML = '';

      const topRow = document.createElement('div');
      topRow.style.cssText =
        'display:flex;align-items:center;justify-content:space-between;gap:0.75rem;flex-wrap:wrap;';

      const infoWrap = document.createElement('div');
      const idTag = document.createElement('span');
      idTag.className = 'live-chip';
      idTag.textContent = `${user.id}${user.provider ? ` · ${user.provider}` : ''}`;

      const nameLine = document.createElement('strong');
      nameLine.style.cssText = 'display:block;margin-top:0.35rem;font-size:0.96rem;';
      nameLine.textContent = `Signed in as ${user.name}`;

      infoWrap.append(idTag, nameLine);

      const signOutBtn = document.createElement('button');
      signOutBtn.type = 'button';
      signOutBtn.className = 'btn-glass-ghost btn-sm';
      signOutBtn.textContent = 'Sign Out';
      signOutBtn.addEventListener('click', () => {
        clearSessionUser();
        syncSessionUI(null);
        showToast('Signed out of Metallum 8.0 Portal.', 'info');
      });

      topRow.append(infoWrap, signOutBtn);
      sessionBanner.appendChild(topRow);

      if (events.length) {
        const regLine = document.createElement('p');
        regLine.style.cssText = 'font-size:0.8rem;color:var(--text-secondary);line-height:1.45;';
        regLine.textContent = `Registered (${events.length}): ${events.join(', ')}`;
        sessionBanner.appendChild(regLine);
      }
    };

    syncSessionUI = (user) => {
      if (navLoginBtn && navLoginText) {
        if (user && user.name) {
          const firstName = user.name.trim().split(/\s+/)[0].slice(0, 10);
          navLoginText.textContent = firstName;
          navLoginBtn.setAttribute('title', `Signed in as ${user.name} (${user.id})`);
        } else {
          navLoginText.textContent = 'Login';
          navLoginBtn.setAttribute('title', 'Login / Register');
        }
      }
      renderSessionBanner(user);
    };

    const completeSignIn = (user, remember = true) => {
      saveSessionUser(user, remember);

      if (pendingRegistrationEvent) {
        const queued = pendingRegistrationEvent;
        pendingRegistrationEvent = null;
        addRegisteredEvent(queued);
        syncSessionUI(user);
        showToast(`Signed in as ${user.name} (${user.id}) & registered for ${queued}!`, 'success');
      } else {
        syncSessionUI(user);
        showToast(`Welcome, ${user.name}! Active Metallum ID: ${user.id}`, 'success');
      }
    };

    /* Restore existing session on load */
    syncSessionUI(getSessionUser());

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
    const isValidMetallumId = (val) => /^MT27-[A-Z0-9]{4,}$/i.test(val.trim());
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

    /* Log In Form Submit */
    if (loginForm) {
      loginForm.addEventListener('submit', (event) => {
        event.preventDefault();
        const emailInput = document.getElementById('login-email');
        const passInput = document.getElementById('login-password');
        const rememberInput = loginForm.querySelector('input[name="remember"]');
        const submitBtn = loginForm.querySelector('.auth-submit-btn');
        const submitText = submitBtn?.querySelector('span');

        let valid = true;
        const identifier = emailInput.value.trim();

        if (!identifier || (!isValidEmail(identifier) && !isValidMetallumId(identifier))) {
          setFieldError(emailInput, 'Enter a valid email or Metallum ID (e.g. MT27-4821)');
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

        const originalLabel = submitText ? submitText.textContent : 'Enter Metallum 8.0';
        if (submitBtn) submitBtn.disabled = true;
        if (submitText) submitText.textContent = 'Authenticating...';

        setTimeout(() => {
          const displayName = identifier.includes('@') ? identifier.split('@')[0] : identifier;
          const user = {
            name: displayName,
            email: identifier.includes('@') ? identifier : '',
            id: isValidMetallumId(identifier)
              ? identifier.toUpperCase()
              : `MT27-${Math.floor(1000 + Math.random() * 9000)}`
          };

          if (submitBtn) submitBtn.disabled = false;
          if (submitText) submitText.textContent = originalLabel;
          loginForm.reset();

          completeSignIn(user, Boolean(rememberInput?.checked));
        }, 600);
      });
    }

    /* Sign Up Form Submit */
    if (signupForm) {
      signupForm.addEventListener('submit', (event) => {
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

        const originalLabel = submitText ? submitText.textContent : 'Forge My Account';
        if (submitBtn) submitBtn.disabled = true;
        if (submitText) submitText.textContent = 'Forging Metallum ID...';

        setTimeout(() => {
          const user = {
            name: nameInput.value.trim(),
            email: emailInput.value.trim(),
            phone: phoneInput.value.trim(),
            college: collegeInput.value.trim(),
            role: signupForm.querySelector('input[name="role"]:checked')?.value || 'external',
            id: `MT27-${Math.floor(1000 + Math.random() * 9000)}`
          };

          if (submitBtn) submitBtn.disabled = false;
          if (submitText) submitText.textContent = originalLabel;
          signupForm.reset();

          const meter = signupForm.querySelector('.pw-strength');
          if (meter) meter.classList.remove('is-active');

          completeSignIn(user, true);
        }, 700);
      });
    }

    /* Working Google Sign-In Buttons (Both Log In & Sign Up panels) */
    const googleModal = buildGooglePickerModal(({ name, email, provider }) => {
      const user = {
        name,
        email,
        provider,
        id: `MT27-${Math.floor(1000 + Math.random() * 9000)}`
      };
      completeSignIn(user, true);
    });

    document.querySelectorAll('.btn-google-auth[data-provider="google"]').forEach((btn) => {
      btn.addEventListener('click', () => {
        /* If live Google Identity Services SDK + Client ID is configured later, launch it */
        if (
          CONFIG.GOOGLE_CLIENT_ID &&
          window.google &&
          window.google.accounts &&
          window.google.accounts.id
        ) {
          window.google.accounts.id.initialize({
            client_id: CONFIG.GOOGLE_CLIENT_ID,
            callback: (response) => {
              try {
                const payload = JSON.parse(atob(response.credential.split('.')[1]));
                completeSignIn(
                  {
                    name: payload.name || payload.email.split('@')[0],
                    email: payload.email,
                    provider: 'Google',
                    id: `MT27-${Math.floor(1000 + Math.random() * 9000)}`
                  },
                  true
                );
              } catch {
                showToast('Google verification failed. Please try again.', 'error');
              }
            }
          });
          window.google.accounts.id.prompt();
          return;
        }

        /* Interactive Frontend Google Sign-In Flow (Works immediately with zero backend) */
        openModal(googleModal);
        const nameField = googleModal.querySelector('#google-quick-name');
        if (nameField) setTimeout(() => nameField.focus(), 160);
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
