import Phaser, { AUTO, Game } from 'phaser';
import { Game as MainGame } from './scenes/Game';

const config = {
    type: AUTO,
    width: 720,
    height: 960,
    parent: 'game-container',
    backgroundColor: '#0a0e1a',
    scale: {
        mode: Phaser.Scale.FIT,
        autoCenter: Phaser.Scale.CENTER_BOTH,
        min: { width: 360, height: 600 },
        max: { width: 1080, height: 1600 }
    },
    physics: { default: 'arcade' },
    scene: [MainGame]
};

const StartGame = (parent) => new Game({ ...config, parent });

export default StartGame;
