const TOKEN_KEY = 'landhub.token'
const isLocalHost =
  typeof window !== 'undefined' &&
  (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1')

export const API_BASE_URL = isLocalHost
  ? ''
  : (import.meta.env.VITE_API_URL || '').replace(/\/$/, '')

export function apiUrl(path) {
  return `${API_BASE_URL}${path}`
}

export function getStoredToken() {
  try {
    return window.localStorage.getItem(TOKEN_KEY) || ''
  } catch {
    return ''
  }
}

export function setStoredToken(token) {
  try {
    if (token) window.localStorage.setItem(TOKEN_KEY, token)
    else window.localStorage.removeItem(TOKEN_KEY)
  } catch {
    // Ignore storage errors in restricted contexts.
  }
}

export function clearStoredToken() {
  setStoredToken('')
}

export async function apiRequest(path, { method = 'GET', token, body, timeoutMs = 12000 } = {}) {
  const headers = {}
  if (body !== undefined) headers['Content-Type'] = 'application/json'
  if (token) headers.Authorization = `Bearer ${token}`

  const controller = new AbortController()
  const timer = window.setTimeout(() => controller.abort(), timeoutMs)
  try {
    const response = await fetch(apiUrl(path), {
      method,
      headers,
      credentials: 'include',
      body: body !== undefined ? JSON.stringify(body) : undefined,
      signal: controller.signal,
    })
    const data = await response.json().catch(() => ({}))
    if (!response.ok) {
      const error = new Error(data.message || 'Request failed')
      error.status = response.status
      throw error
    }
    return data
  } catch (err) {
    if (err?.name === 'AbortError') {
      throw new Error('Request timed out. Make sure the backend server is running.')
    }
    throw err
  } finally {
    window.clearTimeout(timer)
  }
}

export function fetchCurrentUser(token) {
  return apiRequest('/api/auth/me', { token })
}

const pendingExchangeByCode = new Map()

export function exchangeGoogleCode(code) {
  if (!pendingExchangeByCode.has(code)) {
    const promise = apiRequest('/api/auth/google/exchange', {
      method: 'POST',
      body: { code },
    }).catch((err) => {
      pendingExchangeByCode.delete(code)
      throw err
    })
    pendingExchangeByCode.set(code, promise)
  }
  return pendingExchangeByCode.get(code)
}

export function logoutSession(token) {
  return apiRequest('/api/auth/logout', {
    method: 'POST',
    token,
  })
}

export function updateProfile(token, { username }) {
  return apiRequest('/api/auth/me', {
    method: 'PATCH',
    token,
    body: { username },
  })
}

export function uploadE2EEPublicKey(token, publicKey) {
  return apiRequest('/api/auth/e2ee-key', {
    method: 'POST',
    token,
    body: { publicKey },
  })
}

export function changePassword(token, { currentPassword, newPassword }) {
  return apiRequest('/api/auth/change-password', {
    method: 'POST',
    token,
    body: { currentPassword, newPassword },
  })
}

export function getPhoneVerificationStatus(token, phone) {
  const query = phone ? `?phone=${encodeURIComponent(phone)}` : ''
  return apiRequest(`/api/phone-verification/status${query}`, { token })
}

export function sendPhoneOtp(token, { phone }) {
  return apiRequest('/api/phone-verification/send', {
    method: 'POST',
    token,
    body: { phone },
  })
}

export function resendPhoneOtp(token, { phone }) {
  return apiRequest('/api/phone-verification/resend', {
    method: 'POST',
    token,
    body: { phone },
  })
}

export function verifyPhoneOtp(token, { phone, otp }) {
  return apiRequest('/api/phone-verification/verify', {
    method: 'POST',
    token,
    body: { phone, otp },
  })
}

export function submitIdVerification(token, { idType, idNumber }) {
  return apiRequest('/api/auth/verify-id', {
    method: 'POST',
    token,
    body: { idType, idNumber },
  })
}

export function fetchInquiries(token) {
  return apiRequest('/api/inquiries', { token })
}

export function createOrOpenInquiry(token, payload) {
  return apiRequest('/api/inquiries', {
    method: 'POST',
    token,
    body: payload,
  })
}

export function sendChatMessage(token, payload) {
  return apiRequest('/api/chat/messages', {
    method: 'POST',
    token,
    body: payload,
    timeoutMs: 30000,
  })
}

export function deleteInquiry(token, id) {
  return apiRequest(`/api/inquiries/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    token,
  })
}

export function deleteProperty(token, id) {
  return apiRequest(`/api/properties/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    token,
  })
}
