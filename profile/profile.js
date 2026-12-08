(() => {
  'use strict';

  const db = window.METALLUM_DB;
  const supabase = db?.client || db?.supabase || null;

  const COL_ALIASES = {
    name: ['full_name', 'name'],
    phone: ['phone', 'mobile', 'phone_number'],
    college: ['college', 'institution', 'institute'],
    dept: ['department', 'branch', 'dept'],
    year: ['year', 'year_of_study', 'academic_year', 'study_year', 'batch']
  };

  const state = {
    user: null,
    rawProfile: {},
    events: [],
    tshirts: [],
    stays: [],
    editingProfile: false
  };

  /* ---------- Utilities ---------- */
  const $ = (id) => document.getElementById(id);

  function esc(val) {
    return String(val ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function toast(msg, type = 'ok') {
    const el = document.createElement('div');
    el.className = `toast ${type}`;
    el.textContent = msg;
    $('toast-stack').appendChild(el);
    setTimeout(() => el.remove(), 3800);
  }

  function pick(obj, keys, fallback = '') {
    for (const k of keys) {
      if (obj && obj[k] !== undefined && obj[k] !== null && obj[k] !== '') return obj[k];
    }
    return fallback;
  }

  function detectColumn(obj, aliases) {
    return aliases.find((k) => Object.prototype.hasOwnProperty.call(obj || {}, k)) || null;
  }

  function statusMeta(raw) {
    const s = String(raw || 'pending').toLowerCase();
    if (/(verified|confirmed|approved|paid|active|completed)/.test(s)) {
      return { label: s.toUpperCase(), cls: 'st-ok', editable: false };
    }
    if (/(rejected|cancelled|failed)/.test(s)) {
      return { label: s.toUpperCase(), cls: 'st-bad', editable: false };
    }
    return { label: s.toUpperCase(), cls: 'st-pending', editable: true };
  }

  function formatDate(iso) {
    if (!iso) return '—';
    const d = new Date(iso);
    return Number.isNaN(d.getTime())
      ? String(iso)
      : d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
  }

  /* ---------- Theme Toggle (Synced with Main Site + Wave Origin) ---------- */
  function initTheme() {
    const STORAGE_THEME_KEY = 'metallum8_theme';
    const btn = $('theme-toggle');

    const applyTheme = (theme) => {
      document.documentElement.setAttribute('data-theme', theme);
      $('theme-icon').textContent = theme === 'dark' ? '🌙' : '☀️';
      btn?.setAttribute('aria-pressed', String(theme === 'light'));
    };

    const updateWaveOrigin = () => {
      if (!btn) return;
      const r = btn.getBoundingClientRect();
      if (!r.width && !r.height) return;
      document.documentElement.style.setProperty('--wave-x', `${Math.round(r.left + r.width / 2)}px`);
      document.documentElement.style.setProperty('--wave-y', `${Math.round(r.top + r.height / 2)}px`);
    };

    let saved = 'dark';
    try {
      saved = localStorage.getItem(STORAGE_THEME_KEY) || 'dark';
    } catch { /* ignore */ }
    applyTheme(saved);
    updateWaveOrigin();
    window.addEventListener('resize', updateWaveOrigin, { passive: true });

    btn?.addEventListener('click', () => {
      updateWaveOrigin();
      const next = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
      try {
        localStorage.setItem(STORAGE_THEME_KEY, next);
      } catch { /* ignore */ }

      if (document.startViewTransition) {
        document.startViewTransition(() => applyTheme(next));
      } else {
        const wave = document.createElement('div');
        wave.className = 'theme-wave-fallback';
        wave.style.background = next === 'light' ? '#f3f6fc' : '#070a14';
        document.body.appendChild(wave);
        applyTheme(next);
        setTimeout(() => wave.remove(), 700);
      }
    });
  }

  /* ---------- Interactive 3D Holographic Card ---------- */
  function initHoloCard() {
    const card = $('holo-card');
    if (!card) return;
    card.addEventListener('mousemove', (e) => {
      const rect = card.getBoundingClientRect();
      const x = (e.clientX - rect.left) / rect.width;
      const y = (e.clientY - rect.top) / rect.height;
      const rx = (0.5 - y) * 12;
      const ry = (x - 0.5) * 14;
      card.style.transform = `rotateX(${rx}deg) rotateY(${ry}deg)`;
      card.style.setProperty('--mx', `${(x * 100).toFixed(1)}%`);
      card.style.setProperty('--my', `${(y * 100).toFixed(1)}%`);
    });
    card.addEventListener('mouseleave', () => {
      card.style.transform = 'rotateX(0deg) rotateY(0deg)';
    });
  }

  /* ---------- Gliding Tabs ---------- */
  function initTabs() {
    const bar = document.querySelector('.tab-bar');
    const btns = Array.from(document.querySelectorAll('.tab-btn'));
    if (!bar || !btns.length) return;

    const moveGlider = (activeBtn) => {
      if (!activeBtn) return;
      bar.classList.add('has-glider');
      bar.style.setProperty('--glider-x', `${activeBtn.offsetLeft}px`);
      bar.style.setProperty('--glider-w', `${activeBtn.offsetWidth}px`);
      bar.style.setProperty('--glider-opacity', '1');
    };

    btns.forEach((btn) => {
      btn.addEventListener('click', () => {
        btns.forEach((b) => b.classList.remove('active'));
        document.querySelectorAll('.tab-panel').forEach((p) => p.classList.remove('active'));
        btn.classList.add('active');
        $(`panel-${btn.dataset.tab}`)?.classList.add('active');
        moveGlider(btn);
        btn.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
      });
    });

    const syncActive = () => moveGlider(bar.querySelector('.tab-btn.active') || btns[0]);
    requestAnimationFrame(syncActive);
    window.addEventListener('resize', syncActive, { passive: true });
    if (document.fonts?.ready) document.fonts.ready.then(syncActive);
  }

  /* ---------- Safe Table Fetcher (works with user_id or email) ---------- */
  async function fetchUserRows(table) {
    const uid = state.user.id;
    const email = state.user.email;

    let res = await supabase
      .from(table)
      .select('*')
      .eq('user_id', uid)
      .order('created_at', { ascending: false });

    if (res.error && email) {
      res = await supabase
        .from(table)
        .select('*')
        .ilike('email', email)
        .order('created_at', { ascending: false });
    }
    return res.error ? [] : (res.data || []);
  }

  /* ---------- Render Profile & Holographic Card ---------- */
  function renderProfile() {
    const p = state.rawProfile;
    const meta = state.user.user_metadata || {};

    const name = pick(p, COL_ALIASES.name, meta.full_name || meta.name || state.user.email.split('@')[0]);
    const email = pick(p, ['email'], state.user.email);
    const mtId = pick(p, ['metallum_id'], 'MT27-PENDING');
    const phone = pick(p, COL_ALIASES.phone, '');
    const college = pick(p, COL_ALIASES.college, '');
    const dept = pick(p, COL_ALIASES.dept, '');
    const year = pick(p, COL_ALIASES.year, '');
    const isAdmin = Boolean(p.is_admin);

    // Card fields
    $('card-name').textContent = name;
    $('card-email').textContent = email;
    const subline = [college, dept, year].filter(Boolean).join(' · ');
    $('card-college').textContent = subline || 'Add your college, department & year below';
    $('card-metallum-id').textContent = mtId;
    $('welcome-heading').textContent = `Welcome, ${name.split(' ')[0]}`;

    // Avatar (Google photo or initials)
    const avatarUrl = meta.avatar_url || meta.picture || p.avatar_url;
    const initials = name.split(/\s+/).map((w) => w[0]).slice(0, 2).join('').toUpperCase() || 'MT';
    $('card-avatar').innerHTML = avatarUrl
      ? `<img src="${esc(avatarUrl)}" alt="${esc(name)}" referrerpolicy="no-referrer" />`
      : esc(initials);

    // QR Code
    const qrPayload = encodeURIComponent(`METALLUM 8.0 | ${mtId} | ${name}`);
    $('card-qr').src = `https://api.qrserver.com/v1/create-qr-code/?size=136x136&margin=4&data=${qrPayload}`;

    // Admin badge & shortcut
    const roleChip = $('card-role-chip');
    if (isAdmin) {
      roleChip.textContent = 'ORGANISER · ADMIN';
      roleChip.classList.add('is-admin');
      $('nav-admin-link').classList.remove('hidden');
    } else {
      roleChip.textContent = 'PARTICIPANT';
      roleChip.classList.remove('is-admin');
      $('nav-admin-link').classList.add('hidden');
    }

    // Populate Form Inputs
    $('inp-metallum-id').value = mtId;
    $('inp-email').value = email;
    $('inp-name').value = name;
    $('inp-phone').value = phone;
    $('inp-college').value = college;
    $('inp-dept').value = dept;
    $('inp-year').value = year;

    // Profile Completeness Meter
    const checks = [Boolean(name), Boolean(phone), Boolean(college), Boolean(dept), Boolean(year)];
    const pct = Math.round((checks.filter(Boolean).length / checks.length) * 100);
    $('forge-percent').textContent = `${pct}%`;
    $('forge-fill').style.width = `${pct}%`;
    $('forge-hint').textContent = pct === 100
      ? 'All set! Your Metallum Pass is 100% ready for 12–14 Feb 2027.'
      : 'Click "Edit Details" below to finish your phone, college, department, and year.';
  }

  /* ---------- Profile Edit Mode ---------- */
  function setProfileEditMode(on) {
    state.editingProfile = on;
    ['inp-name', 'inp-phone', 'inp-college', 'inp-dept', 'inp-year'].forEach((id) => {
      $(id).disabled = !on;
    });
    $('profile-edit-actions').classList.toggle('hidden', !on);
    $('btn-toggle-edit').classList.toggle('hidden', on);
  }

  async function saveProfileEdits(e) {
    e.preventDefault();
    const btn = $('btn-save-profile');
    btn.disabled = true;
    btn.textContent = 'Saving…';

    try {
      const p = state.rawProfile || {};
      const fieldValues = {
        name: $('inp-name').value.trim(),
        phone: $('inp-phone').value.trim(),
        college: $('inp-college').value.trim(),
        dept: $('inp-dept').value.trim(),
        year: $('inp-year').value
      };

      const payload = {};
      const missingCols = [];

      Object.entries(COL_ALIASES).forEach(([key, aliases]) => {
        const col = detectColumn(p, aliases);
        if (col) {
          payload[col] = fieldValues[key];
        } else if (fieldValues[key]) {
          missingCols.push(aliases[0]);
        }
      });

      if (!Object.keys(payload).length) {
        throw new Error('No matching editable columns found in public.profiles.');
      }

      const { data, error } = await supabase
        .from('profiles')
        .update(payload)
        .eq('id', state.user.id)
        .select('*')
        .single();

      if (error) throw error;

      state.rawProfile = data || { ...state.rawProfile, ...payload };

      // Keep main site cached session name fresh
      try {
        const cached = JSON.parse(localStorage.getItem('metallum8_user_session') || 'null');
        if (cached) {
          cached.name = pick(state.rawProfile, COL_ALIASES.name, cached.name);
          localStorage.setItem('metallum8_user_session', JSON.stringify(cached));
        }
      } catch { /* ignore storage errors */ }

      renderProfile();
      setProfileEditMode(false);

      if (missingCols.length) {
        toast(`Saved, but add missing column(s) in Supabase: ${missingCols.join(', ')}`, 'err');
      } else {
        toast('Profile details updated!');
      }
    } catch (err) {
      toast(`Could not save: ${err.message}`, 'err');
    } finally {
      btn.disabled = false;
      btn.textContent = '💾 Save Changes';
    }
  }

  /* ---------- Render Events ---------- */
  function renderEvents() {
    const box = $('events-list');
    $('stat-events').textContent = state.events.length;
    $('tc-events').textContent = state.events.length;

    if (!state.events.length) {
      box.innerHTML = `
        <div class="empty-state">
          <p class="muted">You haven't registered for any METALLUM 8.0 events yet.</p>
          <a href="../index.html#events" class="pill-btn pill-gradient">Browse Events</a>
        </div>`;
      return;
    }

    box.innerHTML = state.events.map((ev, idx) => {
      const title = pick(ev, ['event_name', 'event_title', 'event_slug', 'event_id'], 'Event');
      const team = pick(ev, ['team_name'], 'Individual');
      const members = pick(ev, ['team_members', 'members', 'teammates'], '');
      const st = statusMeta(pick(ev, ['status', 'payment_status'], 'confirmed'));
      const subUrl = pick(ev, ['submission_url', 'file_url', 'abstract_url', 'project_link', 'drive_link'], '');

      return `
        <article class="glass-card item-card">
          <div class="item-top">
            <div>
              <span class="mono-label">REGISTERED ${esc(formatDate(ev.created_at))}</span>
              <h4 class="item-title">${esc(title)}</h4>
            </div>
            <span class="status-badge ${st.cls}">${esc(st.label)}</span>
          </div>

          <div class="meta-list">
            <div class="meta-row"><span>Team</span><strong>${esc(team)}</strong></div>
            ${members ? `<div class="meta-row"><span>Members</span><strong>${esc(Array.isArray(members) ? members.join(', ') : members)}</strong></div>` : ''}
            ${subUrl ? `<div class="meta-row"><span>Submission</span><strong>Attached ✓</strong></div>` : ''}
          </div>

          <div class="item-actions">
            <button type="button" class="pill-btn pill-sm" data-edit-event="${idx}">✏️ Edit Team / Link</button>
            ${subUrl ? `<button type="button" class="pill-btn pill-sm" data-open-file="${esc(subUrl)}">🔗 Open File</button>` : ''}
          </div>
        </article>`;
    }).join('');
  }

  /* ---------- Render Uploads & Submissions ---------- */
  function collectUploads() {
    const items = [];
    const fileKeys = ['submission_url', 'file_url', 'abstract_url', 'project_link', 'drive_link', 'upload_path', 'receipt_url', 'receipt_path', 'payment_screenshot'];

    state.events.forEach((ev, idx) => {
      const title = pick(ev, ['event_name', 'event_title', 'event_slug'], 'Event');
      fileKeys.forEach((k) => {
        if (ev[k]) {
          items.push({
            kind: 'Event Submission',
            title,
            field: k,
            value: ev[k],
            date: ev.updated_at || ev.created_at,
            eventIdx: idx
          });
        }
      });
    });

    state.tshirts.forEach((t) => {
      const receipt = pick(t, ['receipt_path', 'receipt_url', 'payment_screenshot'], '');
      if (receipt) {
        items.push({
          kind: 'Merch Receipt',
          title: `T-Shirt Order (${pick(t, ['size', 'tshirt_size'], 'Std')})`,
          field: 'receipt',
          value: receipt,
          date: t.created_at
        });
      }
    });

    state.stays.forEach((s) => {
      const receipt = pick(s, ['receipt_path', 'receipt_url', 'id_card_path'], '');
      if (receipt) {
        items.push({
          kind: 'Stay Document',
          title: 'Campus Accommodation',
          field: 'receipt',
          value: receipt,
          date: s.created_at
        });
      }
    });

    return items;
  }

  function renderUploads() {
    const items = collectUploads();
    $('stat-uploads').textContent = items.length;
    $('tc-uploads').textContent = items.length;
    const box = $('uploads-list');

    if (!items.length) {
      box.innerHTML = `
        <div class="empty-state">
          <p class="muted">No event files, submission links, or payment receipts uploaded yet.</p>
          <p class="muted">Once you submit an abstract, GitHub/Drive link, or UPI screenshot, it will appear right here.</p>
        </div>`;
      return;
    }

    box.innerHTML = items.map((u) => `
      <article class="glass-card item-card">
        <div class="item-top">
          <div>
            <span class="mono-label">${esc(u.kind)} · ${esc(formatDate(u.date))}</span>
            <h4 class="item-title">${esc(u.title)}</h4>
          </div>
          <span class="status-badge st-ok">UPLOADED</span>
        </div>
        <p class="mono-small">${esc(u.value)}</p>
        <div class="item-actions">
          <button type="button" class="pill-btn pill-sm pill-gradient" data-open-file="${esc(u.value)}">👁️ View / Open</button>
          ${u.eventIdx !== undefined ? `<button type="button" class="pill-btn pill-sm" data-edit-event="${u.eventIdx}">🔄 Update Link</button>` : ''}
        </div>
      </article>
    `).join('');
  }

  /* ---------- Render T-Shirts & Accommodation ---------- */
  function renderOrders() {
    $('stat-tshirts').textContent = state.tshirts.length;
    $('tc-orders').textContent = state.tshirts.length + state.stays.length;

    const tBox = $('tshirts-list');
    if (!state.tshirts.length) {
      tBox.innerHTML = `
        <div class="empty-state">
          <p class="muted">No official METALLUM 8.0 T-shirt ordered yet.</p>
          <a href="../index.html#merch" class="pill-btn pill-sm">Order Merch</a>
        </div>`;
    } else {
      tBox.innerHTML = state.tshirts.map((t, idx) => {
        const size = pick(t, ['size', 'tshirt_size'], '—');
        const qty = pick(t, ['quantity', 'qty'], 1);
        const utr = pick(t, ['utr', 'transaction_id', 'payment_ref'], '—');
        const receipt = pick(t, ['receipt_path', 'receipt_url', 'payment_screenshot'], '');
        const st = statusMeta(pick(t, ['payment_status', 'status', 'order_status', 'verification_status'], 'pending'));

        return `
          <article class="glass-card item-card">
            <div class="item-top">
              <div>
                <span class="mono-label">ORDERED ${esc(formatDate(t.created_at))}</span>
                <h4 class="item-title">METALLUM 8.0 Tee · Size ${esc(size)}</h4>
              </div>
              <span class="status-badge ${st.cls}">${esc(st.label)}</span>
            </div>
            <div class="meta-list">
              <div class="meta-row"><span>Quantity</span><strong>${esc(qty)}</strong></div>
              <div class="meta-row"><span>UTR / Ref</span><strong>${esc(utr)}</strong></div>
            </div>
            <div class="item-actions">
              ${receipt ? `<button type="button" class="pill-btn pill-sm" data-open-file="${esc(receipt)}">🖼️ View Receipt</button>` : ''}
              ${st.editable ? `<button type="button" class="pill-btn pill-sm" data-edit-tshirt="${idx}">✏️ Fix Size</button>` : ''}
            </div>
          </article>`;
      }).join('');
    }

    const sBox = $('stay-list');
    if (!state.stays.length) {
      $('stat-stay').textContent = 'No';
      sBox.innerHTML = `
        <div class="empty-state">
          <p class="muted">No campus accommodation booked yet.</p>
          <a href="../index.html#accommodation" class="pill-btn pill-sm">Book Accommodation</a>
        </div>`;
    } else {
      const latest = state.stays[0];
      const stTop = statusMeta(pick(latest, ['payment_status', 'status'], 'pending'));
      $('stat-stay').textContent = stTop.label === 'CONFIRMED' || stTop.label === 'VERIFIED' ? 'Yes' : 'Pend';

      sBox.innerHTML = state.stays.map((s) => {
        const st = statusMeta(pick(s, ['payment_status', 'status'], 'pending'));
        const days = pick(s, ['days', 'nights', 'duration'], '12–14 Feb 2027');
        const checkin = pick(s, ['check_in', 'checkin_date'], '11 Feb 2027 (Evening)');
        const receipt = pick(s, ['receipt_path', 'receipt_url'], '');

        return `
          <article class="glass-card item-card">
            <div class="item-top">
              <div>
                <span class="mono-label">REQUESTED ${esc(formatDate(s.created_at))}</span>
                <h4 class="item-title">IIEST Campus Stay Pass</h4>
              </div>
              <span class="status-badge ${st.cls}">${esc(st.label)}</span>
            </div>
            <div class="meta-list">
              <div class="meta-row"><span>Check-in</span><strong>${esc(checkin)}</strong></div>
              <div class="meta-row"><span>Duration</span><strong>${esc(days)}</strong></div>
            </div>
            <div class="item-actions">
              ${receipt ? `<button type="button" class="pill-btn pill-sm" data-open-file="${esc(receipt)}">🖼️ View Receipt</button>` : ''}
            </div>
          </article>`;
      }).join('');
    }
  }

  /* ---------- Open URL or Private Supabase Storage Receipt/Upload ---------- */
  async function openStoredFile(pathOrUrl) {
    if (/^https?:\/\//i.test(pathOrUrl)) {
      window.open(pathOrUrl, '_blank', 'noopener');
      return;
    }
    const buckets = ['payment-receipts', 'receipts', 'submissions', 'event-uploads'];
    for (const bucket of buckets) {
      const cleanPath = pathOrUrl.replace(new RegExp(`^${bucket}/`), '');
      const { data, error } = await supabase.storage.from(bucket).createSignedUrl(cleanPath, 120);
      if (!error && data?.signedUrl) {
        window.open(data.signedUrl, '_blank', 'noopener');
        return;
      }
    }
    toast('Could not generate preview link for this file.', 'err');
  }

  /* ---------- Modals for Editing Allowed Event / T-Shirt Details ---------- */
  function openModal(title, innerHtml, onSubmit) {
    $('modal-title').textContent = title;
    const form = $('modal-form');
    form.innerHTML = innerHtml;
    $('edit-modal').classList.remove('hidden');

    form.onsubmit = async (e) => {
      e.preventDefault();
      await onSubmit(form);
    };
  }

  function closeModal() {
    $('edit-modal').classList.add('hidden');
  }

  function openEventEditModal(idx) {
    const ev = state.events[idx];
    if (!ev) return;

    const title = pick(ev, ['event_name', 'event_title', 'event_slug'], 'Event');
    const teamCol = 'team_name' in ev ? 'team_name' : null;
    const memCol = ['team_members', 'members', 'teammates'].find((k) => k in ev) || null;
    const subCol = ['submission_url', 'file_url', 'abstract_url', 'project_link', 'drive_link'].find((k) => k in ev) || null;

    if (!teamCol && !memCol && !subCol) {
      toast('No editable fields found on this registration record.', 'err');
      return;
    }

    const html = `
      ${teamCol ? `
        <label class="field">
          <span class="field-lbl">Team Name</span>
          <input type="text" name="team" value="${esc(ev[teamCol] || '')}" placeholder="Team name" />
        </label>` : ''}
      ${memCol ? `
        <label class="field">
          <span class="field-lbl">Team Members (comma-separated)</span>
          <input type="text" name="members" value="${esc(Array.isArray(ev[memCol]) ? ev[memCol].join(', ') : (ev[memCol] || ''))}" />
        </label>` : ''}
      ${subCol ? `
        <label class="field">
          <span class="field-lbl">Submission / Drive / GitHub Link</span>
          <input type="url" name="submission" value="${esc(ev[subCol] || '')}" placeholder="https://..." />
        </label>` : ''}
      <div class="form-actions">
        <button type="button" class="pill-btn" id="m-cancel">Cancel</button>
        <button type="submit" class="pill-btn pill-gradient">Save Changes</button>
      </div>`;

    openModal(`Edit · ${title}`, html, async (form) => {
      const updates = {};
      if (teamCol) updates[teamCol] = form.elements.team.value.trim();
      if (memCol) {
        const raw = form.elements.members.value.trim();
        updates[memCol] = Array.isArray(ev[memCol]) ? raw.split(',').map((s) => s.trim()).filter(Boolean) : raw;
      }
      if (subCol) updates[subCol] = form.elements.submission.value.trim();

      const { data, error } = await supabase
        .from('event_registrations')
        .update(updates)
        .eq('id', ev.id)
        .select('*')
        .single();

      if (error) {
        toast(`Update blocked: ${error.message}`, 'err');
        return;
      }
      state.events[idx] = data || { ...ev, ...updates };
      renderEvents();
      renderUploads();
      closeModal();
      toast('Event registration updated!');
    });

    $('m-cancel')?.addEventListener('click', closeModal);
  }

  function openTshirtEditModal(idx) {
    const order = state.tshirts[idx];
    if (!order) return;
    const sizeCol = 'size' in order ? 'size' : 'tshirt_size';
    const current = order[sizeCol] || 'M';
    const sizes = ['XS', 'S', 'M', 'L', 'XL', 'XXL'];

    const html = `
      <label class="field">
        <span class="field-lbl">Select Correct T-Shirt Size</span>
        <select name="size">
          ${sizes.map((s) => `<option value="${s}" ${s === current ? 'selected' : ''}>${s}</option>`).join('')}
        </select>
      </label>
      <p class="muted">Size edits are locked once Finance verifies your payment.</p>
      <div class="form-actions">
        <button type="button" class="pill-btn" id="m-cancel">Cancel</button>
        <button type="submit" class="pill-btn pill-gradient">Update Size</button>
      </div>`;

    openModal('Fix T-Shirt Size', html, async (form) => {
      const nextSize = form.elements.size.value;
      const { data, error } = await supabase
        .from('tshirt_orders')
        .update({ [sizeCol]: nextSize })
        .eq('id', order.id)
        .select('*')
        .single();

      if (error) {
        toast(`Could not update size: ${error.message}`, 'err');
        return;
      }
      state.tshirts[idx] = data || { ...order, [sizeCol]: nextSize };
      renderOrders();
      closeModal();
      toast(`T-shirt size updated to ${nextSize}!`);
    });

    $('m-cancel')?.addEventListener('click', closeModal);
  }

  /* ---------- Event Delegation & Boot ---------- */
  function bindEvents() {
    $('btn-copy-id').addEventListener('click', async () => {
      const idText = $('card-metallum-id').textContent;
      try {
        await navigator.clipboard.writeText(idText);
        toast(`Copied ${idText} to clipboard!`);
      } catch {
        toast('Copy failed — select and copy manually.', 'err');
      }
    });

    $('btn-toggle-edit').addEventListener('click', () => setProfileEditMode(true));
    $('btn-cancel-edit').addEventListener('click', () => {
      renderProfile();
      setProfileEditMode(false);
    });
    $('profile-form').addEventListener('submit', saveProfileEdits);

    $('modal-close').addEventListener('click', closeModal);
    $('edit-modal').addEventListener('click', (e) => {
      if (e.target.id === 'edit-modal') closeModal();
    });

    document.addEventListener('click', (e) => {
      const openBtn = e.target.closest('[data-open-file]');
      if (openBtn) openStoredFile(openBtn.dataset.openFile);

      const evBtn = e.target.closest('[data-edit-event]');
      if (evBtn) openEventEditModal(Number(evBtn.dataset.editEvent));

      const tsBtn = e.target.closest('[data-edit-tshirt]');
      if (tsBtn) openTshirtEditModal(Number(tsBtn.dataset.editTshirt));
    });

    $('btn-signout').addEventListener('click', async () => {
      if (supabase) await supabase.auth.signOut();
      localStorage.removeItem('metallum8_user_session');
      window.location.href = '../index.html#login';
    });
  }

  async function boot() {
    initTheme();
    initHoloCard();
    initTabs();
    bindEvents();

    if (!supabase) {
      $('view-loading').classList.add('hidden');
      $('view-gate').classList.remove('hidden');
      return;
    }

    const { data: { session } } = await supabase.auth.getSession();
    if (!session?.user) {
      $('view-loading').classList.add('hidden');
      $('view-gate').classList.remove('hidden');
      return;
    }

    state.user = session.user;

    const [profRes, events, tshirts, stays] = await Promise.all([
      supabase.from('profiles').select('*').eq('id', state.user.id).maybeSingle(),
      fetchUserRows('event_registrations'),
      fetchUserRows('tshirt_orders'),
      fetchUserRows('accommodation_bookings')
    ]);

    state.rawProfile = profRes.data || {};
    state.events = events;
    state.tshirts = tshirts;
    state.stays = stays;

    renderProfile();
    renderEvents();
    renderUploads();
    renderOrders();

    $('view-loading').classList.add('hidden');
    $('view-dashboard').classList.remove('hidden');
  }

  document.addEventListener('DOMContentLoaded', boot);
})();
