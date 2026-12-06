/* ==========================================================================
   METALLUM 8.0 (2027) — SHARED SUPABASE CLIENT & AUTH HELPERS
   Save as: supabase-config.js (in root folder next to index.html)
   ========================================================================== */
(() => {
  'use strict';

  /* REPLACE THESE TWO VALUES WITH YOUR SUPABASE PROJECT CREDENTIALS */
  const SUPABASE_URL = 'https://dfmwftpotwyojjjosckn.supabase.co';
  const SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_wrtHvht9ZqfjWFYWBkHKiQ_Tg5YFgsO';

  const STORAGE_USER_KEY = 'metallum8_user_session';
  const STORAGE_EVENTS_KEY = 'metallum8_registered_events';

  const isPlaceholder =
    !SUPABASE_URL ||
    SUPABASE_URL.includes('YOUR_PROJECT_REF') ||
    !SUPABASE_PUBLISHABLE_KEY ||
    SUPABASE_PUBLISHABLE_KEY.includes('YOUR_KEY_HERE');

  let client = null;
  if (!isPlaceholder && window.supabase && typeof window.supabase.createClient === 'function') {
    client = window.supabase.createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
      auth: {
         flowType: 'pkce',
         persistSession: true,
         autoRefreshToken: true,
         detectSessionInUrl: true
      }
    });
  } else if (isPlaceholder) {
    console.warn('[METALLUM 8.0] Paste your Supabase URL and Publishable Key in supabase-config.js');
  }

  const safeSet = (key, val) => {
    try { window.localStorage.setItem(key, val); } catch { /* ignore */ }
  };

  const safeRemove = (key) => {
    try {
      window.localStorage.removeItem(key);
      window.sessionStorage.removeItem(key);
    } catch { /* ignore */ }
  };

  /* Fetch real profile + MT27-XXXXX Metallum ID from public.profiles */
  async function fetchProfile(authUser) {
    if (!client || !authUser) return null;

    let profile = null;
    for (let attempt = 0; attempt < 2; attempt += 1) {
      const { data, error } = await client
        .from('profiles')
        .select('id, metallum_id, full_name, email, phone, college, role, is_admin')
        .eq('id', authUser.id)
        .maybeSingle();

      if (!error && data) {
        profile = data;
        break;
      }
      await new Promise((r) => setTimeout(r, 350));
    }

    const meta = authUser.user_metadata || {};
    const providerRaw = authUser.app_metadata?.provider || 'email';
    const providerLabel = providerRaw === 'google' ? 'Google' : '';

    const normalized = {
      uid: authUser.id,
      id: profile?.metallum_id || 'MT27-SYNC',
      name:
        profile?.full_name ||
        meta.full_name ||
        meta.name ||
        (authUser.email ? authUser.email.split('@')[0] : 'Participant'),
      email: profile?.email || authUser.email || '',
      phone: profile?.phone || meta.phone || '',
      college: profile?.college || meta.college || '',
      role: profile?.role || meta.role || 'external',
      isAdmin: Boolean(profile?.is_admin),
      provider: providerLabel
    };

    safeSet(STORAGE_USER_KEY, JSON.stringify(normalized));
    return normalized;
  }

  /* Fetch user's real registered events & accommodation from Postgres */
  async function fetchUserActivity(authUser) {
    if (!client || !authUser) return [];

    const labels = [];
    const [{ data: events }, { data: stay }] = await Promise.all([
      client
        .from('event_registrations')
        .select('event_title, pass_id')
        .order('created_at', { ascending: false }),
      client
        .from('accommodation_bookings')
        .select('package_name, status')
        .eq('user_id', authUser.id)
        .maybeSingle()
    ]);

    if (Array.isArray(events)) {
      events.forEach((ev) => {
        if (ev.event_title) labels.push(`${ev.event_title} (${ev.pass_id})`);
      });
    }
    if (stay) {
      labels.push(`Campus Stay ₹799 [${stay.status.toUpperCase()}]`);
    }

    safeSet(STORAGE_EVENTS_KEY, JSON.stringify(labels));
    return labels;
  }

  function clearCachedSession() {
    safeRemove(STORAGE_USER_KEY);
    safeRemove(STORAGE_EVENTS_KEY);
  }

  /* Builds a clean redirect URL (strips query params & old hashes) */
  function getRedirectUrl() {
    if (window.location.protocol === 'file:') return null;
    return `${window.location.origin}${window.location.pathname}`;
  }

  window.METALLUM_DB = {
    client,
    isConfigured: Boolean(client),
    fetchProfile,
    fetchUserActivity,
    clearCachedSession,
    getRedirectUrl
  };
})();
