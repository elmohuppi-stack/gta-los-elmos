import * as THREE from 'three';
import type { CellKind } from '../world/city-grid';
import type { CellRect, CityLayout } from '../world/city-layout';
import {
  METERS_PER_CELL,
  buildingHeight,
  groundTop,
  rectCenterMeters,
} from '../world/city-dimensions';

/**
 * Farben der Platzhalter. Das sind Darstellungswerte, keine Spielwerte.
 * Echte Modelle kommen mit den Assets.
 */
const GROUND_COLOR: Partial<Record<CellKind, number>> = {
  street: 0x3a3f47,
  alley: 0x2f3338,
  sidewalk: 0xb8b4aa,
  park: 0x5f8f4e,
};

const BUILDING_COLOR: Partial<Record<CellKind, number>> = {
  building: 0x8c8f99,
  garage: 0x6b6f78,
  apartment: 0xa7876a,
  workshop: 0x9a7d5b,
  'gas-station': 0xd6c96a,
  'police-station': 0x2f5fa8,
};

/**
 * Baut die Stadt als Meshes: Boden und Gebäude, je als ein InstancedMesh.
 * Nur Darstellung. Die Kollision baut `src/physics/city-colliders.ts` aus denselben Maßen.
 */
export function buildCityGroup(layout: CityLayout): THREE.Group {
  const group = new THREE.Group();
  const ground = layout.rects.filter((r) => groundTop(r.kind) !== undefined);
  const buildings = layout.rects.filter((r) => buildingHeight(r.kind) !== undefined);

  group.add(makeGroundMesh(ground));
  group.add(makeBuildingMesh(buildings));
  return group;
}

function makeGroundMesh(rects: CellRect[]): THREE.InstancedMesh {
  const geometry = new THREE.BoxGeometry(1, 1, 1);
  const material = new THREE.MeshStandardMaterial({ roughness: 0.9 });
  const mesh = new THREE.InstancedMesh(geometry, material, rects.length);
  mesh.receiveShadow = true;

  const matrix = new THREE.Matrix4();
  const color = new THREE.Color();
  rects.forEach((rect, i) => {
    const top = groundTop(rect.kind)!;
    const { x, z } = rectCenterMeters(rect);
    // Die Box ist 1 Meter dick und liegt mit ihrer Oberkante auf `top`.
    const thickness = 1;
    matrix.compose(
      new THREE.Vector3(x, top - thickness / 2, z),
      new THREE.Quaternion(),
      new THREE.Vector3(rect.w * METERS_PER_CELL, thickness, rect.h * METERS_PER_CELL),
    );
    mesh.setMatrixAt(i, matrix);
    mesh.setColorAt(i, color.setHex(GROUND_COLOR[rect.kind] ?? 0x888888));
  });
  mesh.instanceMatrix.needsUpdate = true;
  if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  return mesh;
}

function makeBuildingMesh(rects: CellRect[]): THREE.InstancedMesh {
  const geometry = new THREE.BoxGeometry(1, 1, 1);
  const material = new THREE.MeshStandardMaterial({ roughness: 0.8 });
  const mesh = new THREE.InstancedMesh(geometry, material, rects.length);
  mesh.castShadow = true;
  mesh.receiveShadow = true;

  const matrix = new THREE.Matrix4();
  const color = new THREE.Color();
  rects.forEach((rect, i) => {
    const height = buildingHeight(rect.kind)!;
    const { x, z } = rectCenterMeters(rect);
    matrix.compose(
      new THREE.Vector3(x, height / 2, z),
      new THREE.Quaternion(),
      new THREE.Vector3(rect.w * METERS_PER_CELL, height, rect.h * METERS_PER_CELL),
    );
    mesh.setMatrixAt(i, matrix);
    mesh.setColorAt(i, color.setHex(BUILDING_COLOR[rect.kind] ?? 0x888888));
  });
  mesh.instanceMatrix.needsUpdate = true;
  if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  return mesh;
}
