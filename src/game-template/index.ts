import { defineReactGame } from '@game-sdk';
import { Game } from './Game';
import './game.css';

/** Entry point, loaded lazily by the launcher when the game is opened. */
export default defineReactGame(Game);
