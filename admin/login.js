/**
 * HB.negoce Admin - Login Page Logic
 * Handles login form, validation, and UI interactions
 */

(function () {
  'use strict';

  // ============================================
  // DOM ELEMENTS
  // ============================================
  const form = document.getElementById('loginForm');
  const emailInput = document.getElementById('email');
  const passwordInput = document.getElementById('password');
  const rememberCheckbox = document.getElementById('remember');
  const loginBtn = document.getElementById('loginBtn');
  const loginSpinner = document.getElementById('loginSpinner');
  const errorMessage = document.getElementById('errorMessage');
  const forgotPasswordLink = document.getElementById('forgotPassword');

  // ============================================
  // STATE
  // ============================================
  let isSubmitting = false;

  // ============================================
  // INITIALIZATION
  // ============================================
  function init() {
    // Check for error message in URL
    const urlParams = new URLSearchParams(window.location.search);
    const error = urlParams.get('error');
    if (error) {
      showError(decodeURIComponent(error));
    }

    // Check if already authenticated (redirect to dashboard)
    checkExistingAuth();

    // Event listeners
    form.addEventListener('submit', handleSubmit);
    emailInput.addEventListener('input', clearError);
    passwordInput.addEventListener('input', clearError);
    forgotPasswordLink.addEventListener('click', handleForgotPassword);

    // Listen for auth ready
    window.addEventListener('hb-auth-ready', onAuthReady);
  }

  function checkExistingAuth() {
    // If Supabase has a session, auth.js will handle redirect
    // We just wait for hb-auth-ready event
  }

  function onAuthReady(event) {
    if (event.detail.session && window.HBAdminAuth?.isAuthorized()) {
      // Already logged in and authorized
      window.HBAdminAuth.redirectToDashboard();
    }
  }

  // ============================================
  // FORM HANDLING
  // ============================================
  async function handleSubmit(event) {
    event.preventDefault();

    if (isSubmitting) return;

    const email = emailInput.value.trim().toLowerCase();
    const password = passwordInput.value;
    const remember = rememberCheckbox.checked;

    // Client-side validation
    if (!validateForm(email, password)) return;

    setSubmitting(true);
    hideError();

    try {
      await window.HBAdminAuth.signIn(email, password, remember);
      // Success - auth.js will handle redirect via onAuthStateChange
    } catch (error) {
      console.error('[Login] Sign in error:', error);
      handleAuthError(error);
    } finally {
      setSubmitting(false);
    }
  }

  function validateForm(email, password) {
    if (!email) {
      showError('الرجاء إدخال البريد الإلكتروني');
      emailInput.focus();
      return false;
    }

    if (!isValidEmail(email)) {
      showError('صيغة البريد الإلكتروني غير صحيحة');
      emailInput.focus();
      return false;
    }

    if (!password) {
      showError('الرجاء إدخال كلمة المرور');
      passwordInput.focus();
      return false;
    }

    if (password.length < 6) {
      showError('كلمة المرور قصيرة جداً');
      passwordInput.focus();
      return false;
    }

    return true;
  }

  function isValidEmail(email) {
    // Basic email validation
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  }

  function handleAuthError(error) {
    const errorMessages = {
      'Invalid login credentials': 'بيانات الدخول غير صحيحة',
      'Email not confirmed': 'البريد الإلكتروني غير مؤكد. تحقق من صندوق الوارد',
      'Too many requests': 'محاولات كثيرة جداً. يرجى الانتظار قليلاً',
      'User not found': 'الحساب غير موجود',
      'Invalid email': 'البريد الإلكتروني غير صالح',
    };

    const message = errorMessages[error.message] || error.message || 'حدث خطأ غير متوقع';
    showError(message);

    // Shake animation on form
    form.style.animation = 'shake 0.4s ease';
    setTimeout(() => form.style.animation = '', 400);
  }

  async function handleForgotPassword(event) {
    event.preventDefault();

    const email = emailInput.value.trim().toLowerCase();

    if (!email || !isValidEmail(email)) {
      showError('الرجاء إدخال بريد إلكتروني صحيح أولاً');
      emailInput.focus();
      return;
    }

    try {
      setSubmitting(true);
      await window.HBAdminAuth.resetPassword(email);
      showSuccess('تم إرسال رابط إعادة تعيين كلمة المرور إلى بريدك الإلكتروني');
    } catch (error) {
      console.error('[Login] Reset password error:', error);
      showError('تعذر إرسال رابط إعادة التعيين: ' + error.message);
    } finally {
      setSubmitting(false);
    }
  }

  // ============================================
  // UI HELPERS
  // ============================================
  function setSubmitting(submitting) {
    isSubmitting = submitting;
    loginBtn.disabled = submitting;
    loginSpinner.hidden = !submitting;
    loginBtn.querySelector('i').style.display = submitting ? 'none' : 'inline';
    emailInput.disabled = submitting;
    passwordInput.disabled = submitting;
    rememberCheckbox.disabled = submitting;
  }

  function showError(message) {
    errorMessage.textContent = message;
    errorMessage.classList.add('show');
    errorMessage.style.background = '#fff0ef';
    errorMessage.style.borderColor = '#f3c6c0';
    errorMessage.style.color = '#a33f37';
  }

  function showSuccess(message) {
    errorMessage.textContent = message;
    errorMessage.classList.add('show');
    errorMessage.style.background = '#eafaf1';
    errorMessage.style.borderColor = '#bce8c9';
    errorMessage.style.color = '#257344';
  }

  function hideError() {
    errorMessage.classList.remove('show');
  }

  function clearError() {
    if (errorMessage.classList.contains('show')) {
      hideError();
    }
  }

  // ============================================
  // START
  // ============================================
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();