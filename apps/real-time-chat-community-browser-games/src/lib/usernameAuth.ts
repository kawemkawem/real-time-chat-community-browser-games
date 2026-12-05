const encoder = new TextEncoder();
const ITERATIONS = 100000;

const toHex = (bytes: Uint8Array) => Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
const fromHex = (hex: string) => new Uint8Array(hex.match(/.{1,2}/g)?.map((b) => parseInt(b, 16)) || []);

export async function hashText(value: string) {
  const digest = await crypto.subtle.digest('SHA-256', encoder.encode(value));
  return toHex(new Uint8Array(digest));
}

export async function createPasswordHash(password: string, salt = toHex(crypto.getRandomValues(new Uint8Array(16)))) {
  const key = await crypto.subtle.importKey('raw', encoder.encode(password), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: fromHex(salt), iterations: ITERATIONS }, key, 256);
  return { salt, hash: toHex(new Uint8Array(bits)) };
}

export function safeEqual(a: string, b: string) {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

export function createSessionToken() {
  return toHex(crypto.getRandomValues(new Uint8Array(32)));
}

type CredentialFields = { passwordHash?: string; passwordSalt?: string; failedLogins?: number; loginLockedUntil?: string };
export function safeProfile<T extends CredentialFields>(profile: T): Omit<T, keyof CredentialFields> {
  const { passwordHash: _passwordHash, passwordSalt: _passwordSalt, failedLogins: _failedLogins, loginLockedUntil: _loginLockedUntil, ...safe } = profile;
  return safe;
}
