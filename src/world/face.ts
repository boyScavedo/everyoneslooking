import * as THREE from 'three';

/*
 * Faces are flat shapes pinned to the head bone, so no second model is needed.
 * Positions are in the model's own units: the face is at z = 0.16, eyes near y = 0.48.
 */

/** Sinks the model's painted-on features between two heights into the head. */
export function hideFeatures(geometry: THREE.BufferGeometry, fromY: number, toY: number) {
  const copy = geometry.clone();
  const position = copy.getAttribute('position').clone();
  for (let i = 0; i < position.count; i++) {
    const y = position.getY(i);
    if (position.getZ(i) >= 0.159 && y > fromY && y < toY && Math.abs(position.getX(i)) < 0.14) {
      position.setZ(i, 0.1);
    }
  }
  copy.setAttribute('position', position);
  return copy;
}

function oval(colour: string, x: number, y: number, z: number, w: number, h: number, tilt = 0) {
  const mesh = new THREE.Mesh(
    new THREE.CircleGeometry(0.5, 20),
    new THREE.MeshBasicMaterial({ color: colour, transparent: true, depthWrite: false }),
  );
  mesh.position.set(x, y, z);
  mesh.scale.set(w, h, 1);
  mesh.rotation.z = tilt;
  // Later layers sit nearer the viewer and are drawn last.
  mesh.renderOrder = 1 + Math.round(z * 1000);
  return mesh;
}

/** Tiny pupils, lifted inner brows, open mouth and a sweat drop. */
export function scaredFace() {
  const face = new THREE.Group();
  for (const side of [-1, 1]) {
    face.add(oval('#14161C', side * 0.062, 0.48, 0.172, 0.024, 0.03));
    face.add(oval('#14161C', side * 0.072, 0.54, 0.174, 0.085, 0.018, -side * 0.42));
  }
  face.add(oval('#14161C', 0, 0.406, 0.171, 0.072, 0.066));
  face.add(oval('#7C2F3C', 0, 0.389, 0.173, 0.046, 0.024));
  face.add(oval('#CFEBFF', 0.142, 0.515, 0.176, 0.026, 0.05));
  // Smile, the same line upside down for a sad mouth, and warm cheeks. The game picks which ones show.
  face.add(smile(0.172), smile(0.172));
  face.children[8].scale.y = -1;
  face.children[8].position.y = 0.8;
  for (const side of [-1, 1]) face.add(oval('#F2788F', side * 0.112, 0.425, 0.17, 0.04, 0.024));
  // The round whites of the drawings in src/ui/Art.tsx.
  for (const side of [-1, 1]) face.add(oval('#EFEAEE', side * 0.062, 0.482, 0.169, 0.076, 0.088));
  return face;
}

function cut(colour: string, z: number, points: [number, number][]) {
  const shape = new THREE.Shape(points.map(([x, y]) => new THREE.Vector2(x, y)));
  const mesh = new THREE.Mesh(
    new THREE.ShapeGeometry(shape),
    new THREE.MeshBasicMaterial({ color: colour, transparent: true, depthWrite: false }),
  );
  mesh.position.z = z;
  mesh.renderOrder = 1 + Math.round(z * 1000);
  return mesh;
}

function smile(z: number) {
  const arc = Array.from({ length: 9 }, (_, i) => (i / 8) * Math.PI);
  return cut('#14161C', z, [
    ...arc.map((a): [number, number] => [-Math.cos(a) * 0.056, 0.418 - Math.sin(a) * 0.046]),
    ...arc.map((a): [number, number] => [Math.cos(a) * 0.04, 0.418 - Math.sin(a) * 0.022]),
  ]);
}

/** Slanted hollow sockets, pinprick pupils and a long jagged mouth. */
export function ghostFace() {
  const face = new THREE.Group();
  for (const s of [-1, 1]) {
    face.add(
      cut('#05070B', 0.17, [
        [s * 0.014, 0.466], [s * 0.138, 0.542], [s * 0.134, 0.478], [s * 0.1, 0.44], [s * 0.048, 0.438],
      ]),
    );
    face.add(oval('#F2FAFF', s * 0.066, 0.47, 0.173, 0.015, 0.015));
  }
  face.add(
    cut('#05070B', 0.171, [
      [-0.1, 0.418], [-0.058, 0.392], [-0.03, 0.418], [0, 0.39], [0.03, 0.418], [0.058, 0.392], [0.1, 0.418],
      [0.068, 0.33], [0.035, 0.358], [0.008, 0.29], [-0.026, 0.352], [-0.06, 0.32],
    ]),
  );
  // The face of the drawings, hidden at first: for each side a round white, a pupil, a brow and a cheek, then a smile and a straight mouth.
  for (const s of [-1, 1]) {
    face.add(oval('#EFEAEE', s * 0.064, 0.484, 0.17, 0.088, 0.1));
    face.add(oval('#14161C', s * 0.064, 0.481, 0.174, 0.042, 0.05));
    face.add(oval('#14161C', s * 0.066, 0.553, 0.173, 0.072, 0.015, -s * 0.12));
    face.add(oval('#F2788F', s * 0.112, 0.424, 0.171, 0.04, 0.024));
  }
  face.add(smile(0.175), oval('#14161C', 0, 0.404, 0.175, 0.05, 0.014));
  face.children.slice(5).forEach((c) => { c.visible = false; });
  return face;
}
