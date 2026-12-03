/**
 * Client HTTP minimal vers l'API (Render).
 * - injecte le token JWT stocké localement ;
 * - normalise les erreurs en messages lisibles ;
 * - déconnecte proprement si la session a expiré (401).
 */

const RAW_BASE = import.meta.env.VITE_API_URL || 'http://localhost:4000';
export const API_URL = RAW_BASE.replace(/\/+$/, '');

const TOKEN_KEY = 'pea.v1.token';

export function getToken() {
  try {
    return window.localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setToken(token) {
  try {
    if (token) window.localStorage.setItem(TOKEN_KEY, token);
    else window.localStorage.removeItem(TOKEN_KEY);
  } catch {
    /* stockage indisponible : la session ne survivra pas au rechargement */
  }
}

export class ApiError extends Error {
  constructor(message, status) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

/** Callback branché par AuthProvider pour réagir à une session expirée. */
let onUnauthorized = null;
export function setUnauthorizedHandler(handler) {
  onUnauthorized = handler;
}

async function request(method, path, { body, auth = true } = {}) {
  const headers = {};
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (auth) {
    const token = getToken();
    if (token) headers.Authorization = `Bearer ${token}`;
  }

  let response;
  try {
    response = await fetch(`${API_URL}${path}`, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new ApiError(
      'Serveur injoignable. Vérifiez votre connexion, ou que l’API est démarrée et que ce domaine est autorisé à l’appeler.',
      0,
    );
  }

  if (response.status === 401 && auth) {
    setToken(null);
    onUnauthorized?.();
  }

  if (response.status === 204) return null;

  const text = await response.text();
  let payload = null;
  if (text) {
    try {
      payload = JSON.parse(text);
    } catch {
      payload = null;
    }
  }

  if (!response.ok) {
    const message =
      payload?.error ||
      (response.status === 413
        ? 'Charge trop volumineuse.'
        : `Erreur du serveur (${response.status}).`);
    throw new ApiError(message, response.status);
  }

  return payload;
}

export const api = {
  get: (path, options) => request('GET', path, options),
  post: (path, body, options) => request('POST', path, { ...options, body }),
  put: (path, body, options) => request('PUT', path, { ...options, body }),
  patch: (path, body, options) => request('PATCH', path, { ...options, body }),
  del: (path, options) => request('DELETE', path, options),
};

/** Récupère une réponse binaire (PDF du TP) en conservant l'authentification. */
export async function fetchBinary(path) {
  const token = getToken();
  const headers = token ? { Authorization: `Bearer ${token}` } : {};

  let response;
  try {
    response = await fetch(`${API_URL}${path}`, { headers });
  } catch {
    throw new ApiError('Serveur injoignable.', 0);
  }

  if (response.status === 401) {
    setToken(null);
    onUnauthorized?.();
    throw new ApiError('Session expirée, reconnectez-vous.', 401);
  }
  if (!response.ok) {
    let message = `Erreur du serveur (${response.status}).`;
    try {
      const payload = await response.json();
      if (payload?.error) message = payload.error;
    } catch {
      /* réponse non JSON : on garde le message générique */
    }
    throw new ApiError(message, response.status);
  }

  return response.arrayBuffer();
}
