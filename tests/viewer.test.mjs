import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyKeyboardOrbit,
  CAMERA_LIMITS,
  getViewerQuality,
  orbitFromPosition,
  positionFromOrbit,
} from '../src/utils/viewer.js';

test('position and spherical orbit convert without drift', () => {
  const position = [6.4, 4.1, 7.8];
  const restored = positionFromOrbit(orbitFromPosition(position));
  restored.forEach((value, index) => assert.ok(Math.abs(value - position[index]) < 0.000001));
});

test('keyboard orbit changes direction and respects polar limits', () => {
  const orbit = { radius: 10, theta: 0, phi: CAMERA_LIMITS.minPhi };
  const result = applyKeyboardOrbit(orbit, 'ArrowUp');
  assert.equal(result.theta, orbit.theta);
  assert.equal(result.phi, CAMERA_LIMITS.minPhi);
  assert.equal(applyKeyboardOrbit(orbit, 'ArrowRight').theta, 0.12);
});

test('keyboard zoom is clamped to safe distances', () => {
  const orbit = { radius: 10, theta: 0, phi: 1 };
  assert.equal(
    applyKeyboardOrbit({ ...orbit, radius: CAMERA_LIMITS.maxRadius }, '-').radius,
    CAMERA_LIMITS.maxRadius,
  );
  assert.equal(
    applyKeyboardOrbit({ ...orbit, radius: CAMERA_LIMITS.minRadius }, '+').radius,
    CAMERA_LIMITS.minRadius,
  );
});

test('unrelated keys leave the orbit unchanged', () => {
  const orbit = { radius: 10, theta: 0.4, phi: 1 };
  assert.equal(applyKeyboardOrbit(orbit, 'Enter'), orbit);
});

test('compact and reduced-motion modes lower rendering cost', () => {
  assert.deepEqual(
    getViewerQuality({ isCompact: true, reducedMotion: false }),
    { dpr: 1, antialias: false, shadows: false, postprocessing: false },
  );
  assert.equal(
    getViewerQuality({ isCompact: false, reducedMotion: true }).postprocessing,
    false,
  );
});
