const API = (import.meta.env.VITE_API_URL || 'http://localhost:5000').replace(/\/$/, '');
export function getToken() { return localStorage.getItem('campusdrive_token'); }
export function setToken(token) { token ? localStorage.setItem('campusdrive_token', token) : localStorage.removeItem('campusdrive_token'); }
export async function api(path, options = {}) {
  const headers = { ...(options.headers || {}) };
  if (getToken()) headers.Authorization = `Bearer ${getToken()}`;
  if (!(options.body instanceof FormData) && options.body) headers['Content-Type'] = 'application/json';
  const response = await fetch(`${API}${path}`, { ...options, headers });
  const data = response.status === 204 ? {} : await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.message || `Request failed (${response.status})`);
  return data;
}
export { API };
