/**
 * Shared JSON loader for Dua and Ziyarat collection data.
 * Resolves paths relative to this module so GitHub Pages subpaths and
 * Capacitor's packaged web root both work without assuming "/" is the app root.
 */
const DATA_ROOT = new URL('../../data/', import.meta.url);

export async function fetchJson(relativePath, options = {}) {
  if (typeof relativePath !== 'string' || !relativePath.trim() ||
      relativePath.startsWith('/') || relativePath.includes('\\')) {
    throw new TypeError('A valid relative data path is required.');
  }

  const segments = relativePath.split('/');
  if (segments.some(segment => !segment || segment === '.' || segment === '..')) {
    throw new TypeError('The data path contains an invalid segment.');
  }

  const url = new URL(relativePath, DATA_ROOT);
  if (url.origin !== DATA_ROOT.origin || !url.pathname.startsWith(DATA_ROOT.pathname)) {
    throw new TypeError('The data path must remain inside the application data directory.');
  }

  let response;
  try {
    response = await fetch(url.href, { cache: 'no-cache', ...options });
  } catch (error) {
    throw new Error('Could not reach ' + relativePath + '. Check your connection and try again.', { cause: error });
  }

  if (!response.ok) {
    throw new Error('Could not load ' + relativePath + ' (HTTP ' + response.status + ').');
  }

  try {
    return await response.json();
  } catch (error) {
    throw new Error('The data file ' + relativePath + ' is not valid JSON.', { cause: error });
  }
}
