/**
 * HB.negoce Admin - Reset Password Page Logic
 * Handles password update after email recovery link
 */

(function () {
  'use strict';

  // ============================================
  // DOM ELEMENTS
  // ============================================
  const form = document.getElementById('resetForm');
  const newPasswordInput = document.getElementById('newPassword');
  const confirmPasswordInput = document.getElementById('confirmPassword');
  const resetBtn = document.getElementById('resetBtn');
  const resetSpinner = document.getElementById('resetSpinner');
  const messageEl = document.getElementById('message');

  // Requirements
  const reqLength = document.getElementById('reqLength');
  const reqUpper = document.getElementById('reqUpper');
  const reqLower = document.getElementById('reqLower');
  const reqNumber = document.getElementById('reqNumber');
  const reqSymbol = document.getElementById('reqSymbol');

  // ============================================
  // STATE
  // ============================================
  let isSubmitting = false;

  // ============================================
  // INITIALIZATION
  // ============================================
  function init() {
    // Check for recovery session in URL
    checkRecoverySession();

    // Event listeners
    form.addEventListener('submit', handleSubmit);
    newPasswordInput.addEventListener('input', validatePassword);
    confirmPasswordInput.addEventListener('input', validateConfirmPassword);
    newPasswordInput.addEventListener('input', clearMessage);
    confirmPasswordInput.addEventListener('input', clearMessage);
  }

  function checkRecoverySession() {
    // Supabase puts the recovery token in the URL hash
    // The auth.js handles the session automatically via onAuthStateChange
    // We just need to verify user is in recovery mode
    const hash = window.location.hash;
    if (hash.includes('type=recovery') || hash.includes('access_token')) {
      showInfo('يرجى تعيين كلمة مرور جديدة');
    }
  }

  // ============================================
  // PASSWORD VALIDATION
  // ============================================
  function validatePassword() {
    const password = newPasswordInput.value;
    const checks = {
      length: password.length >= 8,
      upper: /[A-Z]/.test(password),
      lower: /[a-z]/.test(password),
      number: /[0-9]/.test(password),
      symbol: /[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(password),
    };

    updateRequirement(reqLength, checks.length);
    updateRequirement(reqUpper, checks.upper);
    updateRequirement(reqLower, checks.lower);
    updateRequirement(reqNumber, checks.number);
    updateRequirement(reqSymbol, checks.symbol);

    return Object.values(checks).every(v => v);
  }

  function validateConfirmPassword() {
    const password = newPasswordInput.value;
    const confirm = confirmPasswordInput.value;

    if (confirm && password !== confirm) {
      confirmPasswordInput.setCustomValidity('كلمتا المرور غير متطابقتين');
    } else {
      confirmPasswordInput.setCustomValidity('');
    }

    return password === confirm;
  }

  function updateRequirement(element, isValid) {
    element.classList.toggle('valid', isValid);
    element.classList.toggle('invalid', !isValid);
    element.className = `fas fa-circle ${isValid ? 'valid' : 'invalid'}`;
  }

  // ============================================
  // FORM HANDLING
  // ============================================
  async function handleSubmit(event) {
    event.preventDefault();

    if (isSubmitting) return;

    const password = newPasswordInput.value;
    const confirm = confirmPasswordInput.value;

    // Validation
    if (!validatePassword()) {
      showError('كلمة المرور لا تفي بالمتطلبات الأمنية');
      newPasswordInput.focus();
      return;
    }

    if (!validateConfirmPassword()) {
      showError('كلمتا المرور غير متطابقتين');
      confirmPasswordInput.focus();
      return;
    }

    setSubmitting(true);
    hideMessage();

    try {
      await window.HBAdminAuth.updatePassword(password);
      showSuccess('تم تحديث كلمة المرور بنجاح! جاري التوجيه...');

      // Redirect to login after short delay
      setTimeout(() => {
        window.location.href = 'login.html?reset=success';
      }, 2000);
    } catch (error) {
      console.error('[Reset Password] Error:', error);
      handleError(error);
    } finally {
      setSubmitting(false);
    }
  }

  function handleError(error) {
    const messages = {
      'Auth session missing': 'جلسة الاستعادة منتهية. يرجى طلب رابط جديد من صفحة الدخول.',
      'Token has expired or is invalid': 'رابط إعادة التعيين منتهي الصلاحية أو غير صالح.',
      'Password should be at least 6 characters': 'كلمة المرور قصيرة جداً (الحد الأدنى 6 أحرف).',
    };
    showError(messages[error.message] || error.message || 'حدث خطأ غير متوقع');
  }

  // ============================================
  // UI HELPERS
  // ============================================
  function setSubmitting(submitting) {
    isSubmitting = submitting;
    resetBtn.disabled = submitting;
    resetSpinner.hidden = !submitting;
    resetBtn.querySelector('i').style.display = submitting ? 'none' : 'inline';
    newPasswordInput.disabled = submitting;
    confirmPasswordInput.disabled = submitting;
  }

  function showError(text) {
    messageEl.textContent = text;
    messageEl.className = 'message error show';
  }

  function showSuccess(text) {
    messageEl.textContent = text;
    messageEl.className = 'message success show';
  }

  function showInfo(text) {
    messageEl.textContent = text;
    messageEl.className = 'message info show';
  }

  function hideMessage() {
    messageEl.classList.remove('show');
  }

  function clearMessage() {
    if (messageEl.classList.contains('show')) {
      hideMessage();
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