import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ADMIN_LOCKOUT_MS,
  ADMIN_MAX_FAILED_ATTEMPTS,
  computeLockoutRemainingMs,
  DEFAULT_ADMIN_EMAILS,
  generateSecuritySalt,
  hashSecurityPin,
  isAuthorizedAdminEmail,
  normalizeEmailList,
  validateAdminPinSetup,
  verifySecurityPin,
} from './adminSecurity';

test('isAuthorizedAdminEmail allows only verified owner accounts and blocks storefront customers', () => {
  assert.ok(DEFAULT_ADMIN_EMAILS.includes('mrsanfuivlogs@gmail.com'));
  assert.equal(isAuthorizedAdminEmail('mrsanfuivlogs@gmail.com'), true);
  assert.equal(isAuthorizedAdminEmail('MRSANFUIVLOGS@gmail.com'), true);
  assert.equal(isAuthorizedAdminEmail('admin@zavra.in'), true);

  // Storefront customer email and synthetic phone accounts must never be granted admin access automatically
  assert.equal(isAuthorizedAdminEmail('techsanfui@gmail.com'), false);
  assert.equal(isAuthorizedAdminEmail('919876543210@phone.zavra.in'), false);
  assert.equal(isAuthorizedAdminEmail(null), false);
  assert.equal(isAuthorizedAdminEmail(''), false);

  // Extra allowlist support (ignoring synthetic phone emails)
  assert.equal(
    isAuthorizedAdminEmail('ops@zavra.in', ['ops@zavra.in', '919999999999@phone.zavra.in']),
    true,
  );
});

test('normalizeEmailList deduplicates and lowercases valid emails cleanly', () => {
  assert.deepEqual(
    normalizeEmailList(['  Admin@Zavra.in ', 'admin@zavra.in', 'invalid-email', 'Owner@Zavra.in']),
    ['admin@zavra.in', 'owner@zavra.in'],
  );
});

test('validateAdminPinSetup rejects weak, short, mismatched, or spaced PINs', () => {
  assert.equal(validateAdminPinSetup('123', '123'), 'Security PIN must be between 4 and 12 characters.');
  assert.equal(validateAdminPinSetup('1234', '1234')?.includes('stronger'), true);
  assert.equal(validateAdminPinSetup('0000', '0000')?.includes('stronger'), true);
  assert.equal(validateAdminPinSetup('84 92', '84 92'), 'Security PIN cannot contain spaces.');
  assert.equal(validateAdminPinSetup('849201', '849202'), 'Security PIN and confirmation do not match.');
  assert.equal(validateAdminPinSetup('849201', '849201'), null);
});

test('hashSecurityPin and verifySecurityPin hash with per-vault salt and verify securely', async () => {
  const saltA = generateSecuritySalt();
  const saltB = generateSecuritySalt();
  assert.notEqual(saltA, saltB);

  const hashA = await hashSecurityPin('948271', saltA);
  const hashB = await hashSecurityPin('948271', saltB);
  assert.equal(hashA.length, 64);
  assert.notEqual(hashA, hashB);
  assert.equal(hashA.includes('948271'), false);

  assert.equal(await verifySecurityPin('948271', saltA, hashA), true);
  assert.equal(await verifySecurityPin('948272', saltA, hashA), false);
  assert.equal(await verifySecurityPin('948271', saltB, hashA), false);
});

test('computeLockoutRemainingMs triggers cooldown after max failed attempts and clears after expiry', () => {
  const failTime = 1_700_000_000_000;
  assert.equal(computeLockoutRemainingMs(4, failTime, failTime + 1000), 0);
  assert.equal(
    computeLockoutRemainingMs(ADMIN_MAX_FAILED_ATTEMPTS, failTime, failTime + 15_000),
    ADMIN_LOCKOUT_MS - 15_000,
  );
  assert.equal(
    computeLockoutRemainingMs(ADMIN_MAX_FAILED_ATTEMPTS, failTime, failTime + ADMIN_LOCKOUT_MS + 1),
    0,
  );
});
