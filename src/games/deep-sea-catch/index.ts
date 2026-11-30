import { defineReactGame } from '@game-sdk';
import { DeepSeaCatch } from './DeepSeaCatch';
import './game.css';

/** Entry point, loaded lazily by the hub when Deep Sea Catch is opened. */
export default defineReactGame(DeepSeaCatch);
