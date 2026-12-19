import test from 'node:test';
import assert from 'node:assert/strict';
import {
  findRoom3DEntry,
  hasInteractive3DRoom,
  LUMINA_3D_ROOM_REGISTRY,
} from './lumina3DRoomRegistry';

test('3D room registry covers all 15 Lumina A(1) spaces with interactive 3D builders ready', () => {
  assert.equal(LUMINA_3D_ROOM_REGISTRY.length, 15);

  const living = findRoom3DEntry('sim-01-living');
  assert.ok(living);
  assert.equal(living.name, 'Living Room');
  assert.equal(living.dimensions.lengthCm, 330);
  assert.equal(living.dimensions.widthCm, 340);
  assert.equal(living.dimensions.areaSqM, 11.22);
  assert.equal(living.dimensions.clearHeightCm, 280);
  assert.equal(living.status, 'ready');
  assert.equal(typeof living.loadBuilder, 'function');

  // Alias lookup from 2D Floor Plan Explorer
  assert.equal(hasInteractive3DRoom('a-living'), true);
  assert.equal(hasInteractive3DRoom('a-dining'), true);
  assert.equal(hasInteractive3DRoom('a-kitchen'), true);
  assert.equal(hasInteractive3DRoom('a-balcony'), true);

  // Every single one of the 15 rooms is ready with a valid lazy loader
  for (const room of LUMINA_3D_ROOM_REGISTRY) {
    assert.equal(room.status, 'ready', `${room.roomId} should be ready`);
    assert.equal(typeof room.loadBuilder, 'function', `${room.roomId} should define loadBuilder`);
    assert.equal(hasInteractive3DRoom(room.roomId), true);
  }
});
