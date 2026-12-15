import { DEFAULT_ARENA_BOUNDS } from '../horse/HorseConfig';
import { buildIndoorArena, BuiltArena } from '../environment/ArenaBuilder';
import { ObstacleManager } from '../environment/ObstacleManager';

export type ArenaBuilderResult = BuiltArena;

export function buildArenaWithObstacles(
  maxAnisotropy: number,
  _obstacleManager: ObstacleManager
): BuiltArena {
  return buildIndoorArena(DEFAULT_ARENA_BOUNDS, maxAnisotropy);
}
