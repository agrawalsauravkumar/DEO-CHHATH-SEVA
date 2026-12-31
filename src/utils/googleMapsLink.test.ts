import assert from 'node:assert/strict';
import test from 'node:test';
import {
  extractCoordsFromGoogleMapsInput,
  isAllowedGoogleMapsUrl,
  isGoogleShortMapsUrl,
} from './googleMapsLink';

test('extracts coordinates from plain lat, lng string', () => {
  assert.deepEqual(extractCoordsFromGoogleMapsInput('24.65871, 84.436984'), {
    latitude: 24.65871,
    longitude: 84.436984,
  });
});

test('prefers exact !3d!4d pin over viewport @lat,lng', () => {
  const url =
    'https://www.google.com/maps/place/Sun+Temple/@24.650000,84.430000,17z/data=!3m1!4b1!4m6!3m5!1s0x0:0x0!8m2!3d24.65871!4d84.436984';
  assert.deepEqual(extractCoordsFromGoogleMapsInput(url), {
    latitude: 24.65871,
    longitude: 84.436984,
  });
});

test('extracts coordinates from ?q= and @ viewport URLs', () => {
  assert.deepEqual(
    extractCoordsFromGoogleMapsInput('https://maps.google.com/?q=24.661068,84.432698'),
    { latitude: 24.661068, longitude: 84.432698 }
  );
  assert.deepEqual(
    extractCoordsFromGoogleMapsInput('https://www.google.com/maps/@24.656474,84.438600,18z'),
    { latitude: 24.656474, longitude: 84.4386 }
  );
});

test('rejects invalid coordinates and non-Google hosts (SSRF guard)', () => {
  assert.equal(extractCoordsFromGoogleMapsInput('999, 84.43'), null);
  assert.equal(isAllowedGoogleMapsUrl('http://127.0.0.1:3000/secret'), false);
  assert.equal(isAllowedGoogleMapsUrl('https://evil.example.com/maps/@24.6,84.4'), false);
  assert.equal(isAllowedGoogleMapsUrl('https://maps.app.goo.gl/AbCdEf123'), true);
  assert.equal(isGoogleShortMapsUrl('https://maps.app.goo.gl/AbCdEf123'), true);
  assert.equal(isGoogleShortMapsUrl('https://www.google.com/maps/@24.6,84.4,17z'), false);
});
