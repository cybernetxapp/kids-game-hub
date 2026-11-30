import { defineReactGame } from '@game-sdk';
import { LostDragonIsland } from './LostDragonIsland';
import './game.css';

/** Entry point, loaded lazily by the hub when Lost Dragon Island is opened. */
export default defineReactGame(LostDragonIsland);
