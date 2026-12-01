import { defineReactGame } from '@game-sdk';
import { TinyTails } from './TinyTails';
import './game.css';

/** Entry point, loaded lazily by the hub when Tiny Tails is opened. */
export default defineReactGame(TinyTails);
