import * as THREE from 'three';
import type { VehicleDriver } from '../vehicles/driver';
import { CHASSIS } from '../vehicles/params';
import { TRACK } from '../physics/track';
import type { CityLayout } from '../world/city-layout';
import { buildCityGroup } from './city-view';

/**
 * Radpositionen relativ zum Chassis-Mittelpunkt. Nur zur Anzeige.
 * Die Räder liegen außen am Chassis, unten bündig mit dem Boden (Radius 0.35 m).
 */
const WHEEL_Y = -CHASSIS.hy + 0.35;
const WHEEL_POSITIONS = [
  [-0.92, WHEEL_Y, 1.5],
  [0.92, WHEEL_Y, 1.5],
  [-0.92, WHEEL_Y, -1.5],
  [0.92, WHEEL_Y, -1.5],
] as const;

export interface View {
  renderer: THREE.WebGLRenderer;
  render(): void;
  sync(vehicle: VehicleDriver): void;
  resize(): void;
}

/**
 * Baut die Szene für den Spike: Boden, Mauer, Fahrbahnmarkierungen und ein einfaches Auto.
 * Mit `city` ersetzt die Stadt Mauer und Markierungen. Der Code liest nur den Physikzustand
 * und schreibt ihn in die Meshes.
 */
export function createView(
  container: HTMLElement,
  variant: string,
  city?: CityLayout,
): View {
  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x8fb8d8);
  scene.fog = new THREE.Fog(0x8fb8d8, 120, 320);

  const camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 1000);

  const hemi = new THREE.HemisphereLight(0xffffff, 0x445566, 1.1);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xfff1d6, 2.2);
  sun.position.set(40, 80, 20);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.left = -80;
  sun.shadow.camera.right = 80;
  sun.shadow.camera.top = 80;
  sun.shadow.camera.bottom = -80;
  scene.add(sun);

  const ground = new THREE.Mesh(
    new THREE.BoxGeometry(TRACK.groundHalfSize * 2, 1, TRACK.groundHalfSize * 2),
    new THREE.MeshStandardMaterial({ color: 0x4a505c, roughness: 0.95 }),
  );
  ground.position.y = -0.5;
  ground.receiveShadow = true;
  scene.add(ground);

  if (city) {
    scene.add(buildCityGroup(city));
  } else {
    const wall = new THREE.Mesh(
      new THREE.BoxGeometry(TRACK.wallHalfX * 2, TRACK.wallHalfY * 2, TRACK.wallHalfZ * 2),
      new THREE.MeshStandardMaterial({ color: 0xc0504d }),
    );
    wall.position.set(0, TRACK.wallHalfY, TRACK.wallCenterZ);
    wall.castShadow = true;
    wall.receiveShadow = true;
    scene.add(wall);

    // Fahrbahnmarkierungen alle 10 m als Geschwindigkeitsreferenz.
    const markGeo = new THREE.BoxGeometry(0.25, 0.02, 3);
    const markMat = new THREE.MeshStandardMaterial({ color: 0xf2f2f2 });
    for (let z = -190; z <= 190; z += 10) {
      const m = new THREE.Mesh(markGeo, markMat);
      m.position.set(0, 0.01, z);
      m.receiveShadow = true;
      scene.add(m);
    }
  }

  // Auto: Chassis und vier Räder, nur Anzeige.
  const car = new THREE.Group();
  const bodyMesh = new THREE.Mesh(
    new THREE.BoxGeometry(CHASSIS.hx * 2, CHASSIS.hy * 2, CHASSIS.hz * 2),
    new THREE.MeshStandardMaterial({ color: variant === 'arcade' ? 0x3f8fd2 : 0xf2b134 }),
  );
  bodyMesh.castShadow = true;
  car.add(bodyMesh);
  const wheelGeo = new THREE.CylinderGeometry(0.35, 0.35, 0.3, 16);
  wheelGeo.rotateZ(Math.PI / 2);
  const wheelMat = new THREE.MeshStandardMaterial({ color: 0x1a1a1a });
  for (const [x, y, z] of WHEEL_POSITIONS) {
    const w = new THREE.Mesh(wheelGeo, wheelMat);
    w.position.set(x, y, z);
    w.castShadow = true;
    car.add(w);
  }
  scene.add(car);

  const followOffset = new THREE.Vector3(0, 3.5, -9);
  // Beim ersten Bild die Kamera direkt setzen, damit sie nicht von (0,0,0) einschwenkt.
  let firstSync = true;
  const target = new THREE.Vector3();
  const desired = new THREE.Vector3();

  return {
    renderer,
    render() {
      renderer.render(scene, camera);
    },
    sync(vehicle) {
      const t = vehicle.body.translation();
      const r = vehicle.body.rotation();
      car.position.set(t.x, t.y, t.z);
      car.quaternion.set(r.x, r.y, r.z, r.w);

      // Kamera hinter dem Auto, rechnet die Offsets mit der Fahrzeugrotation.
      desired.copy(followOffset).applyQuaternion(car.quaternion).add(car.position);
      if (firstSync) {
        camera.position.copy(desired);
        firstSync = false;
      } else {
        camera.position.lerp(desired, 0.15);
      }
      target.copy(car.position).add(new THREE.Vector3(0, 1, 0));
      camera.lookAt(target);
    },
    resize() {
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(window.innerWidth, window.innerHeight);
    },
  };
}
