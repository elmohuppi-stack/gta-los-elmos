import * as THREE from 'three';
import type { VehicleSpec } from '../vehicles/catalog';

/** Radius der Räder für die Darstellung. Entspricht dem Radius in der Physik. */
const WHEEL_RADIUS = 0.35;
const WHEEL_WIDTH = 0.3;

/**
 * Darstellung eines Autos nach dem Katalogeintrag: Karosserie, Kabine und vier Räder.
 * Die Mitte der Gruppe liegt im Chassis-Mittelpunkt, wie in der Physik.
 */
export function buildVehicleModel(spec: VehicleSpec): THREE.Group {
  const { hx, hy, hz } = spec.chassis;
  const group = new THREE.Group();

  const paint = new THREE.MeshStandardMaterial({ color: new THREE.Color(spec.color), roughness: 0.45 });
  const glass = new THREE.MeshStandardMaterial({ color: 0x1d2630, roughness: 0.2, metalness: 0.1 });
  const tire = new THREE.MeshStandardMaterial({ color: 0x1a1a1a, roughness: 0.9 });

  const body = new THREE.Mesh(new THREE.BoxGeometry(hx * 2, hy * 2, hz * 2), paint);
  body.castShadow = true;
  body.receiveShadow = true;
  group.add(body);

  // Kabine: etwas schmaler, leicht nach hinten versetzt.
  const cabin = new THREE.Mesh(new THREE.BoxGeometry(hx * 1.7, hy * 0.9, hz * 0.95), glass);
  cabin.position.set(0, hy + (hy * 0.9) / 2, -hz * 0.1);
  cabin.castShadow = true;
  group.add(cabin);

  const wheelGeo = new THREE.CylinderGeometry(WHEEL_RADIUS, WHEEL_RADIUS, WHEEL_WIDTH, 16);
  wheelGeo.rotateZ(Math.PI / 2);
  const wheelY = -hy + 0.35;
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const wheel = new THREE.Mesh(wheelGeo, tire);
      wheel.position.set(sx * spec.wheelTrack, wheelY, sz * spec.wheelBase);
      wheel.castShadow = true;
      group.add(wheel);
    }
  }
  return group;
}
