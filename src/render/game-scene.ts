import * as THREE from 'three';
import type { Game } from '../game/game';
import { carCameraPose, footCameraPose, type CameraPose } from '../game/camera';
import { FOOT_HEIGHT } from '../player/on-foot';
import { TRACK } from '../physics/track';
import type { CityLayout } from '../world/city-layout';
import { buildCityGroup } from './city-view';
import { buildVehicleModel } from './vehicle-model';
import { buildPlayerModel, posePlayer, type PlayerModel } from './player-model';

export interface GameView {
  renderer: THREE.WebGLRenderer;
  /** Gleicht die Meshes mit dem Spielzustand ab und setzt die Kamera. `dt` in Sekunden. */
  sync(game: Game, dt: number): void;
  render(): void;
  resize(): void;
}

/**
 * Darstellung des Spiels. Liest nur den Zustand, entscheidet nichts (CLAUDE.md, Regel 2 und 3).
 * Die Meshes der Fahrzeuge stehen in derselben Reihenfolge wie `game.vehicles`.
 */
export function createGameView(container: HTMLElement, game: Game, layout: CityLayout): GameView {
  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x8fb8d8);
  scene.fog = new THREE.Fog(0x8fb8d8, 150, 400);

  const camera = new THREE.PerspectiveCamera(65, window.innerWidth / window.innerHeight, 0.1, 1000);

  scene.add(new THREE.HemisphereLight(0xffffff, 0x445566, 1.1));
  const sun = new THREE.DirectionalLight(0xfff1d6, 2.2);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  // Der Schatten folgt der Spielfigur, damit die Auflösung dort hoch bleibt, wo man ist.
  sun.shadow.camera.left = -60;
  sun.shadow.camera.right = 60;
  sun.shadow.camera.top = 60;
  sun.shadow.camera.bottom = -60;
  sun.shadow.camera.far = 250;
  scene.add(sun, sun.target);

  // Dunkler Untergrund unter der ganzen Stadt, damit der Rand nicht ins Leere läuft.
  const ground = new THREE.Mesh(
    new THREE.BoxGeometry(TRACK.groundHalfSize * 2, 1, TRACK.groundHalfSize * 2),
    new THREE.MeshStandardMaterial({ color: 0x4a505c, roughness: 0.95 }),
  );
  ground.position.y = -0.5;
  ground.receiveShadow = true;
  scene.add(ground);

  scene.add(buildCityGroup(layout));

  const vehicleMeshes = game.vehicles.map((v) => {
    const mesh = buildVehicleModel(v.spec);
    scene.add(mesh);
    return mesh;
  });

  const policeMeshes = game.policeCars.map((v) => {
    const mesh = buildVehicleModel(v.spec);
    scene.add(mesh);
    return mesh;
  });

  const player: PlayerModel = buildPlayerModel();
  scene.add(player.group);

  // Markierung des Auftrags: eine helle Säule mit Ring am Boden. Sie ist nur sichtbar, wenn
  // der Auftrag einen Ort oder ein Auto zeigt.
  const markerMaterial = new THREE.MeshBasicMaterial({
    color: 0xffd43b,
    transparent: true,
    opacity: 0.35,
    depthWrite: false,
  });
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.2, 40, 16, 1, true), markerMaterial);
  beam.position.y = 20;
  const ring = new THREE.Mesh(
    new THREE.RingGeometry(3.5, 4.2, 32),
    new THREE.MeshBasicMaterial({ color: 0xffd43b, side: THREE.DoubleSide }),
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.15;
  const marker = new THREE.Group();
  marker.add(beam, ring);
  marker.visible = false;
  scene.add(marker);

  let lastMode = game.mode;
  let snapped = false;
  let lastPos = game.player.position();
  let phase = 0;
  let time = 0;
  const smoothed = { position: new THREE.Vector3(), target: new THREE.Vector3() };

  return {
    renderer,
    sync(g, dt) {
      time += dt;
      const place = (list: typeof g.vehicles, meshes: THREE.Group[]) =>
        list.forEach((v, i) => {
          const t = v.driver.body.translation();
          const r = v.driver.body.rotation();
          meshes[i].position.set(t.x, t.y, t.z);
          meshes[i].quaternion.set(r.x, r.y, r.z, r.w);
        });
      place(g.vehicles, vehicleMeshes);
      place(g.policeCars, policeMeshes);

      const p = g.player.position();
      const speed = Math.hypot(p.x - lastPos.x, p.z - lastPos.z) / Math.max(dt, 1e-3);
      lastPos = p;
      phase += speed * dt * 2.2;
      player.group.visible = g.mode === 'foot';
      player.group.position.set(p.x, p.y - FOOT_HEIGHT, p.z);
      player.group.rotation.set(0, g.player.yaw, 0);
      posePlayer(player, { speed, airborne: !g.player.grounded, phase, time });

      const target = g.missionMarker();
      marker.visible = target !== undefined;
      if (target) marker.position.set(target.x, 0, target.z);

      sun.position.set(p.x + 40, p.y + 80, p.z + 20);
      sun.target.position.set(p.x, p.y, p.z);
      sun.target.updateMatrixWorld();

      const pose: CameraPose =
        g.mode === 'foot'
          ? footCameraPose(g.world, g.player)
          : carCameraPose(g.world, g.current!.driver.body);
      // Zu Fuß folgt die Kamera direkt, im Auto geglättet. Beim Wechsel springt sie sofort.
      const follow = g.mode === 'car' ? 1 - Math.pow(0.001, dt) : 1;
      if (!snapped || lastMode !== g.mode) {
        smoothed.position.set(pose.position.x, pose.position.y, pose.position.z);
        snapped = true;
        lastMode = g.mode;
      } else {
        smoothed.position.lerp(new THREE.Vector3(pose.position.x, pose.position.y, pose.position.z), follow);
      }
      smoothed.target.set(pose.target.x, pose.target.y, pose.target.z);
      camera.position.copy(smoothed.position);
      camera.lookAt(smoothed.target);
    },
    render() {
      renderer.render(scene, camera);
    },
    resize() {
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(window.innerWidth, window.innerHeight);
    },
  };
}
