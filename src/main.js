// Main entry point: creates the Phaser game instance with config and registers all scenes.
// The game uses Canvas renderer with pixel-art scaling, arcade physics, and 1440x720 resolution.

// Scene classes (loaded via <script> tags in index.html before this file)
const config = {
    type: Phaser.CANVAS,
    width: 1440,
    height: 720,
    parent: 'phaser-game',
    pixelArt: true,
    physics: {
        default: 'arcade',
        arcade: {
            debug: true
        }
    },
    scene: [Load, Menu, Level1, Level2, Win]
};

const game = new Phaser.Game(config);
