/* ==========================================================================
   METALLUM 8.0 (2027) — INTERACTIVE ENGINE
   Zero-dependency ES6+, Mobile-First & Safari/Chrome Safe
   ========================================================================== */
(() => {
  'use strict';

  const STORAGE_THEME_KEY = 'metallum8_theme';
  const STORAGE_USER_KEY = 'metallum8_session';

  /* Safe storage helpers (never crash in private browsing or file:// mode) */
  const safeStorage = {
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
    window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const supportsHoverPointer = () =>
    window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)').matches;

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

    const icons = {
      success: '✓',
      error: '!',
      info: '✦'
    };

    const toast = document.createElement('div');
    toast.className = `glass-toast toast-${type}`;
    toast.innerHTML = `
      <span class="toast-icon" aria-hidden="true">${icons[type] || icons.info}</span>
      <span class="toast-msg"></span>
    `;
    toast.querySelector('.toast-msg').textContent = message;
    toastContainer.appendChild(toast);

    /* Limit simultaneous toasts on small phone screens */
    while (toastContainer.children.length > 3) {
      toastContainer.firstElementChild.remove();
    }

    requestAnimationFrame(() => toast.classList.add('is-visible'));

    const dismiss = () => {
      toast.classList.remove('is-visible');
      setTimeout(() => toast.remove(), 420);
    };

    const timer = setTimeout(dismiss, 4000);
    toast.addEventListener('click', () => {
      clearTimeout(timer);
      dismiss();
    });
  }

  /* ------------------------------------------------------------------------
     2. THEME WAVE ORIGIN TRACKING & PERSISTENCE
     ------------------------------------------------------------------------ */
  function initThemeWave() {
    const themeSwitch = document.getElementById('theme-switch');
    const themeToggleLabel = document.querySelector('.theme-orb-toggle');
    if (!themeSwitch) return;

    const updateWaveOrigin = () => {
      if (!themeToggleLabel) return;
      const rect = themeToggleLabel.getBoundingClientRect();
      if (rect.width === 0 && rect.height === 0) return;
      const x = Math.round(rect.left + rect.width / 2);
      const y = Math.round(rect.top + rect.height / 2);
      document.documentElement.style.setProperty('--wave-x', `${x}px`);
      document.documentElement.style.setProperty('--wave-y', `${y}px`);
    };

    /* Restore saved theme cleanly on page load */
    const savedTheme = safeStorage.get(window.localStorage, STORAGE_THEME_KEY);
    if (savedTheme === 'light') {
      themeSwitch.checked = true;
    } else if (savedTheme === 'dark') {
      themeSwitch.checked = false;
    }

    updateWaveOrigin();
    window.addEventListener('resize', updateWaveOrigin, { passive: true });
    window.addEventListener('orientationchange', () => setTimeout(updateWaveOrigin, 120));

    themeSwitch.addEventListener('change', () => {
      updateWaveOrigin();
      const mode = themeSwitch.checked ? 'light' : 'dark';
      safeStorage.set(window.localStorage, STORAGE_THEME_KEY, mode);
      if (themeToggleLabel) {
        themeToggleLabel.setAttribute(
          'title',
          mode === 'light' ? 'Switch to Obsidian Dark Mode' : 'Switch to Frosted Light Mode'
        );
      }
    });
  }

  /* ------------------------------------------------------------------------
     3. MOBILE NAVIGATION DRAWER & ACTIVE SECTION HIGHLIGHT
     ------------------------------------------------------------------------ */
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

    /* Auto-close drawer when tapping any navigation link */
    document.querySelectorAll('.drawer-link, .nav-login-btn, .brand').forEach((link) => {
      link.addEventListener('click', closeDrawer);
    });

    /* Close when tapping outside the floating nav dock */
    document.addEventListener('click', (event) => {
      if (navToggle && navToggle.checked && navDock && !navDock.contains(event.target)) {
        closeDrawer();
      }
    });

    /* Close on Escape key */
    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape') closeDrawer();
    });

    /* Highlight active section pill while scrolling */
    const sections = Array.from(document.querySelectorAll('main section[id], footer[id]'));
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
      { rootMargin: '-30% 0px -58% 0px', threshold: 0.01 }
    );

    sections.forEach((section) => sectionObserver.observe(section));
  }

  /* ------------------------------------------------------------------------
     4. LIVE COUNTDOWN TO 01 FEB 2027 (DYNAMIC FROM data-target-date)
     ------------------------------------------------------------------------ */
  function initCountdown() {
    const grid = document.querySelector('.countdown-grid[data-target-date]');
    if (!grid) return;

    const targetDateStr = grid.getAttribute('data-target-date');
    const targetMs = Date.parse(targetDateStr);
    if (Number.isNaN(targetMs)) return;

    const units = {
      days: grid.querySelector('[data-unit="days"]'),
      hours: grid.querySelector('[data-unit="hours"]'),
      minutes: grid.querySelector('[data-unit="minutes"]'),
      seconds: grid.querySelector('[data-unit="seconds"]')
    };

    const liveChip = document.querySelector('.telemetry-card .live-chip');
    const prevValues = {};

    const updateUnit = (key, rawValue) => {
      const el = units[key];
      if (!el) return;
      const formatted = key === 'days' ? String(rawValue).padStart(2, '0') : String(rawValue).padStart(2, '0');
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

    let timerId = null;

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
      const days = Math.floor(totalSec / 86400);
      const hours = Math.floor((totalSec % 86400) / 3600);
      const minutes = Math.floor((totalSec % 3600) / 60);
      const seconds = totalSec % 60;

      updateUnit('days', days);
      updateUnit('hours', hours);
      updateUnit('minutes', minutes);
      updateUnit('seconds', seconds);
    };

    tick();
    timerId = setInterval(tick, 1000);
  }

  /* ------------------------------------------------------------------------
     5. SCROLL PROGRESS, ELEVATED NAVBAR & UNIVERSAL BOUNCY SCROLL REVEALS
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

        /* Subtle scroll-linked parallax drift for ambient glass orbs */
        if (!prefersReducedMotion() && orbs.length) {
          const factor = Math.min(scrollTop, 2400);
          orbs.forEach((orb, idx) => {
            const speed = (idx + 1) * 0.035;
            const direction = idx % 2 === 0 ? -1 : 1;
            orb.style.marginTop = `${(factor * speed * direction).toFixed(1)}px`;
          });
        }

        ticking = false;
      });
    };

    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });

    /* Universal fallback for bouncy .reveal-up cards (crucial for iOS Safari) */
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
          { rootMargin: '0px 0px -8% 0px', threshold: 0.08 }
        );

        revealEls.forEach((el) => revealObserver.observe(el));
      }
    }
  }

  /* ------------------------------------------------------------------------
     6. DESKTOP 3D LIQUID-GLASS TILT & DYNAMIC CURSOR SPOTLIGHT
     ------------------------------------------------------------------------ */
  function initGlassTilt() {
    if (!supportsHoverPointer() || prefersReducedMotion()) return;

    const tiltCards = document.querySelectorAll('[data-tilt="true"]');
    const MAX_TILT = 5.5;

    tiltCards.forEach((card) => {
      const isFloating = card.classList.contains('float-slow');

      card.addEventListener('pointermove', (event) => {
        const rect = card.getBoundingClientRect();
        if (!rect.width || !rect.height) return;

        const px = (event.clientX - rect.left) / rect.width;
        const py = (event.clientY - rect.top) / rect.height;

        card.style.setProperty('--mx', `${(px * 100).toFixed(1)}%`);
        card.style.setProperty('--my', `${(py * 100).toFixed(1)}%`);

        /* Skip transform override on continuously floating hero card to prevent jitter */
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
     7. EVENTS FILTER STAGGERED BOUNCE & QUICK-REGISTER HANDOFF
     ------------------------------------------------------------------------ */
  function initEventInteractions() {
    const filterInputs = document.querySelectorAll('input[name="event-filter"]');
    const eventCards = Array.from(document.querySelectorAll('.event-card'));

    filterInputs.forEach((radio) => {
      radio.addEventListener('change', () => {
        if (prefersReducedMotion()) return;
        let visibleIdx = 0;
        eventCards.forEach((card) => {
          const isVisible = window.getComputedStyle(card).display !== 'none';
          if (!isVisible) return;
          card.style.animation = 'none';
          void card.offsetWidth;
          card.style.animation = `cardPop 0.52s cubic-bezier(0.34, 1.56, 0.64, 1) ${visibleIdx * 55}ms both`;
          visibleIdx += 1;
        });
      });
    });

    /* When tapping an Event Register button or Book Accommodation, guide user into portal */
    const signupRadio = document.getElementById('mode-signup');

    document.querySelectorAll('.event-card .btn-card').forEach((btn) => {
      btn.addEventListener('click', () => {
        const card = btn.closest('.event-card');
        const title = card?.querySelector('h3')?.textContent?.trim();
        const session = safeStorage.get(window.sessionStorage, STORAGE_USER_KEY);

        if (session) {
          showToast(`Selected "${title}" — your Metallum ID is ready to enroll.`, 'success');
        } else {
          if (signupRadio) signupRadio.checked = true;
          showToast(`Sign in or create your Metallum ID to register for ${title}.`, 'info');
        }
      });
    });

    const stayBtn = document.querySelector('.stay-pass-card .btn-glass-primary');
    if (stayBtn) {
      stayBtn.addEventListener('click', () => {
        const session = safeStorage.get(window.sessionStorage, STORAGE_USER_KEY);
        if (session) {
          showToast('Standard Accommodation Pass (₹799) selected for your account.', 'success');
        } else {
          if (signupRadio) signupRadio.checked = true;
          showToast('Log in or forge your Metallum ID to book the ₹799 Stay Pass.', 'info');
        }
      });
    }
  }

  /* ------------------------------------------------------------------------
     8. INTERACTIVE LOGIN & SIGN UP PORTAL (EYE TOGGLE, STRENGTH & VALIDATION)
     ------------------------------------------------------------------------ */
  function initAuthPortal() {
    const loginForm = document.getElementById('login-form');
    const signupForm = document.getElementById('signup-form');
    const navLoginBtn = document.querySelector('.nav-login-btn');
    const navLoginText = navLoginBtn?.querySelector('span');

    const EYE_OPEN_SVG = `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/></svg>`;
    const EYE_OFF_SVG = `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10.73 5.08A10.43 10.43 0 0 1 12 5c6.4 0 10 7 10 7a13.16 13.16 0 0 1-1.67 2.68"/><path d="M6.61 6.61A13.526 13.526 0 0 0 2 12s3.6 7 10 7a9.74 9.74 0 0 0 5.39-1.61"/><line x1="2" y1="2" x2="22" y2="22"/><path d="M14.12 14.12a3 3 0 1 1-4.24-4.24"/></svg>`;

    /* Inject Show/Hide Password toggle into every password field */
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

    /* Field validation helpers */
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

    document.querySelectorAll('.float-field input').forEach((input) => {
      input.addEventListener('input', () => clearFieldError(input));
    });

    const isValidEmail = (val) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(val.trim());
    const isValidMetallumId = (val) => /^MT27-[A-Z0-9]{4,}$/i.test(val.trim());
    const isValidPhone = (val) => {
      const digits = val.replace(/\D/g, '');
      return digits.length >= 10 && digits.length <= 13;
    };

    /* Sync navbar Login pill with demo active session */
    const applySessionUI = (user) => {
      if (!navLoginBtn || !navLoginText) return;
      if (user && user.name) {
        const firstName = user.name.trim().split(/\s+/)[0].slice(0, 10);
        navLoginText.textContent = firstName;
        navLoginBtn.setAttribute('title', `Signed in as ${user.name} (${user.id})`);
      } else {
        navLoginText.textContent = 'Login';
        navLoginBtn.setAttribute('title', 'Login / Register');
      }
    };

    const existingRaw = safeStorage.get(window.sessionStorage, STORAGE_USER_KEY);
    if (existingRaw) {
      try {
        applySessionUI(JSON.parse(existingRaw));
      } catch {
        safeStorage.remove(window.sessionStorage, STORAGE_USER_KEY);
      }
    }

    const triggerFormShake = (form) => {
      if (prefersReducedMotion()) return;
      form.classList.remove('shake-error');
      void form.offsetWidth;
      form.classList.add('shake-error');
    };

    /* Handle Log In submission */
    if (loginForm) {
      loginForm.addEventListener('submit', (event) => {
        event.preventDefault();
        const emailInput = document.getElementById('login-email');
        const passInput = document.getElementById('login-password');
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
          triggerFormShake(loginForm);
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
            id: isValidMetallumId(identifier) ? identifier.toUpperCase() : `MT27-${Math.floor(1000 + Math.random() * 9000)}`
          };
          safeStorage.set(window.sessionStorage, STORAGE_USER_KEY, JSON.stringify(user));
          applySessionUI(user);

          if (submitBtn) submitBtn.disabled = false;
          if (submitText) submitText.textContent = originalLabel;
          loginForm.reset();

          showToast(`Welcome back, ${user.name}! Active Pass: ${user.id}`, 'success');
        }, 650);
      });
    }

    /* Handle Sign Up submission */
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
          triggerFormShake(signupForm);
          showToast('Check the highlighted fields to forge your Metallum ID.', 'error');
          return;
        }

        const originalLabel = submitText ? submitText.textContent : 'Forge My Account';
        if (submitBtn) submitBtn.disabled = true;
        if (submitText) submitText.textContent = 'Forging Metallum ID...';

        setTimeout(() => {
          const generatedId = `MT27-${Math.floor(1000 + Math.random() * 9000)}`;
          const user = {
            name: nameInput.value.trim(),
            email: emailInput.value.trim(),
            id: generatedId
          };
          safeStorage.set(window.sessionStorage, STORAGE_USER_KEY, JSON.stringify(user));
          applySessionUI(user);

          if (submitBtn) submitBtn.disabled = false;
          if (submitText) submitText.textContent = originalLabel;
          signupForm.reset();

          const meter = signupForm.querySelector('.pw-strength');
          if (meter) meter.classList.remove('is-active');

          showToast(`Account forged! Your Metallum ID is ${generatedId}`, 'success');
        }, 750);
      });
    }

    /* Quick OAuth / Institute Mail buttons */
    document.querySelectorAll('.oauth-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const provider = btn.getAttribute('data-provider') === 'iiest' ? 'IIEST Shibpur Mail' : 'Google';
        showToast(`${provider} sign-in hook ready — connect your OAuth client ID in backend.`, 'info');
      });
    });
  }


  /* ------------------------------------------------------------------------
     8B. RELIABLE SMOOTH ANCHOR SCROLLING (MOBILE SAFARI & DESKTOP SAFE)
     ------------------------------------------------------------------------ */
  function initSmoothAnchors() {
    const navCapsule = document.querySelector('.nav-capsule');

    document.querySelectorAll('a[href^="#"]').forEach((anchor) => {
      anchor.addEventListener('click', (event) => {
        const hash = anchor.getAttribute('href');
        if (!hash || hash === '#') return;

        const target = document.querySelector(hash);
        if (!target) return;

        event.preventDefault();

        const navOffset = navCapsule ? navCapsule.getBoundingClientRect().height + 28 : 96;
        const targetTop = target.getBoundingClientRect().top + window.scrollY - navOffset;

        window.scrollTo({
          top: Math.max(0, targetTop),
          behavior: prefersReducedMotion() ? 'auto' : 'smooth'
        });

        if (window.history && window.history.pushState) {
          window.history.pushState(null, '', hash);
        }
      });
    });
  }

  /* ------------------------------------------------------------------------
     9. BOOTSTRAP ALL MODULES SAFELY
     ------------------------------------------------------------------------ */
  const boot = () => {
    initThemeWave();
    initNavigation();
    initSmoothAnchors();
    initCountdown();
    initScrollEffects();
    initGlassTilt();
    initEventInteractions();
    initAuthPortal();
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
