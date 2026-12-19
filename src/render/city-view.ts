import * as THREE from 'three';
import { CITY_SIZE, type CellKind } from '../world/city-grid';
import type { CellRect, CityLayout } from '../world/city-layout';

/**
 * Meter pro Feld. Eine Straße ist ein Feld breit, also 10 m. Ein Block ist 5 Felder, also 50 m.
 * Die Stadt ist 250 m × 250 m groß und liegt mit ihrer Mitte im Ursprung.
 */
export const METERS_PER_CELL = 10;
/** Kantenlänge der ganzen Stadt in Metern. */
export const CITY_METERS = CITY_SIZE * METERS_PER_CELL;

/**
 * Platzhalter: Höhe der Gebäude in Metern und Farbe der Flächen. Das sind Darstellungswerte,
 * keine Spielwerte. Echte Modelle kommen mit den Assets.
 */
const BUILDING_HEIGHT: Partial<Record<CellKind, number>> = {
  building: 14,
  garage: 4,
  apartment: 18,
  workshop: 6,
  'gas-station': 5,
  'police-station': 10,
};

/** Oberkante und Farbe der Bodenflächen. Gehweg liegt etwas höher als die Straße. */
const GROUND: Partial<Record<CellKind, { top: number; color: number }>> = {
  street: { top: 0.05, color: 0x3a3f47 },
  alley: { top: 0.05, color: 0x2f3338 },
  sidewalk: { top: 0.15, color: 0xb8b4aa },
  park: { top: 0.08, color: 0x5f8f4e },
};

const BUILDING_COLOR: Partial<Record<CellKind, number>> = {
  building: 0x8c8f99,
  garage: 0x6b6f78,
  apartment: 0xa7876a,
  workshop: 0x9a7d5b,
  'gas-station': 0xd6c96a,
  'police-station': 0x2f5fa8,
};

function isBuildingKind(kind: CellKind): boolean {
  return BUILDING_HEIGHT[kind] !== undefined;
}

/**
 * Baut die Stadt als Meshes: Boden und Gebäude, je als ein InstancedMesh.
 * Die Stadt liegt mit ihrer Mitte im Ursprung. Nur Darstellung, keine Physik (CLAUDE.md, Regel 3).
 */
export function buildCityGroup(layout: CityLayout): THREE.Group {
  const group = new THREE.Group();
  const ground = layout.rects.filter((r) => GROUND[r.kind] !== undefined);
  const buildings = layout.rects.filter((r) => isBuildingKind(r.kind));

  group.add(makeGroundMesh(ground));
  group.add(makeBuildingMesh(buildings));
  return group;
}

/** Wandelt Feldkoordinaten in Weltkoordinaten (Mitte der Fläche, Meter). */
function toWorld(rect: CellRect): { x: number; z: number } {
  return {
    x: (rect.x + rect.w / 2) * METERS_PER_CELL - CITY_METERS / 2,
    z: (rect.y + rect.h / 2) * METERS_PER_CELL - CITY_METERS / 2,
  };
}

function makeGroundMesh(rects: CellRect[]): THREE.InstancedMesh {
  const geometry = new THREE.BoxGeometry(1, 1, 1);
  const material = new THREE.MeshStandardMaterial({ roughness: 0.9 });
  const mesh = new THREE.InstancedMesh(geometry, material, rects.length);
  mesh.receiveShadow = true;

  const matrix = new THREE.Matrix4();
  const color = new THREE.Color();
  rects.forEach((rect, i) => {
    const spec = GROUND[rect.kind]!;
    const { x, z } = toWorld(rect);
    // Die Box ist 1 Meter dick und liegt mit ihrer Oberkante auf spec.top.
    const thickness = 1;
    matrix.compose(
      new THREE.Vector3(x, spec.top - thickness / 2, z),
      new THREE.Quaternion(),
      new THREE.Vector3(rect.w * METERS_PER_CELL, thickness, rect.h * METERS_PER_CELL),
    );
    mesh.setMatrixAt(i, matrix);
    mesh.setColorAt(i, color.setHex(spec.color));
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
    const height = BUILDING_HEIGHT[rect.kind]!;
    const { x, z } = toWorld(rect);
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
