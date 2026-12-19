import * as THREE from 'three';

/**
 * Platzhalter-Figur aus Quadern und Kugel, mit einfacher Bewegung aus Winkeln.
 * Die Füße liegen im Ursprung der Gruppe. Das richtige Animationsset fehlt noch (Asset-Freigabe).
 */
export interface PlayerModel {
  readonly group: THREE.Group;
  readonly legL: THREE.Group;
  readonly legR: THREE.Group;
  readonly armL: THREE.Group;
  readonly armR: THREE.Group;
  readonly torso: THREE.Group;
}

export function buildPlayerModel(): PlayerModel {
  const group = new THREE.Group();
  const skin = new THREE.MeshStandardMaterial({ color: 0xd9a57f, roughness: 0.7 });
  const shirt = new THREE.MeshStandardMaterial({ color: 0x3a6ea5, roughness: 0.8 });
  const pants = new THREE.MeshStandardMaterial({ color: 0x2b2d33, roughness: 0.9 });

  const limb = (w: number, h: number, mat: THREE.Material, pivot: THREE.Vector3) => {
    const pivotGroup = new THREE.Group();
    pivotGroup.position.copy(pivot);
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, w), mat);
    mesh.position.y = -h / 2;
    mesh.castShadow = true;
    pivotGroup.add(mesh);
    group.add(pivotGroup);
    return pivotGroup;
  };

  const legL = limb(0.2, 0.85, pants, new THREE.Vector3(-0.13, 0.85, 0));
  const legR = limb(0.2, 0.85, pants, new THREE.Vector3(0.13, 0.85, 0));
  const armL = limb(0.16, 0.7, shirt, new THREE.Vector3(-0.34, 1.5, 0));
  const armR = limb(0.16, 0.7, shirt, new THREE.Vector3(0.34, 1.5, 0));

  const torso = new THREE.Group();
  const chest = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.7, 0.28), shirt);
  chest.position.y = 1.2;
  chest.castShadow = true;
  torso.add(chest);
  group.add(torso);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.16, 16, 12), skin);
  head.position.y = 1.7;
  head.castShadow = true;
  group.add(head);

  return { group, legL, legR, armL, armR, torso };
}

/**
 * Setzt die Pose nach Zustand. `phase` läuft mit dem zurückgelegten Weg, damit die Schritte
 * zum Tempo passen. `speed` in m/s, `airborne` heißt: die Figur ist in der Luft.
 */
export function posePlayer(
  model: PlayerModel,
  state: { speed: number; airborne: boolean; phase: number; time: number },
): void {
  if (state.airborne) {
    model.legL.rotation.x = -0.6;
    model.legR.rotation.x = -0.3;
    model.armL.rotation.x = -2.4;
    model.armR.rotation.x = -2.4;
    model.torso.position.y = 0;
    return;
  }
  if (state.speed < 0.3) {
    // Stehen: leichtes Atmen, Arme hängen.
    const breath = Math.sin(state.time * 2) * 0.02;
    model.legL.rotation.x = 0;
    model.legR.rotation.x = 0;
    model.armL.rotation.x = breath;
    model.armR.rotation.x = -breath;
    model.torso.position.y = breath;
    return;
  }
  // Gehen und Rennen: Der Ausschlag wächst mit dem Tempo, bis er ausgeschöpft ist.
  const amp = Math.min(1, 0.3 + state.speed / 7) * 0.7;
  const swing = Math.sin(state.phase) * amp;
  model.legL.rotation.x = swing;
  model.legR.rotation.x = -swing;
  model.armL.rotation.x = -swing * 0.8;
  model.armR.rotation.x = swing * 0.8;
  model.torso.position.y = Math.abs(Math.sin(state.phase * 2)) * 0.03;
}
