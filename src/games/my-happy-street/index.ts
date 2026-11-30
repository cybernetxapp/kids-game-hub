import { defineReactGame } from '@game-sdk';
import { MyHappyStreet } from './MyHappyStreet';
import './game.css';
import './ui.css';

/** Entry point, loaded lazily by the hub when My Happy Street is opened. */
export default defineReactGame(MyHappyStreet);
