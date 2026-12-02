import { defineReactGame } from '@game-sdk';
import { LetterSafari } from './LetterSafari';
import './game.css';

/** Entry point, loaded lazily by the hub when Letter Safari is opened. */
export default defineReactGame(LetterSafari);
