export const DEFAULT_ADMIN_EMAILS: string[] = [
  'mrsanfuivlogs@gmail.com',
  'admin@zavra.in',
  'supportzavra@gmail.com',
];

export const ADMIN_VAULT_STORAGE_KEY = 'zv_admin_vault_v1';
export const ADMIN_MAX_FAILED_ATTEMPTS = 5;
export const ADMIN_LOCKOUT_MS = 60_000;
export const ADMIN_IDLE_TIMEOUT_MS = 15 * 60 * 1000;

export interface AdminSecurityVault {
  pinSalt: string;
  pinHash: string;
  allowedEmails: string[];
  updatedAt: number;
  updatedBy?: string;
}

const WEAK_PINS = new Set([
  '0000',
  '1111',
  '2222',
  '3333',
  '4444',
  '5555',
  '6666',
  '7777',
  '8888',
  '9999',
  '1234',
  '4321',
  '123456',
  '654321',
  '000000',
  '111111',
  'password',
  'admin',
  'zavra',
]);

export function normalizeEmailList(emails: string[]): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const raw of emails) {
    const clean = String(raw || '').trim().toLowerCase();
    if (!clean || !clean.includes('@')) continue;
    if (seen.has(clean)) continue;
    seen.add(clean);
    out.push(clean);
  }
  return out;
}

export function isAuthorizedAdminEmail(
  email: string | null | undefined,
  extraAllowedEmails: string[] = [],
): boolean {
  const normalized = String(email || '').trim().toLowerCase();
  if (!normalized || normalized.endsWith('@phone.zavra.in')) {
    return false;
  }
  const allowlist = new Set(
    normalizeEmailList([...DEFAULT_ADMIN_EMAILS, ...extraAllowedEmails]),
  );
  return allowlist.has(normalized);
}

export function validateAdminPinSetup(pin: string, confirmPin: string): string | null {
  const clean = String(pin || '').trim();
  const cleanConfirm = String(confirmPin || '').trim();
  if (clean.length < 4 || clean.length > 12) {
    return 'Security PIN must be between 4 and 12 characters.';
  }
  if (/\s/.test(clean)) {
    return 'Security PIN cannot contain spaces.';
  }
  if (WEAK_PINS.has(clean.toLowerCase())) {
    return 'Please choose a stronger Security PIN (avoid simple sequences like 1234 or 0000).';
  }
  if (clean !== cleanConfirm) {
    return 'Security PIN and confirmation do not match.';
  }
  return null;
}

function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export function generateSecuritySalt(): string {
  const bytes = new Uint8Array(16);
  if (typeof globalThis.crypto?.getRandomValues === 'function') {
    globalThis.crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < bytes.length; i += 1) {
      bytes[i] = Math.floor(Math.random() * 256);
    }
  }
  return bytesToHex(bytes);
}

export async function hashSecurityPin(pin: string, salt: string): Promise<string> {
  const cleanPin = String(pin || '').trim();
  const cleanSalt = String(salt || '').trim();
  if (!cleanPin || !cleanSalt) return '';
  const data = new TextEncoder().encode(`zavra-admin-vault::${cleanSalt}::${cleanPin}`);
  const subtle = globalThis.crypto?.subtle;
  if (!subtle) {
    throw new Error('Web Crypto subtle API is required to hash Admin Security PIN.');
  }
  const digest = await subtle.digest('SHA-256', data);
  return bytesToHex(new Uint8Array(digest));
}

export async function verifySecurityPin(
  pin: string,
  salt: string,
  expectedHash: string,
): Promise<boolean> {
  if (!pin || !salt || !expectedHash) return false;
  const computed = await hashSecurityPin(pin, salt);
  if (computed.length !== expectedHash.length) return false;
  let diff = 0;
  for (let i = 0; i < computed.length; i += 1) {
    diff |= computed.charCodeAt(i) ^ expectedHash.charCodeAt(i);
  }
  return diff === 0;
}

export function computeLockoutRemainingMs(
  failedAttempts: number,
  lastFailedAtMs: number | null,
  nowMs = Date.now(),
): number {
  if (failedAttempts < ADMIN_MAX_FAILED_ATTEMPTS || !lastFailedAtMs) {
    return 0;
  }
  const elapsed = Math.max(0, nowMs - lastFailedAtMs);
  return Math.max(0, ADMIN_LOCKOUT_MS - elapsed);
}
