const baseUrl = import.meta.env?.BASE_URL || '/';
const normalizedBase = baseUrl.endsWith('/') ? baseUrl : `${baseUrl}/`;
export const siteBuildId = typeof __APP_BUILD_ID__ === 'undefined' ? 'local' : __APP_BUILD_ID__;

export function siteAsset(path = '') {
  const value = String(path ?? '');
  if (/^(?:[a-z][a-z\d+.-]*:)?\/\//iu.test(value)) return value;
  if (normalizedBase !== '/' && value.startsWith(normalizedBase)) return value;
  return `${normalizedBase}${value.replace(/^\/+/, '')}`;
}

export function siteImage(path = '') {
  const value = siteAsset(path);
  if (!value) return value;
  const hashAt = value.indexOf('#');
  const pathAndQuery = hashAt < 0 ? value : value.slice(0, hashAt);
  const fragment = hashAt < 0 ? '' : value.slice(hashAt);
  const separator = pathAndQuery.includes('?') ? '&' : '?';
  return `${pathAndQuery}${separator}v=${encodeURIComponent(siteBuildId)}${fragment}`;
}
