import { defineReactGame } from '@game-sdk';
import { ToyboxTrouble } from './ToyboxTrouble';
import './game.css';

/** Entry point, loaded lazily by the hub when Toybox Trouble is opened. */
export default defineReactGame(ToyboxTrouble);
