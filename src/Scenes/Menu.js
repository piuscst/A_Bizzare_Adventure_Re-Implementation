// Menu scene: title screen with game name, instructions, and a blinking
// "Press SPACE to start" prompt. SPACE transitions to Level 1.
class Menu extends Phaser.Scene {
    constructor() {
        super('Menu');
    }

    create() {
        const centerX = this.cameras.main.centerX;
        const centerY = this.cameras.main.centerY;

        // Game title
        this.add.text(centerX, centerY - 80, 'A Bizarre Adventure', {
            fontFamily: 'monospace',
            fontSize: '48px',
            color: '#ffffff'
        }).setOrigin(0.5);

        // Control instructions
        this.add.text(centerX, centerY - 20, 'Arrow Keys: Move / Jump    R: Restart    D: Debug', {
            fontFamily: 'monospace',
            fontSize: '16px',
            color: '#aaaaaa'
        }).setOrigin(0.5);

        // Blinking "Press SPACE to start" prompt — fades out and back, repeating
        const startText = this.add.text(centerX, centerY + 40, 'Press SPACE to start', {
            fontFamily: 'monospace',
            fontSize: '24px',
            color: '#ffffff'
        }).setOrigin(0.5);

        this.tweens.add({
            targets: startText,
            alpha: 0,
            duration: 600,
            yoyo: true,
            repeat: -1
        });

        // Listen for SPACE to begin the game
        this.input.keyboard.once('keydown-SPACE', () => {
            this.scene.start('Level1');
        });
    }
}
