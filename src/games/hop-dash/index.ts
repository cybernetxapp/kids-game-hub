import { defineReactGame } from '@game-sdk';
import { HopDash } from './HopDash';
import './game.css';

/** Entry point, loaded lazily by the hub when Hop Dash is opened. */
export default defineReactGame(HopDash);
