import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js';
import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const outputPath = path.join(projectRoot, 'public', 'models', 'orbital-probe.glb');
const requiredParts = ['structure-body', 'solar-left', 'solar-right', 'antenna', 'thrusters'];

// Three r180 uses FileReader for its binary GLB container. Node provides Blob,
// so this small adapter keeps the exporter completely local and dependency-free.
if (!globalThis.FileReader) {
  globalThis.FileReader = class NodeFileReader {
    readAsArrayBuffer(blob) {
      blob.arrayBuffer().then(
        (result) => {
          this.result = result;
          this.onloadend?.();
        },
        (error) => {
          this.error = error;
          this.onerror?.(error);
        },
      );
    }
  };
}

const materials = {
  ivory: new THREE.MeshStandardMaterial({ color: 0xded9c9, roughness: 0.46, metalness: 0.18 }),
  ink: new THREE.MeshStandardMaterial({ color: 0x10182b, roughness: 0.4, metalness: 0.42 }),
  panel: new THREE.MeshStandardMaterial({ color: 0x1b2a43, roughness: 0.5, metalness: 0.32 }),
  orange: new THREE.MeshStandardMaterial({ color: 0xf06432, roughness: 0.38, metalness: 0.24 }),
  teal: new THREE.MeshStandardMaterial({ color: 0x2e6f7e, roughness: 0.34, metalness: 0.4 }),
  steel: new THREE.MeshStandardMaterial({ color: 0x667085, roughness: 0.32, metalness: 0.72 }),
  gold: new THREE.MeshStandardMaterial({ color: 0xb79a63, roughness: 0.5, metalness: 0.68 }),
  solar: new THREE.MeshStandardMaterial({ color: 0x153c5b, roughness: 0.3, metalness: 0.62 }),
  cell: new THREE.MeshStandardMaterial({ color: 0x2e6f7e, roughness: 0.26, metalness: 0.58 }),
  glass: new THREE.MeshStandardMaterial({
    color: 0x9ad4dc,
    roughness: 0.12,
    metalness: 0.25,
    emissive: 0x173f4a,
    emissiveIntensity: 0.35,
  }),
  dish: new THREE.MeshStandardMaterial({
    color: 0xe7e1d4,
    roughness: 0.36,
    metalness: 0.35,
    side: THREE.DoubleSide,
  }),
  nozzle: new THREE.MeshStandardMaterial({
    color: 0x667085,
    roughness: 0.3,
    metalness: 0.8,
    side: THREE.DoubleSide,
  }),
};

function addMesh(name, geometry, material, position, parent, rotation = [0, 0, 0]) {
  const object = new THREE.Mesh(geometry, material);
  object.name = name;
  object.position.set(...position);
  object.rotation.set(...rotation);
  object.castShadow = true;
  object.receiveShadow = true;
  parent.add(object);
  return object;
}

function addMergedBoxes(name, boxes, material, parent) {
  const geometries = boxes.map(({ size, position }) => {
    const geometry = new THREE.BoxGeometry(...size);
    geometry.translate(...position);
    return geometry;
  });
  const merged = mergeGeometries(geometries, false);
  geometries.forEach((geometry) => geometry.dispose());
  return addMesh(name, merged, material, [0, 0, 0], parent);
}

function createBody(root) {
  const body = new THREE.Group();
  body.name = 'structure-body';
  root.add(body);

  addMesh(
    'bus-main-frame',
    new RoundedBoxGeometry(1.5, 1.4, 1.4, 2, 0.08),
    materials.ivory,
    [0, 0, 0],
    body,
  );
  addMesh(
    'front-instrument-panel',
    new RoundedBoxGeometry(1.18, 0.92, 0.08, 2, 0.04),
    materials.ink,
    [0, 0, 0.73],
    body,
  );
  addMesh(
    'front-panel-inset',
    new RoundedBoxGeometry(0.96, 0.68, 0.03, 2, 0.025),
    materials.panel,
    [0, 0, 0.785],
    body,
  );

  addMergedBoxes(
    'frame-corner-rails',
    [
      ...[-0.69, 0.69].flatMap((x) =>
        [-0.64, 0.64].map((z) => ({ size: [0.055, 1.24, 0.055], position: [x, 0, z] })),
      ),
      ...[-0.61, 0.61].flatMap((y) =>
        [-0.64, 0.64].map((z) => ({ size: [1.36, 0.055, 0.055], position: [0, y, z] })),
      ),
    ],
    materials.steel,
    body,
  );

  addMergedBoxes(
    'thermal-side-panels',
    [-1, 1].map((side) => ({
      size: [0.045, 1.02, 1.02],
      position: [side * 0.775, 0, 0],
    })),
    materials.gold,
    body,
  );

  addMergedBoxes(
    'status-indicators',
    [
      { size: [0.16, 0.055, 0.018], position: [-0.31, -0.2, 0.814] },
      { size: [0.09, 0.055, 0.018], position: [-0.12, -0.2, 0.814] },
      { size: [0.12, 0.055, 0.018], position: [0.04, -0.2, 0.814] },
    ],
    materials.orange,
    body,
  );

  addMesh(
    'observation-ring',
    new THREE.CylinderGeometry(0.165, 0.165, 0.11, 24),
    materials.steel,
    [0.32, 0.12, 0.84],
    body,
    [Math.PI / 2, 0, 0],
  );
  addMesh(
    'observation-window',
    new THREE.CylinderGeometry(0.118, 0.118, 0.018, 24),
    materials.glass,
    [0.32, 0.12, 0.902],
    body,
    [Math.PI / 2, 0, 0],
  );

  addMesh(
    'rear-radiator',
    new RoundedBoxGeometry(1.04, 0.86, 0.05, 1, 0.025),
    materials.panel,
    [0, 0, -0.725],
    body,
  );
  addMesh(
    'side-tracker',
    new THREE.CylinderGeometry(0.1, 0.12, 0.12, 16),
    materials.teal,
    [-0.84, 0.24, 0.18],
    body,
    [0, 0, Math.PI / 2],
  );
}

function createSolarWing(root, side) {
  const wing = new THREE.Group();
  wing.name = side < 0 ? 'solar-left' : 'solar-right';
  wing.position.set(side * 0.91, 0.02, 0);
  wing.rotation.set(0, side * -0.08, side * 0.025);
  root.add(wing);

  const center = side * 0.83;
  addMesh(
    `${wing.name}-substrate`,
    new THREE.BoxGeometry(1.58, 1.02, 0.055),
    materials.solar,
    [center, 0, 0],
    wing,
  );
  addMergedBoxes(
    `${wing.name}-frame`,
    [
      { size: [1.68, 0.055, 0.09], position: [center, 0.56, 0] },
      { size: [1.68, 0.055, 0.09], position: [center, -0.56, 0] },
      { size: [0.055, 1.12, 0.09], position: [center - 0.812, 0, 0] },
      { size: [0.055, 1.12, 0.09], position: [center + 0.812, 0, 0] },
    ],
    materials.steel,
    wing,
  );

  const cells = [];
  for (let row = 0; row < 2; row += 1) {
    for (let column = 0; column < 7; column += 1) {
      cells.push({
        size: [0.2, 0.43, 0.018],
        position: [center + (column - 3) * 0.225, (row - 0.5) * 0.465, 0.042],
      });
    }
  }
  addMergedBoxes(`${wing.name}-cells`, cells, materials.cell, wing);

  addMesh(
    `${wing.name}-hinge`,
    new THREE.CylinderGeometry(0.09, 0.09, 0.2, 16),
    materials.orange,
    [0, 0, 0],
    wing,
    [0, 0, Math.PI / 2],
  );
  addMesh(
    `${wing.name}-support`,
    new THREE.CylinderGeometry(0.045, 0.045, 0.28, 12),
    materials.steel,
    [-side * 0.1, 0, 0],
    wing,
    [0, 0, Math.PI / 2],
  );
}

function createAntenna(root) {
  const antenna = new THREE.Group();
  antenna.name = 'antenna';
  antenna.position.set(0, 0.73, 0);
  root.add(antenna);

  addMesh(
    'antenna-base',
    new THREE.CylinderGeometry(0.16, 0.19, 0.12, 20),
    materials.ink,
    [0, 0.02, 0],
    antenna,
  );
  addMesh(
    'antenna-mast',
    new THREE.CylinderGeometry(0.045, 0.055, 0.5, 12),
    materials.steel,
    [0, 0.3, 0],
    antenna,
  );

  const dishAssembly = new THREE.Group();
  dishAssembly.name = 'antenna-dish-assembly';
  dishAssembly.position.set(0, 0.58, 0);
  dishAssembly.rotation.x = 0.65;
  antenna.add(dishAssembly);

  const profile = Array.from({ length: 13 }, (_, index) => {
    const radius = (index / 12) * 0.38;
    return new THREE.Vector2(radius, 0.16 * radius * radius);
  });
  addMesh('antenna-reflector', new THREE.LatheGeometry(profile, 32), materials.dish, [0, 0, 0], dishAssembly);
  addMesh(
    'antenna-feed',
    new THREE.CylinderGeometry(0.018, 0.018, 0.32, 8),
    materials.steel,
    [0, 0.16, 0],
    dishAssembly,
  );
  addMesh(
    'antenna-receiver',
    new THREE.SphereGeometry(0.055, 12, 8),
    materials.orange,
    [0, 0.34, 0],
    dishAssembly,
  );
}

function createThrusters(root) {
  const thrusters = new THREE.Group();
  thrusters.name = 'thrusters';
  thrusters.position.set(0, -0.74, 0);
  root.add(thrusters);

  addMesh(
    'thruster-mount',
    new RoundedBoxGeometry(1.08, 0.08, 0.74, 1, 0.025),
    materials.ink,
    [0, -0.02, 0],
    thrusters,
  );

  for (const x of [-0.43, 0.43]) {
    for (const z of [-0.27, 0.27]) {
      const suffix = `${x < 0 ? 'l' : 'r'}-${z < 0 ? 'b' : 'f'}`;
      addMesh(
        `thruster-${suffix}-bell`,
        new THREE.CylinderGeometry(0.1, 0.19, 0.32, 12, 1, true),
        materials.nozzle,
        [x, -0.2, z],
        thrusters,
      );
      addMesh(
        `thruster-${suffix}-liner`,
        new THREE.CylinderGeometry(0.065, 0.13, 0.24, 12, 1, true),
        materials.orange,
        [x, -0.18, z],
        thrusters,
      );
    }
  }
}

const root = new THREE.Group();
root.name = 'orbital-probe';
root.userData = {
  title: '轨道标本 OP–01',
  conceptDesign: true,
  units: 'display-units',
  notice: '原创程序化概念模型，不对应真实航天任务或性能。',
};
createBody(root);
createSolarWing(root, -1);
createSolarWing(root, 1);
createAntenna(root);
createThrusters(root);
root.traverse((object) => {
  if (object.isMesh) object.geometry.normalizeNormals();
});
root.updateMatrixWorld(true);

const exporter = new GLTFExporter();
const buffer = await new Promise((resolve, reject) => {
  exporter.parse(
    root,
    resolve,
    reject,
    { binary: true, trs: true, onlyVisible: true, maxTextureSize: 512 },
  );
});

if (!(buffer instanceof ArrayBuffer)) {
  throw new Error('GLTFExporter did not return a binary GLB buffer.');
}

const view = new DataView(buffer);
const jsonLength = view.getUint32(12, true);
const json = JSON.parse(new TextDecoder().decode(new Uint8Array(buffer, 20, jsonLength)));
const nodeNames = new Set(json.nodes.map((node) => node.name));
const missingParts = requiredParts.filter((name) => !nodeNames.has(name));
if (missingParts.length > 0) {
  throw new Error(`Missing required model groups: ${missingParts.join(', ')}`);
}
if (buffer.byteLength >= 1024 * 1024) {
  throw new Error(`Model exceeds the 1 MB target: ${buffer.byteLength} bytes.`);
}

mkdirSync(path.dirname(outputPath), { recursive: true });
writeFileSync(outputPath, Buffer.from(buffer));
console.log(
  `Generated orbital-probe.glb: ${(buffer.byteLength / 1024).toFixed(1)} KB, ${json.meshes.length} meshes.`,
);
