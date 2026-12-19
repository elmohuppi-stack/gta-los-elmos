import { RAPIER } from './rapier';
import type { CityLayout } from '../world/city-layout';
import {
  CURB_HEIGHT,
  METERS_PER_CELL,
  buildingHeight,
  rectCenterMeters,
} from '../world/city-dimensions';

/**
 * Kollision der Stadt: Gebäude als Boxen über ihre volle Höhe, Gehwege als flache Bordsteine.
 * Die Maße sind dieselben wie in der Darstellung (`city-dimensions.ts`).
 * Ein Körper für alle Teile, damit es nur einen festen Körper gibt.
 */
export function addCityColliders(world: RAPIER.World, layout: CityLayout): number {
  const body = world.createRigidBody(RAPIER.RigidBodyDesc.fixed());
  let count = 0;

  for (const rect of layout.rects) {
    const height = buildingHeight(rect.kind);
    // Gehwege sind Bordsteine. Straßen, Parks und Gassen sind begehbarer Boden ohne Kollision.
    const isCurb = rect.kind === 'sidewalk';
    if (height === undefined && !isCurb) continue;

    const { x, z } = rectCenterMeters(rect);
    const halfX = (rect.w * METERS_PER_CELL) / 2;
    const halfZ = (rect.h * METERS_PER_CELL) / 2;
    // Gebäude reichen vom Boden bis zur Höhe. Bordsteine sind nur so hoch wie die Kante.
    const h = height ?? CURB_HEIGHT;
    world.createCollider(
      RAPIER.ColliderDesc.cuboid(halfX, h / 2, halfZ).setTranslation(x, h / 2, z),
      body,
    );
    count++;
  }
  return count;
}
