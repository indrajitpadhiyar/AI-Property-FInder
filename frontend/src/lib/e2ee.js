const STORAGE_PREFIX = 'landhub.e2ee.v1.'
const E2EE_PREFIX = 'e2ee:v1:'
const sharedKeyCache = new WeakMap()

function toBase64(bytes) {
  let binary = ''
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i])
  }
  return btoa(binary)
}

function fromBase64(b64) {
  const binary = atob(b64)
  const bytes = new Uint8Array(binary.length)
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i)
  }
  return bytes
}

export function isE2EEPayload(value) {
  return typeof value === 'string' && value.startsWith(E2EE_PREFIX)
}

export function getPartnerPublicKey(thread) {
  if (!thread) return ''
  return thread.isOwnerView ? thread.buyerPublicKey || '' : thread.ownerPublicKey || ''
}

export async function ensureUserE2EEKeys(userId, serverPublicKey, uploadPublicKeyFn) {
  if (!userId || !globalThis.crypto?.subtle) return null

  const storageKey = `${STORAGE_PREFIX}${userId}`
  let stored = null
  try {
    const raw = window.localStorage.getItem(storageKey)
    stored = raw ? JSON.parse(raw) : null
  } catch {
    stored = null
  }

  let publicKeyJwk = stored?.publicKeyJwk || null
  let privateKeyJwk = stored?.privateKeyJwk || null
  let privateKey = null

  if (publicKeyJwk && privateKeyJwk) {
    try {
      privateKey = await globalThis.crypto.subtle.importKey(
        'jwk',
        privateKeyJwk,
        { name: 'ECDH', namedCurve: 'P-256' },
        false,
        ['deriveKey']
      )
    } catch {
      privateKey = null
    }
  }

  if (!privateKey) {
    const keyPair = await globalThis.crypto.subtle.generateKey(
      { name: 'ECDH', namedCurve: 'P-256' },
      true,
      ['deriveKey']
    )
    publicKeyJwk = await globalThis.crypto.subtle.exportKey('jwk', keyPair.publicKey)
    privateKeyJwk = await globalThis.crypto.subtle.exportKey('jwk', keyPair.privateKey)
    privateKey = keyPair.privateKey
    try {
      window.localStorage.setItem(storageKey, JSON.stringify({ publicKeyJwk, privateKeyJwk }))
    } catch {
      // Ignore storage errors
    }
  }

  const serializedPublic = JSON.stringify({
    kty: publicKeyJwk.kty,
    crv: publicKeyJwk.crv,
    x: publicKeyJwk.x,
    y: publicKeyJwk.y,
    ext: true,
  })

  if (uploadPublicKeyFn && serverPublicKey !== serializedPublic) {
    uploadPublicKeyFn(serializedPublic).catch(() => {})
  }

  return {
    userId,
    publicKey: serializedPublic,
    privateKey,
  }
}

async function getSharedAesKey(myPrivateKey, partnerPublicKeyJson) {
  if (!myPrivateKey || !partnerPublicKeyJson || !globalThis.crypto?.subtle) return null
  let perPrivateMap = sharedKeyCache.get(myPrivateKey)
  if (!perPrivateMap) {
    perPrivateMap = new Map()
    sharedKeyCache.set(myPrivateKey, perPrivateMap)
  }
  const cacheEntry = perPrivateMap.get(partnerPublicKeyJson)
  if (cacheEntry) return cacheEntry

  const parsed = JSON.parse(partnerPublicKeyJson)
  const partnerPub = await globalThis.crypto.subtle.importKey(
    'jwk',
    parsed,
    { name: 'ECDH', namedCurve: 'P-256' },
    false,
    []
  )
  const aesKey = await globalThis.crypto.subtle.deriveKey(
    { name: 'ECDH', public: partnerPub },
    myPrivateKey,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt']
  )
  perPrivateMap.set(partnerPublicKeyJson, aesKey)
  return aesKey
}

export async function encryptForPartner(plainText, myPrivateKey, partnerPublicKeyJson) {
  if (!plainText || !myPrivateKey || !partnerPublicKeyJson) return plainText
  try {
    const aesKey = await getSharedAesKey(myPrivateKey, partnerPublicKeyJson)
    if (!aesKey) return plainText
    const iv = globalThis.crypto.getRandomValues(new Uint8Array(12))
    const encoded = new TextEncoder().encode(plainText)
    const encrypted = await globalThis.crypto.subtle.encrypt({ name: 'AES-GCM', iv }, aesKey, encoded)
    return `${E2EE_PREFIX}${toBase64(iv)}:${toBase64(new Uint8Array(encrypted))}`
  } catch {
    return plainText
  }
}

export async function decryptFromPartner(payload, myPrivateKey, partnerPublicKeyJson) {
  if (!isE2EEPayload(payload)) return payload
  if (!myPrivateKey || !partnerPublicKeyJson) return '🔒 Encrypted message'
  try {
    const rest = payload.slice(E2EE_PREFIX.length)
    const colonIdx = rest.indexOf(':')
    if (colonIdx === -1) return '🔒 Encrypted message'
    const iv = fromBase64(rest.slice(0, colonIdx))
    const ct = fromBase64(rest.slice(colonIdx + 1))
    const aesKey = await getSharedAesKey(myPrivateKey, partnerPublicKeyJson)
    if (!aesKey) return '🔒 Encrypted message'
    const decrypted = await globalThis.crypto.subtle.decrypt({ name: 'AES-GCM', iv }, aesKey, ct)
    return new TextDecoder().decode(decrypted)
  } catch {
    return '🔒 Encrypted message'
  }
}

export async function decryptInquiryThread(thread, myPrivateKey) {
  if (!thread) return thread
  const partnerPub = getPartnerPublicKey(thread)
  const [lastMessage, messages] = await Promise.all([
    decryptFromPartner(thread.lastMessage, myPrivateKey, partnerPub),
    Promise.all(
      (thread.messages || []).map(async (msg) => ({
        ...msg,
        text: await decryptFromPartner(msg.text, myPrivateKey, partnerPub),
      }))
    ),
  ])
  return {
    ...thread,
    e2eeActive: Boolean(myPrivateKey && partnerPub),
    lastMessage,
    messages,
  }
}
