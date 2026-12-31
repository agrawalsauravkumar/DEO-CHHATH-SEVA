import assert from 'node:assert/strict';
import test from 'node:test';
import express from 'express';
import { donationsRouter } from './donations';
import { repository } from '../db/repository';

test('public QR receipt verification returns accurate status and never leaks donor PII', async (context) => {
  const app = express();
  app.use(express.json());
  app.use('/api/donations', donationsRouter);
  const server = app.listen(0, '127.0.0.1');
  context.after(
    () =>
      new Promise<void>((resolve, reject) => {
        server.closeAllConnections();
        server.close((err) => (err ? reject(err) : resolve()));
      })
  );

  await new Promise<void>((resolve, reject) => {
    server.once('listening', resolve);
    server.once('error', reject);
  });
  const address = server.address();
  if (!address || typeof address === 'string') {
    throw new Error('Test server did not bind to TCP port.');
  }
  const baseUrl = `http://127.0.0.1:${address.port}/api/donations/verify`;

  // 1. Invalid format rejected with 400
  const badRes = await fetch(`${baseUrl}/bad!`);
  assert.equal(badRes.status, 400);
  const badJson = (await badRes.json()) as Record<string, unknown>;
  assert.equal(badJson.found, false);
  assert.equal(badJson.verified, false);

  // 2. Missing receipt returns 404
  const missingRes = await fetch(`${baseUrl}/DON-2026-000000`);
  assert.equal(missingRes.status, 404);
  const missingJson = (await missingRes.json()) as Record<string, unknown>;
  assert.equal(missingJson.found, false);
  assert.equal(missingJson.verified, false);

  // 3. Create a verified donation and confirm safe public proof + case-insensitive lookup
  const verifiedRec = await repository.createDonation({
    donorName: 'Saurav Agrawal',
    phone: '9876543210',
    email: 'secret-donor@example.com',
    city: 'Deo',
    pan: 'ABCDE1234F',
    amountInr: 1100,
    purpose: 'prasad',
    paymentMode: 'RAZORPAY',
    utrReference: 'pay_SECRET1234',
    message: 'Private family sankalp note',
  });
  await repository.updateDonationStatus(verifiedRec.id, 'VERIFIED', 'Admin verified');

  const okRes = await fetch(`${baseUrl}/${verifiedRec.referenceCode.toLowerCase()}`);
  assert.equal(okRes.status, 200);
  const okJson = (await okRes.json()) as Record<string, unknown>;
  assert.equal(okJson.found, true);
  assert.equal(okJson.verified, true);
  assert.equal(okJson.referenceCode, verifiedRec.referenceCode);
  assert.equal(okJson.amountInr, 1100);
  assert.equal(okJson.maskedDonorName, 'Sa**** Ag*****');
  // Strict privacy checks — ZERO sensitive PII exposed!
  for (const forbidden of ['phone', 'email', 'pan', 'utrReference', 'proofFile', 'message', 'adminNote']) {
    assert.equal(forbidden in okJson, false, `Must not leak ${forbidden}`);
  }

  // 4. Pending manual donation MUST return found=true, verified=false
  const pendingRec = await repository.createDonation({
    donorName: 'Ravi Kumar',
    phone: '9876500000',
    email: 'ravi@example.com',
    amountInr: 501,
    purpose: 'water',
    paymentMode: 'UPI',
    utrReference: '123456789012',
  });
  const pendRes = await fetch(`${baseUrl}/${pendingRec.referenceCode}`);
  assert.equal(pendRes.status, 200);
  const pendJson = (await pendRes.json()) as Record<string, unknown>;
  assert.equal(pendJson.found, true);
  assert.equal(pendJson.verified, false);
  assert.equal(pendJson.status, 'PENDING_VERIFICATION');

  // 5. Rejected donation MUST return found=true, verified=false
  await repository.updateDonationStatus(pendingRec.id, 'REJECTED', 'Invalid UTR');
  const rejRes = await fetch(`${baseUrl}/${pendingRec.referenceCode}`);
  assert.equal(rejRes.status, 200);
  const rejJson = (await rejRes.json()) as Record<string, unknown>;
  assert.equal(rejJson.found, true);
  assert.equal(rejJson.verified, false);
  assert.equal(rejJson.status, 'REJECTED');
});
