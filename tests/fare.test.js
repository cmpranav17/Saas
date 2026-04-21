import test from 'node:test';
import assert from 'node:assert/strict';
import { estimateFare, getSurgeMultiplier } from '../src/fare.js';

const vehicle = {
  baseFare: 100,
  perKmFare: 20
};

test('surge multiplier peak and off-peak windows', () => {
  assert.equal(getSurgeMultiplier(3), 1.25);
  assert.equal(getSurgeMultiplier(18), 1.25);
  assert.equal(getSurgeMultiplier(22), 1.1);
  assert.equal(getSurgeMultiplier(11), 1);
});

test('fare estimate includes helper and floor fees', () => {
  const fare = estimateFare({
    vehicleType: vehicle,
    distanceKm: 5,
    helpers: 2,
    floors: 1,
    hourUtc: 11
  });

  assert.equal(fare.baseFare, 100);
  assert.equal(fare.distanceFare, 100);
  assert.equal(fare.helperFee, 150);
  assert.equal(fare.floorHandlingFee, 30);
  assert.equal(fare.total, 380);
});
