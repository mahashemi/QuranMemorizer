/**
 * Shared JSON loader for Dua and Ziyarat collection data.
 * Resolve from this script's URL, not the site origin, so GitHub Pages
 * project paths and Capacitor's packaged web root both work.
 */
(function (root) {
  'use strict';
  const scriptUrl = document.currentScript && document.currentScript.src;
  const appRoot = scriptUrl
    ? new URL('../../', scriptUrl)
    : new URL('./', document.baseURI);

  async function fetchJson(relativePath, options) {
    if (typeof relativePath !== 'string' || !relativePath.trim() ||
        relativePath.startsWith('/') || relativePath.includes('\\')) {
      throw new TypeError('A valid relative data path is required.');
    }
    const segments = relativePath.split('/');
    if (segments.some(segment => !segment || segment === '.' || segment === '..')) {
      throw new TypeError('The data path contains an invalid segment.');
    }
    if (!relativePath.startsWith('data/')) {
      throw new TypeError('Collection data must be loaded from the application data directory.');
    }
    const url = new URL(relativePath, appRoot);
    if (url.origin !== appRoot.origin || !url.pathname.startsWith(appRoot.pathname + 'data/')) {
      throw new TypeError('The data path must remain inside the application data directory.');
    }

    let response;
    try {
      response = await fetch(url.href, Object.assign({ cache: 'no-cache' }, options || {}));
    } catch (error) {
      throw new Error('Could not reach ' + relativePath + '. Check your connection and try again.');
    }
    if (!response.ok) {
      throw new Error('Could not load ' + relativePath + ' (HTTP ' + response.status + ').');
    }
    try {
      return await response.json();
    } catch (error) {
      throw new Error('The data file ' + relativePath + ' is not valid JSON.');
    }
  }

  root.QuranMemorizerData = Object.freeze({ fetchJson });
})(window);
