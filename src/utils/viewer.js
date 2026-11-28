export const CAMERA_LIMITS = {
  minRadius: 6.4,
  maxRadius: 15.5,
  minPhi: 0.22,
  maxPhi: Math.PI * 0.78,
};

export function clamp(value, minimum, maximum) {
  return Math.min(Math.max(value, minimum), maximum);
}

export function orbitFromPosition(position, target = [0, 0, 0]) {
  const offset = position.map((value, index) => value - target[index]);
  const radius = Math.hypot(...offset);
  const theta = Math.atan2(offset[0], offset[2]);
  const phi = Math.acos(clamp(offset[1] / radius, -1, 1));

  return { radius, theta, phi };
}

export function positionFromOrbit(orbit, target = [0, 0, 0]) {
  const sinPhi = Math.sin(orbit.phi);
  return [
    target[0] + orbit.radius * sinPhi * Math.sin(orbit.theta),
    target[1] + orbit.radius * Math.cos(orbit.phi),
    target[2] + orbit.radius * sinPhi * Math.cos(orbit.theta),
  ];
}

export function applyKeyboardOrbit(orbit, key) {
  const next = { ...orbit };
  const angleStep = 0.12;
  let changed = true;

  switch (key) {
    case 'ArrowLeft':
      next.theta -= angleStep;
      break;
    case 'ArrowRight':
      next.theta += angleStep;
      break;
    case 'ArrowUp':
      next.phi -= angleStep;
      break;
    case 'ArrowDown':
      next.phi += angleStep;
      break;
    case '+':
    case '=':
      next.radius *= 0.9;
      break;
    case '-':
    case '_':
      next.radius *= 1.1;
      break;
    default:
      changed = false;
  }

  if (!changed) return orbit;

  next.phi = clamp(next.phi, CAMERA_LIMITS.minPhi, CAMERA_LIMITS.maxPhi);
  next.radius = clamp(next.radius, CAMERA_LIMITS.minRadius, CAMERA_LIMITS.maxRadius);
  return next;
}

export function getViewerQuality({ isCompact, reducedMotion }) {
  return {
    dpr: isCompact ? 1 : [1, 1.75],
    antialias: !isCompact,
    shadows: !isCompact,
    postprocessing: !isCompact && !reducedMotion,
  };
}
