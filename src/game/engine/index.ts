import {
  createFloorIsLavaGame,
  createGeometryDashGame,
  createJetpackGame,
  createKnifeHitGame,
  createWallKickersGame,
} from './games1to5';
import {
  createAirHockeyGame,
  createArkanoidGame,
  createFruitNinjaGame,
  createHelixJumpGame,
  createLaserLabyrinthGame,
} from './games6to10';
import {
  createColorTrapGame,
  createCrossyRoadGame,
  createFlappyRocketGame,
  createMeteorShowerGame,
  createStackTowerGame,
} from './games11to15';
import {
  createFinalBossGame,
  createGravityGuyGame,
  createPopTheLockGame,
  createSpaceGalagaGame,
  createSubwayRunnerGame,
} from './games16to20';
import { MiniGameContext, MiniGameInstance } from './types';

export function createMiniGame(
  levelId: number,
  ctx: MiniGameContext
): MiniGameInstance {
  switch (levelId) {
    case 1:
      return createKnifeHitGame(ctx);
    case 2:
      return createWallKickersGame(ctx);
    case 3:
      return createFloorIsLavaGame(ctx);
    case 4:
      return createJetpackGame(ctx);
    case 5:
      return createGeometryDashGame(ctx);
    case 6:
      return createFruitNinjaGame(ctx);
    case 7:
      return createArkanoidGame(ctx);
    case 8:
      return createLaserLabyrinthGame(ctx);
    case 9:
      return createHelixJumpGame(ctx);
    case 10:
      return createAirHockeyGame(ctx);
    case 11:
      return createMeteorShowerGame(ctx);
    case 12:
      return createCrossyRoadGame(ctx);
    case 13:
      return createColorTrapGame(ctx);
    case 14:
      return createStackTowerGame(ctx);
    case 15:
      return createFlappyRocketGame(ctx);
    case 16:
      return createGravityGuyGame(ctx);
    case 17:
      return createSpaceGalagaGame(ctx);
    case 18:
      return createPopTheLockGame(ctx);
    case 19:
      return createSubwayRunnerGame(ctx);
    case 20:
    default:
      return createFinalBossGame(ctx);
  }
}
