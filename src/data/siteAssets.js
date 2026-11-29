const baseUrl = import.meta.env?.BASE_URL || '/';
const normalizedBase = baseUrl.endsWith('/') ? baseUrl : `${baseUrl}/`;

export function siteAsset(path = '') {
  const value = String(path ?? '');
  if (/^(?:[a-z][a-z\d+.-]*:)?\/\//iu.test(value)) return value;
  return `${normalizedBase}${value.replace(/^\/+/, '')}`;
}
