/**
 * HB.negoce Admin - Authentication Module
 * Supabase Auth Integration with Route Protection
 * Works with: Supabase Auth + Row Level Security
 */

(function () {
  'use strict';

  // ============================================
  // CONFIGURATION
  // ============================================
  const AUTH_CONFIG = {
    // Admin emails allowed to access (add your admin emails here)
    allowedEmails: [
      'admin@hbnegoce.com',
      'youssef@hbnegoce.com',
      // Add more admin emails as needed
    ],
    // Redirect URLs (relative to /admin/ folder)
    loginUrl: 'login/',
    dashboardUrl: 'index.html',
    // Session storage keys
    sessionKey: 'hb_admin_session',
    rememberKey: 'hb_admin_remember',
    // Token refresh threshold (5 minutes before expiry)
    refreshThreshold: 5 * 60 * 1000,
  };

  // ============================================
  // STATE
  // ============================================
  let supabase = null;
  let authStateInitialized = false;
  let currentSession = null;
  let refreshTimer = null;

  // ============================================
  // INITIALIZATION
  // ============================================
  function initAuth() {
    const config = window.HB_SUPABASE_CONFIG || {};
    if (!config.url || !config.anonKey) {
      console.error('[Auth] Supabase config missing');
      return false;
    }

    supabase = window.supabase.createClient(config.url, config.anonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      }
    });

    // Listen for auth state changes
    supabase.auth.onAuthStateChange(handleAuthStateChange);

    // Check for existing session on init
    checkInitialSession();

    return true;
  }

  // ============================================
  // AUTH STATE HANDLING
  // ============================================
  async function handleAuthStateChange(event, session) {
    console.log('[Auth] State changed:', event, session ? 'session exists' : 'no session');

    currentSession = session;

    switch (event) {
      case 'SIGNED_IN':
        await onSignIn(session);
        break;
      case 'SIGNED_OUT':
        onSignOut();
        break;
      case 'TOKEN_REFRESHED':
        onTokenRefreshed(session);
        break;
      case 'USER_UPDATED':
        await validateUser(session?.user);
        break;
      case 'PASSWORD_RECOVERY':
        // Handle password recovery if needed
        break;
    }
  }

  async function checkInitialSession() {
    try {
      const { data: { session }, error } = await supabase.auth.getSession();
      if (error) throw error;

      if (session) {
        await validateAndEstablishSession(session);
      } else {
        // Check for "remember me" stored credentials
        const remembered = localStorage.getItem(AUTH_CONFIG.rememberKey);
        if (remembered) {
          // Auto-login with remembered credentials (handled by Supabase persistSession)
          // Supabase handles this automatically with persistSession: true
        }
      }
    } catch (error) {
      console.error('[Auth] Initial session check failed:', error);
    } finally {
      authStateInitialized = true;
      // Trigger custom event for app to know auth is ready
      window.dispatchEvent(new CustomEvent('hb-auth-ready', { detail: { initialized: true, session: currentSession } }));
    }
  }

  async function validateAndEstablishSession(session) {
    const isValid = await validateUser(session.user);
    if (isValid) {
      await establishSession(session);
    } else {
      await signOut();
      redirectToLogin('غير مصرح لك بالوصول');
    }
  }

  async function onSignIn(session) {
    const isValid = await validateUser(session.user);
    if (!isValid) {
      await signOut();
      redirectToLogin('البريد الإلكتروني غير مصرح له بالوصول');
      return;
    }
    await establishSession(session);
    redirectToDashboard();
  }

  function onSignOut() {
    clearSession();
    stopRefreshTimer();
    redirectToLogin();
  }

  function onTokenRefreshed(session) {
    currentSession = session;
    updateStoredSession(session);
    scheduleTokenRefresh(session);
  }

  // ============================================
  // USER VALIDATION
  // ============================================
  async function validateUser(user) {
    if (!user || !user.email) {
      console.warn('[Auth] No user or email');
      return false;
    }

    // Check if email is in allowed list
    const normalizedEmail = user.email.toLowerCase().trim();
    const isAllowed = AUTH_CONFIG.allowedEmails.some(email =>
      email.toLowerCase().trim() === normalizedEmail
    );

    if (!isAllowed) {
      console.warn('[Auth] Email not in allowed list:', normalizedEmail);
      // Optional: Check if user has admin role in Supabase (custom claim or profile table)
      const hasAdminRole = await checkAdminRole(user.id);
      if (!hasAdminRole) {
        return false;
      }
    }

    // Additional verification: email confirmed
    if (!user.email_confirmed_at) {
      console.warn('[Auth] Email not confirmed');
      // Allow but warn - you might want to block unconfirmed emails
    }

    return true;
  }

  async function checkAdminRole(userId) {
    try {
      // Option 1: Check custom JWT claims (requires Supabase Edge Function or database trigger)
      // Option 2: Check profiles/admin_users table
      const { data, error } = await supabase
        .from('admin_users')
        .select('id')
        .eq('user_id', userId)
        .eq('is_active', true)
        .maybeSingle();

      return !error && !!data;
    } catch (error) {
      console.error('[Auth] Admin role check failed:', error);
      return false;
    }
  }

  // ============================================
  // SESSION MANAGEMENT
  // ============================================
  async function establishSession(session) {
    currentSession = session;

    // Store session info (non-sensitive)
    const sessionData = {
      user: {
        id: session.user.id,
        email: session.user.email,
        role: session.user.role,
        app_metadata: session.user.app_metadata,
        user_metadata: session.user.user_metadata,
      },
      expiresAt: session.expires_at ? session.expires_at * 1000 : null,
      accessToken: session.access_token, // Store for API calls if needed
    };

    sessionStorage.setItem(AUTH_CONFIG.sessionKey, JSON.stringify(sessionData));
    updateStoredSession(session);
    scheduleTokenRefresh(session);

    // Notify app
    window.dispatchEvent(new CustomEvent('hb-auth-session-established', { detail: sessionData }));
  }

  function updateStoredSession(session) {
    if (!session) return;
    const sessionData = {
      user: {
        id: session.user.id,
        email: session.user.email,
      },
      expiresAt: session.expires_at ? session.expires_at * 1000 : null,
    };
    sessionStorage.setItem(AUTH_CONFIG.sessionKey, JSON.stringify(sessionData));
  }

  function clearSession() {
    currentSession = null;
    sessionStorage.removeItem(AUTH_CONFIG.sessionKey);
    window.dispatchEvent(new CustomEvent('hb-auth-session-cleared'));
  }

  function getStoredSession() {
    try {
      const data = sessionStorage.getItem(AUTH_CONFIG.sessionKey);
      return data ? JSON.parse(data) : null;
    } catch {
      return null;
    }
  }

  // ============================================
  // TOKEN REFRESH SCHEDULING
  // ============================================
  function scheduleTokenRefresh(session) {
    stopRefreshTimer();

    if (!session?.expires_at) return;

    const expiresAt = session.expires_at * 1000;
    const now = Date.now();
    const timeUntilExpiry = expiresAt - now;
    const refreshAt = timeUntilExpiry - AUTH_CONFIG.refreshThreshold;

    if (refreshAt > 0) {
      refreshTimer = setTimeout(async () => {
        console.log('[Auth] Proactive token refresh');
        const { error } = await supabase.auth.refreshSession();
        if (error) {
          console.error('[Auth] Token refresh failed:', error);
          // Session might be expired, user will be redirected on next check
        }
      }, refreshAt);
    }
  }

  function stopRefreshTimer() {
    if (refreshTimer) {
      clearTimeout(refreshTimer);
      refreshTimer = null;
    }
  }

  // ============================================
  // PUBLIC API
  // ============================================
  async function signIn(email, password, remember = false) {
    if (!supabase) throw new Error('Auth not initialized');

    // Normalize email
    const normalizedEmail = email.toLowerCase().trim();

    // Quick check before sending to Supabase
    if (!AUTH_CONFIG.allowedEmails.some(e => e.toLowerCase() === normalizedEmail)) {
      // Still try - maybe they're in admin_users table
      // But we can give early warning
    }

    const { data, error } = await supabase.auth.signInWithPassword({
      email: normalizedEmail,
      password,
    });

    if (error) throw error;

    // Handle "remember me"
    if (remember) {
      localStorage.setItem(AUTH_CONFIG.rememberKey, 'true');
    } else {
      localStorage.removeItem(AUTH_CONFIG.rememberKey);
    }

    return data;
  }

  async function signOut() {
    if (!supabase) return;
    localStorage.removeItem(AUTH_CONFIG.rememberKey);
    const { error } = await supabase.auth.signOut();
    if (error) console.error('[Auth] Sign out error:', error);
  }

  async function resetPassword(email) {
    if (!supabase) throw new Error('Auth not initialized');
    const { error } = await supabase.auth.resetPasswordForEmail(email.toLowerCase().trim(), {
      redirectTo: window.location.origin + '/admin/reset-password.html', // Create this page if needed
    });
    if (error) throw error;
  }

  async function updatePassword(newPassword) {
    if (!supabase) throw new Error('Auth not initialized');
    const { error } = await supabase.auth.updateUser({ password: newPassword });
    if (error) throw error;
  }

  function getCurrentUser() {
    return currentSession?.user || null;
  }

  function getCurrentSession() {
    return currentSession;
  }

  function isAuthenticated() {
    return !!currentSession?.user;
  }

  function isAuthorized() {
    const user = currentSession?.user;
    if (!user) return false;
    return AUTH_CONFIG.allowedEmails.some(e => e.toLowerCase() === user.email?.toLowerCase().trim());
  }

  function requireAuth() {
    if (!isAuthenticated()) {
      redirectToLogin('يجب تسجيل الدخول أولاً');
      return false;
    }
    if (!isAuthorized()) {
      signOut();
      redirectToLogin('غير مصرح لك بالوصول');
      return false;
    }
    return true;
  }

  function redirectToLogin(message = '') {
    const loginUrl = AUTH_CONFIG.loginUrl + (message ? `?error=${encodeURIComponent(message)}` : '');
    window.location.href = loginUrl;
  }

  function redirectToDashboard() {
    window.location.href = AUTH_CONFIG.dashboardUrl;
  }

  // ============================================
  // EXPORT
  // ============================================
  window.HBAdminAuth = {
    init: initAuth,
    signIn,
    signOut,
    resetPassword,
    updatePassword,
    getCurrentUser,
    getCurrentSession,
    isAuthenticated,
    isAuthorized,
    requireAuth,
    redirectToLogin,
    redirectToDashboard,
    getStoredSession,
    CONFIG: AUTH_CONFIG,
  };

  // Auto-initialize when DOM ready
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initAuth);
  } else {
    initAuth();
  }
})();