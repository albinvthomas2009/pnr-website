import test from 'node:test';
import assert from 'node:assert/strict';
import { SAMPLE_BOOKING_UNITS } from '../data/luminaProject';
import {
  addSampleUnitToShortlist,
  getSampleUnitsForVariant,
  removeSampleUnitFromShortlist,
  validateDemoEnquiry,
} from './bookingDemoLogic';

test('shortlist add and remove prevents duplicates cleanly', () => {
  let shortlist: string[] = [];
  shortlist = addSampleUnitToShortlist(shortlist, 'demo-a-01');
  shortlist = addSampleUnitToShortlist(shortlist, 'demo-a-01');
  shortlist = addSampleUnitToShortlist(shortlist, 'demo-b-01');
  assert.deepEqual(shortlist, ['demo-a-01', 'demo-b-01']);

  shortlist = removeSampleUnitFromShortlist(shortlist, 'demo-a-01');
  assert.deepEqual(shortlist, ['demo-b-01']);
});

test('getSampleUnitsForVariant filters units for selected apartment variant', () => {
  const typeAUnits = getSampleUnitsForVariant(SAMPLE_BOOKING_UNITS, 'type-a-floors-4-12');
  assert.equal(typeAUnits.length, 2);
  assert.ok(typeAUnits.every((u) => u.sampleLabel.includes('Demo')));
});

test('validateDemoEnquiry enforces required fields and non-empty shortlist', () => {
  const invalidEmpty = validateDemoEnquiry(
    { fullName: 'A', email: 'bad', phone: '123', notes: '' },
    0
  );
  assert.equal(invalidEmpty.isValid, false);
  assert.ok(invalidEmpty.errors.fullName);
  assert.ok(invalidEmpty.errors.email);
  assert.ok(invalidEmpty.errors.phone);
  assert.ok(invalidEmpty.shortlistError);

  const valid = validateDemoEnquiry(
    { fullName: 'Ananya Menon', email: 'ananya@example.com', phone: '+91 9876543210', notes: 'Afternoon callback' },
    1
  );
  assert.equal(valid.isValid, true);
  assert.deepEqual(valid.errors, {});
  assert.equal(valid.shortlistError, undefined);
});
