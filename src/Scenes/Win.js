// Win scene: victory screen displayed after completing Level 2.
// Shows "YOU WIN!" and a blinking "Press R to play again" prompt.
class Win extends Phaser.Scene {
    constructor() {
        super('Win');
    }

    create() {
        const centerX = this.cameras.main.centerX;
        const centerY = this.cameras.main.centerY;

        // Play the win sound effect
        this.sound.play('sfx_win', { volume: 0.6 });

        // Victory text
        this.add.text(centerX, centerY - 40, 'YOU WIN!', {
            fontFamily: 'monospace',
            fontSize: '64px',
            color: '#ffff00',
            stroke: '#000000',
            strokeThickness: 4
        }).setOrigin(0.5);

        // Blinking "Press R to play again" prompt — same tween as Menu
        const restartText = this.add.text(centerX, centerY + 40, 'Press R to play again', {
            fontFamily: 'monospace',
            fontSize: '24px',
            color: '#ffffff'
        }).setOrigin(0.5);

        this.tweens.add({
            targets: restartText,
            alpha: 0,
            duration: 600,
            yoyo: true,
            repeat: -1
        });

        // R key returns to the Menu scene
        this.input.keyboard.on('keydown-R', () => {
            this.scene.start('Menu');
        });
    }
}
