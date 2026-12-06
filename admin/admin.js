/* ==========================================================================
   METALLUM 8.0 (2027) — ORGANISER ADMIN COMMAND DECK ENGINE (admin/admin.js)
   Protected by Supabase Auth + Postgres RLS (profiles.is_admin = true)
   ========================================================================== */
(() => {
  'use strict';

  const STORAGE_THEME_KEY = 'metallum8_theme';
  const EVENT_LABELS = {
    metalloscape: 'METALLOSCAPE',
    nirman: 'NIRMAN',
    'ak-seal-quiz': 'Dr. A. K. Seal Memorial Quiz',
    metapolish: 'METAPOLISH',
    'met-tricks': 'MET-TRICKS',
    prorecruit: 'PRORECRUIT',
    chess: 'Chess',
    bgmi: 'BGMI',
    valorant: 'VALORANT',
    'm-code': 'M-Code'
  };

  const state = {
    activeTab: 'events',
    events: [],
    tshirts: [],
    accommodation: [],
    profiles: [],
    activeReceiptOrder: null
  };

  /* ------------------------------------------------------------------------
     UTILITIES (XSS ESCAPING, DATE FORMATTING, TOASTS, MODALS, CSV EXPORT)
     ------------------------------------------------------------------------ */
  const escapeHtml = (val) =>
    String(val ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');

  const formatDate = (iso) => {
    if (!iso) return '—';
    try {
      return new Intl.DateTimeFormat('en-IN', {
        day: '2-digit',
        month: 'short',
        hour: '2-digit',
        minute: '2-digit'
      }).format(new Date(iso));
    } catch {
      return iso.slice(0, 16);
    }
  };

  let toastContainer = null;
  function showToast(message, type = 'info') {
    if (!toastContainer) {
      toastContainer = document.createElement('div');
      toastContainer.className = 'toast-stack';
      toastContainer.setAttribute('aria-live', 'polite');
      document.body.appendChild(toastContainer);
    }

    const icons = { success: '✓', error: '!', info: '✦' };
    const toast = document.createElement('div');
    toast.className = `glass-toast toast-${type}`;
    toast.innerHTML = `<span class="toast-icon" aria-hidden="true">${icons[type] || '✦'}</span><span class="toast-msg"></span>`;
    toast.querySelector('.toast-msg').textContent = message;
    toastContainer.appendChild(toast);

    while (toastContainer.children.length > 3) {
      toastContainer.firstElementChild.remove();
    }

    requestAnimationFrame(() => toast.classList.add('is-visible'));
    const dismiss = () => {
      toast.classList.remove('is-visible');
      setTimeout(() => toast.remove(), 380);
    };
    const t = setTimeout(dismiss, 4000);
    toast.addEventListener('click', () => {
      clearTimeout(t);
      dismiss();
    });
  }

  /* Modals */
  const modalTimers = new WeakMap();
  function openModal(modalEl) {
    if (!modalEl) return;
    const prev = modalTimers.get(modalEl);
    if (prev) clearTimeout(prev);
    modalEl.removeAttribute('hidden');
    modalEl.hidden = false;
    void modalEl.offsetWidth;
    requestAnimationFrame(() => modalEl.classList.add('is-open'));
    document.body.classList.add('modal-open');
  }

  function closeModal(modalEl) {
    if (!modalEl || modalEl.hidden) return;
    modalEl.classList.remove('is-open');
    const t = setTimeout(() => {
      modalEl.hidden = true;
      modalTimers.delete(modalEl);
      if (!document.querySelector('.glass-modal-backdrop.is-open')) {
        document.body.classList.remove('modal-open');
      }
    }, 280);
    modalTimers.set(modalEl, t);
  }

  function initModals() {
    document.addEventListener('click', (event) => {
      if (!(event.target instanceof Element)) return;
      const closeBtn = event.target.closest('[data-close-modal]');
      if (closeBtn) {
        closeModal(document.getElementById(closeBtn.getAttribute('data-close-modal')));
        return;
      }
      if (event.target.classList.contains('glass-modal-backdrop')) {
        closeModal(event.target);
      }
    });

    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape') {
        document.querySelectorAll('.glass-modal-backdrop.is-open').forEach((m) => closeModal(m));
      }
    });
  }

  /* Excel-safe CSV Export (UTF-8 BOM + Formula Injection Guard) */
  function csvCell(val) {
    let str = String(val ?? '').replace(/\r?\n/g, ' ').trim();
    if (/^[=+\-@\t\r]/.test(str)) {
      str = `'${str}`;
    }
    if (/[",]/.test(str)) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  }

  function downloadCsv(filename, headers, rows) {
    const lines = [
      headers.map(csvCell).join(','),
      ...rows.map((r) => r.map(csvCell).join(','))
    ];
    const blob = new Blob([`\uFEFF${lines.join('\r\n')}`], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  /* ------------------------------------------------------------------------
     THEME WAVE SYNC
     ------------------------------------------------------------------------ */
  function initTheme() {
    const themeSwitch = document.getElementById('theme-switch');
    const themeLabel = document.querySelector('.theme-orb-toggle');
    if (!themeSwitch) return;

    const updateOrigin = () => {
      if (!themeLabel) return;
      const r = themeLabel.getBoundingClientRect();
      if (!r.width && !r.height) return;
      document.documentElement.style.setProperty('--wave-x', `${Math.round(r.left + r.width / 2)}px`);
      document.documentElement.style.setProperty('--wave-y', `${Math.round(r.top + r.height / 2)}px`);
    };

    try {
      const saved = window.localStorage.getItem(STORAGE_THEME_KEY);
      if (saved === 'light') themeSwitch.checked = true;
    } catch { /* ignore */ }

    updateOrigin();
    window.addEventListener('resize', updateOrigin, { passive: true });
    themeSwitch.addEventListener('change', () => {
      updateOrigin();
      try {
        window.localStorage.setItem(STORAGE_THEME_KEY, themeSwitch.checked ? 'light' : 'dark');
      } catch { /* ignore */ }
    });
  }

  /* ------------------------------------------------------------------------
     ACCESS GATE HELPERS
     ------------------------------------------------------------------------ */
  function showGateState({ orb, kicker, title, message, showSignOut = false }) {
    const gate = document.getElementById('admin-gate');
    const workspace = document.getElementById('admin-workspace');
    const signOutBtn = document.getElementById('admin-signout-btn');
    const badge = document.getElementById('admin-badge-chip');

    if (workspace) workspace.hidden = true;
    if (gate) gate.hidden = false;
    if (signOutBtn) signOutBtn.hidden = !showSignOut;
    if (badge) badge.textContent = kicker;

    document.getElementById('gate-orb').textContent = orb;
    document.getElementById('gate-kicker').textContent = kicker;
    document.getElementById('gate-title').textContent = title;
    document.getElementById('gate-message').textContent = message;
  }

  /* ------------------------------------------------------------------------
     LOAD ALL LIVE TABLES FROM SUPABASE
     ------------------------------------------------------------------------ */
  async function loadAllData(announce = false) {
    const db = window.METALLUM_DB;
    const refreshBtn = document.getElementById('btn-refresh-all');
    const refreshSpan = refreshBtn?.querySelector('span');
    if (refreshBtn) refreshBtn.disabled = true;
    if (refreshSpan) refreshSpan.textContent = '↻ Syncing...';

    try {
      const [evRes, teeRes, stayRes, profRes] = await Promise.all([
        db.client.from('event_registrations').select('*').order('created_at', { ascending: false }),
        db.client.from('tshirt_orders').select('*').order('created_at', { ascending: false }),
        db.client.from('accommodation_bookings').select('*').order('created_at', { ascending: false }),
        db.client.from('profiles').select('*').order('created_at', { ascending: false })
      ]);

      if (evRes.error) throw evRes.error;
      if (teeRes.error) throw teeRes.error;
      if (stayRes.error) throw stayRes.error;
      if (profRes.error) throw profRes.error;

      state.events = evRes.data || [];
      state.tshirts = teeRes.data || [];
      state.accommodation = stayRes.data || [];
      state.profiles = profRes.data || [];

      renderKPIs();
      renderEventsBreakdown();
      renderTshirtSizeStrip();
      renderEventsTable();
      renderTshirtsTable();
      renderStayTable();
      renderProfilesTable();

      if (announce) showToast('Synced latest live records from Supabase.', 'success');
    } catch (err) {
      showToast(err.message || 'Failed to fetch data from Supabase.', 'error');
    } finally {
      if (refreshBtn) refreshBtn.disabled = false;
      if (refreshSpan) refreshSpan.textContent = '↻ Refresh Live Data';
    }
  }

  /* ------------------------------------------------------------------------
     KPI METRICS & BREAKDOWN STRIPS
     ------------------------------------------------------------------------ */
  function renderKPIs() {
    const totalEvents = state.events.length;
    const confirmedEvents = state.events.filter((e) => e.status === 'confirmed').length;

    const totalTees = state.tshirts.length;
    const pendingTees = state.tshirts.filter((t) => t.payment_status === 'pending').length;
    const verifiedTees = state.tshirts.filter((t) => t.payment_status === 'verified');
    const verifiedTeeRev = verifiedTees.reduce((sum, t) => sum + (Number(t.amount_inr) || 339), 0);

    const totalStay = state.accommodation.length;
    const confirmedStay = state.accommodation.filter((s) => s.status === 'confirmed' || s.status === 'paid').length;
    const requestedStay = state.accommodation.filter((s) => s.status === 'requested').length;

    const totalUsers = state.profiles.length;
    const adminCount = state.profiles.filter((p) => p.is_admin).length;

    document.getElementById('kpi-events-total').textContent = totalEvents;
    document.getElementById('kpi-events-sub').textContent = `${confirmedEvents} confirmed entries`;

    document.getElementById('kpi-tshirts-total').textContent = totalTees;
    document.getElementById('kpi-tshirts-sub').textContent = `${pendingTees} pending · ₹${verifiedTeeRev.toLocaleString('en-IN')} verified`;

    document.getElementById('kpi-stay-total').textContent = totalStay;
    document.getElementById('kpi-stay-sub').textContent = `${confirmedStay} paid/confirmed · ${requestedStay} requested`;

    document.getElementById('kpi-users-total').textContent = totalUsers;
    document.getElementById('kpi-users-sub').textContent = `${adminCount} organiser admin${adminCount === 1 ? '' : 's'}`;

    document.getElementById('tab-count-events').textContent = totalEvents;
    document.getElementById('tab-count-tshirts').textContent = totalTees;
    document.getElementById('tab-count-stay').textContent = totalStay;
    document.getElementById('tab-count-profiles').textContent = totalUsers;
  }

  function renderEventsBreakdown() {
    const strip = document.getElementById('events-breakdown-strip');
    if (!strip) return;

    const counts = {};
    Object.keys(EVENT_LABELS).forEach((id) => { counts[id] = 0; });
    state.events.forEach((row) => {
      if (counts[row.event_id] !== undefined) counts[row.event_id] += 1;
    });

    strip.innerHTML = Object.entries(EVENT_LABELS)
      .map(
        ([id, label]) =>
          `<button type="button" class="stat-pill" data-quick-event="${id}"><span>${escapeHtml(label)}</span><strong>${counts[id]}</strong></button>`
      )
      .join('');
  }

  function renderTshirtSizeStrip() {
    const strip = document.getElementById('tshirt-size-strip');
    if (!strip) return;

    const sizes = ['S', 'M', 'L', 'XL', 'XXL'];
    const verifiedCounts = { S: 0, M: 0, L: 0, XL: 0, XXL: 0 };
    const totalCounts = { S: 0, M: 0, L: 0, XL: 0, XXL: 0 };

    state.tshirts.forEach((o) => {
      if (totalCounts[o.size] !== undefined) totalCounts[o.size] += 1;
      if (o.payment_status === 'verified' && verifiedCounts[o.size] !== undefined) {
        verifiedCounts[o.size] += 1;
      }
    });

    strip.innerHTML =
      `<span class="mono-tag" style="color:var(--accent-1);margin-right:0.35rem;">VERIFIED / TOTAL BY SIZE:</span>` +
      sizes
        .map(
          (sz) =>
            `<button type="button" class="stat-pill" data-quick-size="${sz}"><span>${sz}</span><strong>${verifiedCounts[sz]}/${totalCounts[sz]}</strong></button>`
        )
        .join('');
  }

  /* ------------------------------------------------------------------------
     FILTERED DATA GETTERS (SHARED BY TABLES & CSV EXPORT)
     ------------------------------------------------------------------------ */
  function getFilteredEvents() {
    const q = (document.getElementById('search-events')?.value || '').trim().toLowerCase();
    const evFilter = document.getElementById('filter-event-id')?.value || 'all';
    const statusFilter = document.getElementById('filter-event-status')?.value || 'all';

    return state.events.filter((r) => {
      if (evFilter !== 'all' && r.event_id !== evFilter) return false;
      if (statusFilter !== 'all' && r.status !== statusFilter) return false;
      if (!q) return true;
      const hay = [
        r.pass_id, r.event_title, r.team_name, r.leader_name,
        r.leader_email, r.leader_phone, r.college, r.department
      ]
        .join(' ')
        .toLowerCase();
      return hay.includes(q);
    });
  }

  function getFilteredTshirts() {
    const q = (document.getElementById('search-tshirts')?.value || '').trim().toLowerCase();
    const statusFilter = document.getElementById('filter-tshirt-status')?.value || 'all';
    const sizeFilter = document.getElementById('filter-tshirt-size')?.value || 'all';

    return state.tshirts.filter((r) => {
      if (statusFilter !== 'all' && r.payment_status !== statusFilter) return false;
      if (sizeFilter !== 'all' && r.size !== sizeFilter) return false;
      if (!q) return true;
      const hay = [r.order_ref, r.full_name, r.phone, r.department, r.admin_note]
        .join(' ')
        .toLowerCase();
      return hay.includes(q);
    });
  }

  function getFilteredStay() {
    const q = (document.getElementById('search-stay')?.value || '').trim().toLowerCase();
    const statusFilter = document.getElementById('filter-stay-status')?.value || 'all';

    return state.accommodation.filter((r) => {
      if (statusFilter !== 'all' && r.status !== statusFilter) return false;
      if (!q) return true;
      const hay = [r.booking_ref, r.metallum_id, r.full_name, r.email, r.phone, r.college]
        .join(' ')
        .toLowerCase();
      return hay.includes(q);
    });
  }

  function getFilteredProfiles() {
    const q = (document.getElementById('search-profiles')?.value || '').trim().toLowerCase();
    const roleFilter = document.getElementById('filter-profile-role')?.value || 'all';

    return state.profiles.filter((r) => {
      if (roleFilter === 'admin' && !r.is_admin) return false;
      if (roleFilter !== 'all' && roleFilter !== 'admin' && r.role !== roleFilter) return false;
      if (!q) return true;
      const dept = r.department || r.branch || r.dept || '';
      const year = r.year || r.year_of_study || r.academic_year || r.study_year || r.batch || '';
      const hay = [r.metallum_id, r.full_name, r.email, r.phone, r.college, dept, year]
        .join(' ')
        .toLowerCase();
      return hay.includes(q);
    });
  }

  /* ------------------------------------------------------------------------
     RENDER TABLES
     ------------------------------------------------------------------------ */
  function renderEventsTable() {
    const tbody = document.getElementById('tbody-events');
    if (!tbody) return;
    const rows = getFilteredEvents();

    if (!rows.length) {
      tbody.innerHTML = `<tr class="empty-row"><td colspan="7">No event registrations match your current filter.</td></tr>`;
      return;
    }

    tbody.innerHTML = rows
      .map((r) => {
        const membersCount = Array.isArray(r.members) ? r.members.length : 0;
        const totalSize = 1 + membersCount;
        const stayFlag = r.need_accommodation ? ' · 🛏️ Stay' : '';
        return `
          <tr>
            <td>
              <span class="cell-mono">${escapeHtml(r.pass_id)}</span>
              <span class="cell-sub">${escapeHtml(formatDate(r.created_at))}</span>
            </td>
            <td>
              <span class="cell-primary">${escapeHtml(r.event_title)}</span>
              <span class="cell-sub">${escapeHtml(r.academic_year)}${stayFlag}</span>
            </td>
            <td>
              <span class="cell-primary">${escapeHtml(r.team_name || r.leader_name)}</span>
              <span class="cell-sub">${r.team_name ? `Lead: ${escapeHtml(r.leader_name)}` : 'Solo Entry'}</span>
            </td>
            <td>
              <span class="cell-primary">${escapeHtml(r.leader_phone)}</span>
              <span class="cell-sub">${escapeHtml(r.leader_email)} · ${escapeHtml(r.college)}</span>
            </td>
            <td><strong>${totalSize}</strong></td>
            <td>
              <select class="status-select" data-event-status-id="${escapeHtml(r.id)}" aria-label="Change registration status">
                <option value="confirmed" ${r.status === 'confirmed' ? 'selected' : ''}>Confirmed</option>
                <option value="waitlisted" ${r.status === 'waitlisted' ? 'selected' : ''}>Waitlisted</option>
                <option value="cancelled" ${r.status === 'cancelled' ? 'selected' : ''}>Cancelled</option>
              </select>
            </td>
            <td>
              <div class="row-actions">
                <button type="button" class="mini-action-btn" data-inspect-event="${escapeHtml(r.id)}">View</button>
                <button type="button" class="mini-action-btn act-danger" data-delete-event="${escapeHtml(r.id)}">Delete</button>
              </div>
            </td>
          </tr>
        `;
      })
      .join('');
  }

  function renderTshirtsTable() {
    const tbody = document.getElementById('tbody-tshirts');
    if (!tbody) return;
    const rows = getFilteredTshirts();

    if (!rows.length) {
      tbody.innerHTML = `<tr class="empty-row"><td colspan="6">No T-shirt orders match your current filter.</td></tr>`;
      return;
    }

    tbody.innerHTML = rows
      .map((r) => {
        const badgeClass = `badge-${escapeHtml(r.payment_status)}`;
        return `
          <tr>
            <td>
              <span class="cell-mono">${escapeHtml(r.order_ref)}</span>
              <span class="cell-sub">${escapeHtml(formatDate(r.created_at))}</span>
            </td>
            <td>
              <span class="cell-primary">${escapeHtml(r.full_name)}</span>
              <span class="cell-sub">${escapeHtml(r.phone)}${r.department ? ` · ${escapeHtml(r.department)}` : ''}</span>
            </td>
            <td><strong>${escapeHtml(r.size)}</strong></td>
            <td>
              <button type="button" class="mini-action-btn" data-view-receipt="${escapeHtml(r.id)}">🖼️ View Receipt</button>
            </td>
            <td>
              <span class="status-badge ${badgeClass}">${escapeHtml(r.payment_status)}</span>
              ${r.admin_note ? `<span class="cell-sub">${escapeHtml(r.admin_note)}</span>` : ''}
            </td>
            <td>
              <div class="row-actions">
                <button type="button" class="mini-action-btn act-verify" data-quick-tshirt="${escapeHtml(r.id)}" data-status="verified">✓ Verify</button>
                <button type="button" class="mini-action-btn act-danger" data-delete-tshirt="${escapeHtml(r.id)}">Delete</button>
              </div>
            </td>
          </tr>
        `;
      })
      .join('');
  }

  function renderStayTable() {
    const tbody = document.getElementById('tbody-stay');
    if (!tbody) return;
    const rows = getFilteredStay();

    if (!rows.length) {
      tbody.innerHTML = `<tr class="empty-row"><td colspan="7">No accommodation bookings match your filter.</td></tr>`;
      return;
    }

    tbody.innerHTML = rows
      .map((r) => `
        <tr>
          <td>
            <span class="cell-mono">${escapeHtml(r.booking_ref)}</span>
            <span class="cell-sub">${escapeHtml(formatDate(r.created_at))}</span>
          </td>
          <td>
            <span class="cell-primary">${escapeHtml(r.full_name)}</span>
            <span class="cell-sub">${escapeHtml(r.metallum_id || '—')}</span>
          </td>
          <td>
            <span class="cell-primary">${escapeHtml(r.phone || '—')}</span>
            <span class="cell-sub">${escapeHtml(r.email)}</span>
          </td>
          <td>${escapeHtml(r.college || '—')}</td>
          <td>₹${escapeHtml(r.amount_inr)}</td>
          <td>
            <select class="status-select" data-stay-status-id="${escapeHtml(r.id)}" aria-label="Change stay status">
              <option value="requested" ${r.status === 'requested' ? 'selected' : ''}>Requested</option>
              <option value="paid" ${r.status === 'paid' ? 'selected' : ''}>Paid</option>
              <option value="confirmed" ${r.status === 'confirmed' ? 'selected' : ''}>Confirmed</option>
              <option value="cancelled" ${r.status === 'cancelled' ? 'selected' : ''}>Cancelled</option>
            </select>
          </td>
          <td>
            <button type="button" class="mini-action-btn act-danger" data-delete-stay="${escapeHtml(r.id)}">Delete</button>
          </td>
        </tr>
      `)
      .join('');
  }

  function renderProfilesTable() {
    const tbody = document.getElementById('tbody-profiles');
    if (!tbody) return;
    const rows = getFilteredProfiles();

    if (!rows.length) {
      tbody.innerHTML = `<tr class="empty-row"><td colspan="8">No participant accounts match your filter.</td></tr>`;
      return;
    }

    const roleMap = { external: 'Student', iiest: 'IIESTian', industry: 'Alumni / Pro' };
    tbody.innerHTML = rows
      .map((r) => {
        const dept = r.department || r.branch || r.dept || '';
        const year = r.year || r.year_of_study || r.academic_year || r.study_year || r.batch || '';
        return `
          <tr>
            <td><span class="cell-mono">${escapeHtml(r.metallum_id)}</span></td>
            <td>
              <span class="cell-primary">${escapeHtml(r.full_name || '—')}</span>
              ${r.is_admin ? '<span class="status-badge badge-admin">ADMIN</span>' : ''}
            </td>
            <td>
              <span class="cell-primary">${escapeHtml(r.email)}</span>
              <span class="cell-sub">${escapeHtml(r.phone || 'No phone yet')}</span>
            </td>
            <td>${escapeHtml(r.college || '—')}</td>
            <td>${escapeHtml(dept || '—')}</td>
            <td>${escapeHtml(year || '—')}</td>
            <td>${escapeHtml(roleMap[r.role] || r.role)}</td>
            <td><span class="cell-sub">${escapeHtml(formatDate(r.created_at))}</span></td>
          </tr>
        `;
      })
      .join('');
  }

  /* ------------------------------------------------------------------------
     MODALS: EVENT DETAILS & PRIVATE T-SHIRT RECEIPT VIEWER
     ------------------------------------------------------------------------ */
  function openEventDetailModal(regId) {
    const row = state.events.find((e) => e.id === regId);
    if (!row) return;

    document.getElementById('reg-detail-kicker').textContent = `${row.event_title} · ${row.pass_id}`;
    document.getElementById('reg-detail-title').textContent = row.team_name || row.leader_name;

    const members = Array.isArray(row.members) ? row.members : [];
    const extras = row.extra_fields && typeof row.extra_fields === 'object' ? Object.entries(row.extra_fields) : [];

    const membersHtml = members.length
      ? `<div class="modal-section"><h4>Teammates (${members.length})</h4><ul>${members
          .map((m, idx) => `<li><strong>Member ${idx + 2}:</strong> ${escapeHtml(m.name)} — ${escapeHtml(m.contact)}</li>`)
          .join('')}</ul></div>`
      : '';

    const extrasHtml = extras.length
      ? `<div class="modal-section"><h4>Event-Specific Details</h4><div class="detail-kv-grid">${extras
          .map(([k, v]) => `<div class="detail-kv-box glass"><span>${escapeHtml(k.replace(/_/g, ' '))}</span><strong>${escapeHtml(v)}</strong></div>`)
          .join('')}</div></div>`
      : '';

    document.getElementById('reg-detail-body').innerHTML = `
      <div class="detail-kv-grid">
        <div class="detail-kv-box glass"><span>Leader Name</span><strong>${escapeHtml(row.leader_name)}</strong></div>
        <div class="detail-kv-box glass"><span>Phone / WhatsApp</span><strong>${escapeHtml(row.leader_phone)}</strong></div>
        <div class="detail-kv-box glass"><span>Email</span><strong>${escapeHtml(row.leader_email)}</strong></div>
        <div class="detail-kv-box glass"><span>College</span><strong>${escapeHtml(row.college)}</strong></div>
        <div class="detail-kv-box glass"><span>Department &amp; Year</span><strong>${escapeHtml(row.department)} · ${escapeHtml(row.academic_year)}</strong></div>
        <div class="detail-kv-box glass"><span>Accommodation Interest</span><strong>${row.need_accommodation ? 'Yes (Outstation)' : 'No'}</strong></div>
      </div>
      ${extrasHtml}
      ${membersHtml}
    `;

    openModal(document.getElementById('reg-detail-modal'));
  }

  async function openReceiptModal(orderId) {
    const db = window.METALLUM_DB;
    const order = state.tshirts.find((t) => t.id === orderId);
    if (!order) return;

    state.activeReceiptOrder = order;
    document.getElementById('receipt-modal-kicker').textContent = `${order.order_ref} · SIZE ${order.size} · ₹${order.amount_inr}`;
    document.getElementById('receipt-modal-title').textContent = order.full_name;
    document.getElementById('receipt-admin-note').value = order.admin_note || '';
    document.getElementById('receipt-buyer-info').innerHTML = `
      <div><strong>${escapeHtml(order.phone)}</strong><span class="cell-sub">${escapeHtml(order.department || 'No department specified')}</span></div>
      <span class="status-badge badge-${escapeHtml(order.payment_status)}">${escapeHtml(order.payment_status)}</span>
    `;

    const stage = document.getElementById('receipt-preview-stage');
    stage.innerHTML = `<span class="mono-tag">Fetching encrypted signed URL...</span>`;
    openModal(document.getElementById('receipt-modal'));

    const { data, error } = await db.client.storage
      .from('tshirt-receipts')
      .createSignedUrl(order.screenshot_path, 300);

    if (error || !data?.signedUrl) {
      stage.innerHTML = `<span class="cell-sub">Could not load screenshot (${escapeHtml(error?.message || 'File not found')}).</span>`;
      return;
    }

    stage.innerHTML = `<a href="${escapeHtml(data.signedUrl)}" target="_blank" rel="noopener noreferrer" title="Open full image in new tab"><img src="${escapeHtml(data.signedUrl)}" alt="UPI Payment Receipt for ${escapeHtml(order.order_ref)}" /></a>`;
  }

  /* ------------------------------------------------------------------------
     DATABASE MUTATIONS (STATUS UPDATES & DELETES)
     ------------------------------------------------------------------------ */
  async function updateTshirtStatus(orderId, paymentStatus, adminNote = undefined) {
    const db = window.METALLUM_DB;
    const patch = { payment_status: paymentStatus };
    if (adminNote !== undefined) patch.admin_note = adminNote;

    const { error } = await db.client.from('tshirt_orders').update(patch).eq('id', orderId);
    if (error) {
      showToast(error.message || 'Could not update T-shirt order.', 'error');
      return false;
    }

    const row = state.tshirts.find((t) => t.id === orderId);
    if (row) {
      row.payment_status = paymentStatus;
      if (adminNote !== undefined) row.admin_note = adminNote;
    }

    renderKPIs();
    renderTshirtSizeStrip();
    renderTshirtsTable();
    showToast(`Order marked ${paymentStatus.toUpperCase()}.`, 'success');
    return true;
  }

  /* ------------------------------------------------------------------------
     CSV EXPORT FOR ACTIVE TAB
     ------------------------------------------------------------------------ */
  function exportActiveTabCsv() {
    const stamp = new Date().toISOString().slice(0, 10);

    if (state.activeTab === 'events') {
      const rows = getFilteredEvents();
      if (!rows.length) return showToast('No event records to export.', 'info');

      const headers = [
        'Pass ID', 'Event', 'Status', 'Team Name', 'Leader Name', 'Leader Email',
        'Leader Phone', 'College', 'Department', 'Year', 'Teammates',
        'Extra Event Details', 'Needs Accommodation', 'Submitted At'
      ];
      const csvRows = rows.map((r) => {
        const membersStr = (Array.isArray(r.members) ? r.members : [])
          .map((m) => `${m.name} (${m.contact})`)
          .join(' | ');
        const extraStr =
          r.extra_fields && typeof r.extra_fields === 'object'
            ? Object.entries(r.extra_fields)
                .map(([k, v]) => `${k}: ${v}`)
                .join(' | ')
            : '';
        return [
          r.pass_id, r.event_title, r.status, r.team_name, r.leader_name,
          r.leader_email, r.leader_phone, r.college, r.department, r.academic_year,
          membersStr, extraStr, r.need_accommodation ? 'Yes' : 'No', r.created_at
        ];
      });
      downloadCsv(`metallum8-events-${stamp}.csv`, headers, csvRows);
      showToast(`Exported ${rows.length} event registration(s).`, 'success');
      return;
    }

    if (state.activeTab === 'tshirts') {
      const rows = getFilteredTshirts();
      if (!rows.length) return showToast('No T-shirt orders to export.', 'info');

      const headers = ['Order Ref', 'Full Name', 'Phone', 'Department', 'Size', 'Amount (INR)', 'Payment Status', 'Admin Note', 'Receipt Path', 'Submitted At'];
      const csvRows = rows.map((r) => [
        r.order_ref, r.full_name, r.phone, r.department, r.size,
        r.amount_inr, r.payment_status, r.admin_note, r.screenshot_path, r.created_at
      ]);
      downloadCsv(`metallum8-tshirts-${stamp}.csv`, headers, csvRows);
      showToast(`Exported ${rows.length} T-shirt order(s).`, 'success');
      return;
    }

    if (state.activeTab === 'accommodation') {
      const rows = getFilteredStay();
      if (!rows.length) return showToast('No accommodation records to export.', 'info');

      const headers = ['Booking Ref', 'Metallum ID', 'Full Name', 'Email', 'Phone', 'College', 'Package', 'Amount (INR)', 'Status', 'Created At'];
      const csvRows = rows.map((r) => [
        r.booking_ref, r.metallum_id, r.full_name, r.email, r.phone,
        r.college, r.package_name, r.amount_inr, r.status, r.created_at
      ]);
      downloadCsv(`metallum8-accommodation-${stamp}.csv`, headers, csvRows);
      showToast(`Exported ${rows.length} accommodation booking(s).`, 'success');
      return;
    }

    const rows = getFilteredProfiles();
    if (!rows.length) return showToast('No participant records to export.', 'info');
    const headers = ['Metallum ID', 'Full Name', 'Email', 'Phone', 'College', 'Department', 'Year', 'Role', 'Is Admin', 'Joined At'];
    const csvRows = rows.map((r) => [
      r.metallum_id, r.full_name, r.email, r.phone, r.college,
      r.department || r.branch || r.dept || '',
      r.year || r.year_of_study || r.academic_year || r.study_year || r.batch || '',
      r.role, r.is_admin ? 'Yes' : 'No', r.created_at
    ]);
    downloadCsv(`metallum8-participants-${stamp}.csv`, headers, csvRows);
    showToast(`Exported ${rows.length} participant profile(s).`, 'success');
  }

  /* ------------------------------------------------------------------------
     WIRE ALL UI INTERACTIONS
     ------------------------------------------------------------------------ */
  function initWorkspaceHandlers() {
    const db = window.METALLUM_DB;

    /* Tab Switching */
    document.querySelectorAll('.admin-tab-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const nextTab = btn.getAttribute('data-tab');
        state.activeTab = nextTab;

        document.querySelectorAll('.admin-tab-btn').forEach((b) => {
          const active = b.getAttribute('data-tab') === nextTab;
          b.classList.toggle('is-active', active);
          b.setAttribute('aria-selected', String(active));
        });

        document.querySelectorAll('.admin-panel').forEach((p) => {
          p.hidden = p.id !== `panel-${nextTab}`;
        });
      });
    });

    /* Search & Filter Inputs */
    ['search-events', 'filter-event-id', 'filter-event-status'].forEach((id) => {
      const el = document.getElementById(id);
      if (el) el.addEventListener(el.tagName === 'INPUT' ? 'input' : 'change', renderEventsTable);
    });

    ['search-tshirts', 'filter-tshirt-status', 'filter-tshirt-size'].forEach((id) => {
      const el = document.getElementById(id);
      if (el) el.addEventListener(el.tagName === 'INPUT' ? 'input' : 'change', renderTshirtsTable);
    });

    ['search-stay', 'filter-stay-status'].forEach((id) => {
      const el = document.getElementById(id);
      if (el) el.addEventListener(el.tagName === 'INPUT' ? 'input' : 'change', renderStayTable);
    });

    ['search-profiles', 'filter-profile-role'].forEach((id) => {
      const el = document.getElementById(id);
      if (el) el.addEventListener(el.tagName === 'INPUT' ? 'input' : 'change', renderProfilesTable);
    });

    /* Refresh & Export Buttons */
    document.getElementById('btn-refresh-all')?.addEventListener('click', () => loadAllData(true));
    document.getElementById('btn-export-csv')?.addEventListener('click', exportActiveTabCsv);

    /* Sign Out Button */
    document.getElementById('admin-signout-btn')?.addEventListener('click', async () => {
      if (db?.isConfigured) {
        await db.client.auth.signOut();
        db.clearCachedSession();
      }
      window.location.href = '../index.html#login';
    });

    /* Receipt Modal Verify / Reject Buttons */
    document.getElementById('receipt-verify-btn')?.addEventListener('click', async () => {
      if (!state.activeReceiptOrder) return;
      const note = document.getElementById('receipt-admin-note')?.value.trim() || '';
      const ok = await updateTshirtStatus(state.activeReceiptOrder.id, 'verified', note);
      if (ok) closeModal(document.getElementById('receipt-modal'));
    });

    document.getElementById('receipt-reject-btn')?.addEventListener('click', async () => {
      if (!state.activeReceiptOrder) return;
      const note = document.getElementById('receipt-admin-note')?.value.trim() || '';
      const ok = await updateTshirtStatus(state.activeReceiptOrder.id, 'rejected', note);
      if (ok) closeModal(document.getElementById('receipt-modal'));
    });

    /* Delegated Table & Breakdown Actions */
    document.addEventListener('click', async (event) => {
      if (!(event.target instanceof Element)) return;

      /* Quick Event Chip Filter */
      const evChip = event.target.closest('[data-quick-event]');
      if (evChip) {
        const sel = document.getElementById('filter-event-id');
        if (sel) {
          const clickedId = evChip.getAttribute('data-quick-event');
          sel.value = sel.value === clickedId ? 'all' : clickedId;
          renderEventsTable();
        }
        return;
      }

      /* Quick Size Chip Filter */
      const szChip = event.target.closest('[data-quick-size]');
      if (szChip) {
        const sel = document.getElementById('filter-tshirt-size');
        if (sel) {
          const clickedSize = szChip.getAttribute('data-quick-size');
          sel.value = sel.value === clickedSize ? 'all' : clickedSize;
          renderTshirtsTable();
        }
        return;
      }

      /* Inspect Event Entry */
      const inspectBtn = event.target.closest('[data-inspect-event]');
      if (inspectBtn) {
        openEventDetailModal(inspectBtn.getAttribute('data-inspect-event'));
        return;
      }

      /* View T-Shirt Receipt */
      const receiptBtn = event.target.closest('[data-view-receipt]');
      if (receiptBtn) {
        openReceiptModal(receiptBtn.getAttribute('data-view-receipt'));
        return;
      }

      /* Quick Verify T-Shirt */
      const quickTee = event.target.closest('[data-quick-tshirt]');
      if (quickTee) {
        await updateTshirtStatus(
          quickTee.getAttribute('data-quick-tshirt'),
          quickTee.getAttribute('data-status')
        );
        return;
      }

      /* Delete Event Registration */
      const delEv = event.target.closest('[data-delete-event]');
      if (delEv) {
        const id = delEv.getAttribute('data-delete-event');
        if (!window.confirm('Permanently delete this event registration?')) return;
        const { error } = await db.client.from('event_registrations').delete().eq('id', id);
        if (error) return showToast(error.message, 'error');
        state.events = state.events.filter((r) => r.id !== id);
        renderKPIs();
        renderEventsBreakdown();
        renderEventsTable();
        showToast('Event registration deleted.', 'info');
        return;
      }

      /* Delete T-Shirt Order (+ Receipt Image from Storage) */
      const delTee = event.target.closest('[data-delete-tshirt]');
      if (delTee) {
        const id = delTee.getAttribute('data-delete-tshirt');
        const target = state.tshirts.find((t) => t.id === id);
        if (!window.confirm(`Delete T-shirt order ${target?.order_ref || ''}?`)) return;
        const { error } = await db.client.from('tshirt_orders').delete().eq('id', id);
        if (error) return showToast(error.message, 'error');
        if (target?.screenshot_path) {
          await db.client.storage.from('tshirt-receipts').remove([target.screenshot_path]);
        }
        state.tshirts = state.tshirts.filter((r) => r.id !== id);
        renderKPIs();
        renderTshirtSizeStrip();
        renderTshirtsTable();
        showToast('T-shirt order and receipt removed.', 'info');
        return;
      }

      /* Delete Accommodation Booking */
      const delStay = event.target.closest('[data-delete-stay]');
      if (delStay) {
        const id = delStay.getAttribute('data-delete-stay');
        if (!window.confirm('Permanently delete this accommodation booking?')) return;
        const { error } = await db.client.from('accommodation_bookings').delete().eq('id', id);
        if (error) return showToast(error.message, 'error');
        state.accommodation = state.accommodation.filter((r) => r.id !== id);
        renderKPIs();
        renderStayTable();
        showToast('Accommodation booking deleted.', 'info');
      }
    });

    /* Inline Status Dropdown Updates (Events & Accommodation) */
    document.addEventListener('change', async (event) => {
      if (!(event.target instanceof HTMLSelectElement)) return;

      const evId = event.target.getAttribute('data-event-status-id');
      if (evId) {
        const newStatus = event.target.value;
        const { error } = await db.client
          .from('event_registrations')
          .update({ status: newStatus })
          .eq('id', evId);
        if (error) return showToast(error.message, 'error');
        const row = state.events.find((e) => e.id === evId);
        if (row) row.status = newStatus;
        renderKPIs();
        showToast(`Registration status updated to ${newStatus.toUpperCase()}.`, 'success');
        return;
      }

      const stayId = event.target.getAttribute('data-stay-status-id');
      if (stayId) {
        const newStatus = event.target.value;
        const { error } = await db.client
          .from('accommodation_bookings')
          .update({ status: newStatus })
          .eq('id', stayId);
        if (error) return showToast(error.message, 'error');
        const row = state.accommodation.find((s) => s.id === stayId);
        if (row) row.status = newStatus;
        renderKPIs();
        showToast(`Accommodation status updated to ${newStatus.toUpperCase()}.`, 'success');
      }
    });
  }

  /* ------------------------------------------------------------------------
     BOOT & ADMIN AUTHORIZATION CHECK
     ------------------------------------------------------------------------ */
  async function boot() {
    initTheme();
    initModals();
    initWorkspaceHandlers();

    const db = window.METALLUM_DB;
    if (!db?.isConfigured) {
      showGateState({
        orb: '⚙️',
        kicker: 'CONFIG REQUIRED',
        title: 'Supabase Not Connected',
        message: 'Paste your Supabase URL and Publishable Key in supabase-config.js before opening the Admin Panel.'
      });
      return;
    }

    const { data: sessionData } = await db.client.auth.getSession();
    const authUser = sessionData?.session?.user;

    if (!authUser) {
      showGateState({
        orb: '🔐',
        kicker: 'SIGN IN REQUIRED',
        title: 'Organiser Login Required',
        message: 'Sign in with your authorised METALLUM 8.0 organiser account on the main portal to access this Command Deck.'
      });
      return;
    }

    const profile = await db.fetchProfile(authUser);

    if (!profile?.isAdmin) {
      showGateState({
        orb: '⛔',
        kicker: 'ACCESS RESTRICTED',
        title: 'Admin Privileges Required',
        message: `Signed in as ${profile?.name || authUser.email} (${profile?.id || 'Participant'}). Ask a Core Web Head to set is_admin = true for ${authUser.email} in Supabase.`,
        showSignOut: true
      });
      return;
    }

    /* Authorized Admin — Unlock Command Deck */
    document.getElementById('admin-gate').hidden = true;
    document.getElementById('admin-workspace').hidden = false;
    document.getElementById('admin-signout-btn').hidden = false;
    document.getElementById('admin-badge-chip').textContent = `ADMIN · ${profile.id}`;
    document.getElementById('admin-welcome-line').textContent =
      `Signed in as ${profile.name} (${profile.email}) · Live Database Connected`;

    await loadAllData(false);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
