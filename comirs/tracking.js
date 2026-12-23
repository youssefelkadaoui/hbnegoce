/**
 * HB.negoce - Ad Tracking Module
 * Meta Pixel ID: 4021596771469994
 * TikTok Pixel ID: DBJ5SVRC77U4J2JQP740
 * Currency: MAD
 */

(function () {
  'use strict';

  // Configuration
  const CONFIG = {
    metaPixelId: '4021596771469994',
    tiktokPixelId: 'DBJ5SVRC77U4J2JQP740',
    currency: 'MAD',
    debug: false // Set to true for console logging
  };

  // Event deduplication - track fired events to prevent duplicates
  const firedEvents = new Map();

  // Helper to generate deduplication key
  function getDedupKey(eventName, data) {
    const relevantData = {
      eventName,
      contentIds: data.content_ids || [],
      contentType: data.content_type,
      value: data.value,
      currency: data.currency,
      orderId: data.order_id || ''
    };
    return JSON.stringify(relevantData);
  }

  // Check if event was already fired recently (within 2 seconds)
  function isDuplicate(eventName, data) {
    const key = getDedupKey(eventName, data);
    const now = Date.now();
    const lastFired = firedEvents.get(key);

    if (lastFired && now - lastFired < 2000) {
      return true;
    }

    firedEvents.set(key, now);

    // Clean old entries periodically
    if (firedEvents.size > 100) {
      const cutoff = now - 10000;
      for (const [k, v] of firedEvents.entries()) {
        if (v < cutoff) firedEvents.delete(k);
      }
    }

    return false;
  }

  // Logging helper
  function log(eventName, data) {
    if (CONFIG.debug) {
      console.log(`[Tracking] ${eventName}`, data);
    }
  }

  // Meta Pixel (fbq) wrapper
  function trackMeta(eventName, parameters) {
    if (typeof window.fbq === 'function') {
      try {
        window.fbq('track', eventName, parameters);
        log(`Meta: ${eventName}`, parameters);
      } catch (e) {
        console.error('Meta Pixel error:', e);
      }
    } else if (CONFIG.debug) {
      console.warn('[Tracking] Meta Pixel (fbq) not loaded yet');
    }
  }

  // TikTok Pixel (ttq) wrapper
  function trackTikTok(eventName, parameters) {
    if (typeof window.ttq === 'function') {
      try {
        window.ttq.track(eventName, parameters);
        log(`TikTok: ${eventName}`, parameters);
      } catch (e) {
        console.error('TikTok Pixel error:', e);
      }
    } else if (CONFIG.debug) {
      console.warn('[Tracking] TikTok Pixel (ttq) not loaded yet');
    }
  }

  // Track on both platforms with deduplication
  function track(eventName, parameters = {}) {
    // Add currency to all events
    const params = {
      ...parameters,
      currency: parameters.currency || CONFIG.currency
    };

    if (isDuplicate(eventName, params)) {
      if (CONFIG.debug) console.log(`[Tracking] Duplicate prevented: ${eventName}`);
      return;
    }

    trackMeta(eventName, params);
    trackTikTok(eventName, params);
  }

  // ============================================
  // E-COMMERCE EVENTS
  // ============================================

  // Page View - fires on every page load
  function trackPageView(pageName = document.title, pageUrl = window.location.href) {
    track('PageView', {
      page_name: pageName,
      page_url: pageUrl
    });
  }

  // ViewContent - when user views a product page
  function trackViewContent(product) {
    if (!product || !product.id) {
      if (CONFIG.debug) console.warn('[Tracking] ViewContent: invalid product');
      return;
    }

    track('ViewContent', {
      content_ids: [String(product.id)],
      content_type: 'product',
      content_name: product.name,
      content_category: product.category || '',
      content_brand: product.brand || '',
      value: Number(product.price) || 0,
      currency: CONFIG.currency,
      num_items: 1
    });
  }

  // AddToCart - when user adds product to cart
  function trackAddToCart(product, quantity = 1) {
    if (!product || !product.id) {
      if (CONFIG.debug) console.warn('[Tracking] AddToCart: invalid product');
      return;
    }

    const value = (Number(product.price) || 0) * quantity;

    track('AddToCart', {
      content_ids: [String(product.id)],
      content_type: 'product',
      content_name: product.name,
      content_category: product.category || '',
      content_brand: product.brand || '',
      value: value,
      currency: CONFIG.currency,
      quantity: quantity,
      num_items: quantity
    });
  }

  // InitiateCheckout - when user starts checkout process
  function trackInitiateCheckout(cartItems) {
    if (!cartItems || !cartItems.length) {
      if (CONFIG.debug) console.warn('[Tracking] InitiateCheckout: empty cart');
      return;
    }

    const contentIds = cartItems.map(item => String(item.id));
    const totalValue = cartItems.reduce((sum, item) =>
      sum + (Number(item.price) || 0) * (Number(item.qty) || 1), 0
    );
    const totalQuantity = cartItems.reduce((sum, item) => sum + (Number(item.qty) || 1), 0);

    track('InitiateCheckout', {
      content_ids: contentIds,
      content_type: 'product',
      content_name: cartItems.map(item => item.name).join(', '),
      value: totalValue,
      currency: CONFIG.currency,
      num_items: totalQuantity,
      contents: cartItems.map(item => ({
        id: String(item.id),
        name: item.name,
        category: item.category || '',
        brand: item.brand || '',
        price: Number(item.price) || 0,
        quantity: Number(item.qty) || 1
      }))
    });
  }

  // Purchase - when order is confirmed (only on thank-you page)
  function trackPurchase(orderData) {
    if (!orderData || !orderData.orderId) {
      if (CONFIG.debug) console.warn('[Tracking] Purchase: invalid order data');
      return;
    }

    // Only send product-level data, NO personal customer data
    const contentIds = orderData.items.map(item => String(item.id));
    const totalValue = Number(orderData.total) || 0;
    const totalQuantity = orderData.items.reduce((sum, item) => sum + (Number(item.qty) || 1), 0);

    track('Purchase', {
      content_ids: contentIds,
      content_type: 'product',
      content_name: orderData.items.map(item => item.name).join(', '),
      value: totalValue,
      currency: orderData.currency || CONFIG.currency,
      num_items: totalQuantity,
      order_id: orderData.orderId,
      contents: orderData.items.map(item => ({
        id: String(item.id),
        name: item.name,
        category: item.category || '',
        brand: item.brand || '',
        price: Number(item.price) || 0,
        quantity: Number(item.qty) || 1
      }))
    });

    // Mark purchase as tracked for this order ID to prevent duplicates
    firedEvents.set(`purchase_${orderData.orderId}`, Date.now());
  }

  // ============================================
  // INITIALIZATION
  // ============================================

  // Initialize pixels (called once per page)
  function initPixels() {
    // Meta Pixel initialization
    if (typeof window.fbq === 'undefined') {
      window.fbq = function () {
        window.fbq.callMethod ?
          window.fbq.callMethod.apply(window.fbq, arguments) :
          window.fbq.queue.push(arguments);
      };
      window.fbq.queue = [];
      window.fbq.version = '2.0';
      window.fbq.loaded = true;

      const script = document.createElement('script');
      script.async = true;
      script.src = 'https://connect.facebook.net/en_US/fbevents.js';
      document.head.appendChild(script);
    }

    // Initialize Meta Pixel with ID
    if (typeof window.fbq === 'function') {
      window.fbq('init', CONFIG.metaPixelId);
      if (CONFIG.debug) console.log('[Tracking] Meta Pixel initialized');
    }

    // TikTok Pixel initialization
    if (typeof window.ttq === 'undefined') {
      window.ttq = window.ttq || [];
      window.ttq.load = function (pixelId) {
        window.ttq.pixelId = pixelId;
        const script = document.createElement('script');
        script.async = true;
        script.src = 'https://analytics.tiktok.com/i18n/pixel/events.js';
        document.head.appendChild(script);
      };
    }

    // Initialize TikTok Pixel with ID
    if (typeof window.ttq === 'function' || Array.isArray(window.ttq)) {
      window.ttq.load(CONFIG.tiktokPixelId);
      if (CONFIG.debug) console.log('[Tracking] TikTok Pixel initialized');
    }

    // Track PageView on init
    trackPageView();
  }

  // Expose tracking functions globally
  window.HBTracking = {
    init: initPixels,
    trackPageView,
    trackViewContent,
    trackAddToCart,
    trackInitiateCheckout,
    trackPurchase,
    CONFIG
  };

  // Auto-initialize when DOM is ready
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initPixels);
  } else {
    initPixels();
  }
})();