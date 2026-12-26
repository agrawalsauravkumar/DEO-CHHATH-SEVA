import assert from 'node:assert/strict';
import test from 'node:test';
import { LoginAttemptLimiter } from './loginRateLimit';

test('limits repeated administrator login attempts within the configured window', () => {
  const limiter = new LoginAttemptLimiter(3, 60_000);

  assert.equal(limiter.consume('127.0.0.1', 1_000).allowed, true);
  assert.equal(limiter.consume('127.0.0.1', 2_000).allowed, true);
  assert.equal(limiter.consume('127.0.0.1', 3_000).allowed, true);
  assert.deepEqual(limiter.consume('127.0.0.1', 4_000), {
    allowed: false,
    retryAfterSeconds: 57,
  });
  assert.equal(limiter.consume('127.0.0.1', 61_001).allowed, true);
});

test('tracks login attempts independently and clears them after successful login', () => {
  const limiter = new LoginAttemptLimiter(1, 60_000);

  assert.equal(limiter.consume('192.0.2.1', 1_000).allowed, true);
  assert.equal(limiter.consume('192.0.2.2', 1_000).allowed, true);
  assert.equal(limiter.consume('192.0.2.1', 2_000).allowed, false);
  limiter.reset('192.0.2.1');
  assert.equal(limiter.consume('192.0.2.1', 3_000).allowed, true);
});

test('bounds tracked keys and rejects new keys when the limiter is saturated', () => {
  const limiter = new LoginAttemptLimiter(2, 60_000, 1);

  assert.equal(limiter.consume('192.0.2.1', 1_000).allowed, true);
  assert.deepEqual(limiter.consume('192.0.2.2', 1_000), {
    allowed: false,
    retryAfterSeconds: 60,
  });
  assert.equal(limiter.consume('192.0.2.2', 61_001).allowed, true);
});
