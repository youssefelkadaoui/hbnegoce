(function () {
  function getDriveImageId(value) {
    const input = String(value || '').trim();
    if (!input) return '';
    if (!/^https?:\/\//i.test(input)) return /^[\w-]+$/.test(input) ? input : '';

    try {
      const url = new URL(input);
      if (!/(^|\.)drive\.google\.com$|(^|\.)drive\.usercontent\.google\.com$|(^|\.)googleusercontent\.com$/i.test(url.hostname)) return '';
      return url.pathname.match(/\/(?:file\/)?d\/([\w-]+)/i)?.[1]
        || url.searchParams.get('id')
        || '';
    } catch (_) {
      return '';
    }
  }

  function isLocalPath(input) {
    // Check if it's a local relative path (starts with ./, ../, images/, /images/, etc.)
    return /^(\.?\/|images\/)/i.test(input);
  }

  function normalize(value) {
    const input = String(value || '').trim();
    if (!input) return '';
    
    // If it's a local path, return as-is (let the browser resolve it relative to the page)
    if (isLocalPath(input)) {
      return input;
    }
    
    const id = getDriveImageId(input);
    if (!/^https?:\/\//i.test(input)) return `https://lh3.googleusercontent.com/${encodeURIComponent(input)}`;
    if (id && /(^|\.)googleusercontent\.com$/i.test(new URL(input).hostname)) {
      return `https://lh3.googleusercontent.com/d/${encodeURIComponent(id)}=s0`;
    }
    return id ? `https://drive.google.com/uc?export=view&id=${encodeURIComponent(id)}` : input;
  }

  document.addEventListener('error', event => {
    const image = event.target;
    if (!(image instanceof HTMLImageElement)) return;
    const id = getDriveImageId(image.dataset.driveSource || image.currentSrc || image.src);
    if (!id) return;

    image.dataset.driveSource = image.dataset.driveSource || image.currentSrc || image.src;
    const fallbackUrls = [
      `https://lh3.googleusercontent.com/d/${encodeURIComponent(id)}=s0`,
      `https://drive.google.com/thumbnail?id=${encodeURIComponent(id)}&sz=w2000`,
      `https://drive.google.com/uc?export=download&id=${encodeURIComponent(id)}`
    ];
    const attempt = Number(image.dataset.driveFallbackAttempt || 0);
    if (attempt >= fallbackUrls.length) return;
    image.dataset.driveFallbackAttempt = String(attempt + 1);
    image.src = fallbackUrls[attempt];
  }, true);

  window.HBImages = { normalize };
}());
