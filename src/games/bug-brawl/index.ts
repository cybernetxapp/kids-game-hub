import { defineReactGame } from '@game-sdk';
import { BugBrawl } from './BugBrawl';
import './game.css';

/** Entry point, loaded lazily by the hub when Bug Brawl is opened. */
export default defineReactGame(BugBrawl);
