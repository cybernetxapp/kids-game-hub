import { defineReactGame } from '@game-sdk';
import { CritterChaos } from './CritterChaos';
import './game.css';

/** Entry point, loaded lazily by the hub when Critter Chaos is opened. */
export default defineReactGame(CritterChaos);
