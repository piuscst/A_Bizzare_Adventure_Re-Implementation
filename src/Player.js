// Player class: encapsulates the player avatar's physics, animations,
// input handling, ladder climbing, variable-height jumping, and particle effects.
// Instantiate with: new Player(scene, x, y, config)
//   config: { gravity, acceleration, maxVelocity, drag, jumpVelocity, climbSpeed }
class Player {
    constructor(scene, x, y, config) {
        this.scene = scene;
        this.config = config;

        // Create the player sprite from the character atlas
        this.sprite = scene.physics.add.sprite(x, y, 'platformer_characters', 'tile_0000.png');
        this.sprite.setScale(0.9);
        this.sprite.setDepth(1);
        this.sprite.setCollideWorldBounds(true);

        // Physics body is smaller than the visual for forgiveness (16x20 vs 24x24 scaled)
        this.sprite.body.setSize(16, 20);
        this.sprite.body.setOffset(4, 5);

        // Apply gravity
        this.sprite.body.setGravityY(config.gravity);

        // Track whether the player is currently on a ladder
        this.onLadder = false;

        // Input keys
        this.cursors = scene.input.keyboard.createCursorKeys();
        this.keyR = scene.input.keyboard.addKey('R');
        this.keyD = scene.input.keyboard.addKey('D');

        // Set up particle effects
        this.setupParticles();
    }

    // Create the walking dust and jump burst particle emitters.
    // Both use frames from the kenny-particles multi-atlas.
    setupParticles() {
        // Walking dust emitter: manually started/stopped based on movement
        this.walkEmitter = this.scene.add.particles(0, 0, 'kenny-particles', {
            frames: ['smoke_06.png', 'smoke_10.png'],
            scale: { start: 0.01, end: 0.05 },
            lifespan: 350,
            alpha: { start: 1.0, end: 0.05 },
            emitting: false
        });
        this.walkEmitter.setDepth(1);

        // Jump burst emitter: one-shot burst of 8 particles at the player's feet
        this.jumpEmitter = this.scene.add.particles(0, 0, 'kenny-particles', {
            frames: ['smoke_09.png', 'smoke_10.png'],
            scale: { start: 0.01, end: 0.1 },
            lifespan: 350,
            alpha: { start: 1.0, end: 0.1 },
            emitting: false
        });
        this.jumpEmitter.setDepth(1);
    }

    // Update player movement, animations, and particles each frame.
    // Pass in the ladder layer (or null if no ladders in this level).
    update(ladderLayer) {
        this.handleLadderCheck(ladderLayer);
        this.handleMovement();
        this.handleAnimation();
        this.handleParticles();
        this.handleRestart();
        this.handleDebugToggle();
    }

    // Check if the player overlaps a ladder tile and set the onLadder flag.
    handleLadderCheck(ladderLayer) {
        if (!ladderLayer) {
            this.onLadder = false;
            return;
        }

        // Get the tile at the player's center position in the ladder layer
        const playerTileX = Math.floor(this.sprite.x / 18);
        const playerTileY = Math.floor((this.sprite.y - this.sprite.displayHeight / 2) / 18);
        const tile = ladderLayer.getTileAt(playerTileX, playerTileY);

        this.onLadder = tile && tile.properties && tile.properties.ladder === true;
    }

    // Process horizontal and vertical input, applying physics accordingly.
    handleMovement() {
        const { acceleration, maxVelocity, drag, jumpVelocity, climbSpeed } = this.config;
        const body = this.sprite.body;
        const onGround = body.blocked.down || body.touching.down;

        // Horizontal movement
        if (this.cursors.left.isDown) {
            this.sprite.setAccelerationX(-acceleration);
            this.sprite.setFlipX(false)
        } else if (this.cursors.right.isDown) {
            this.sprite.setAccelerationX(acceleration);
            this.sprite.setFlipX(true)
        } else {
            // No input: zero acceleration and apply drag for rapid deceleration
            this.sprite.setAccelerationX(0);
            this.sprite.setDragX(drag);
        }

        // Clamp horizontal velocity to the configured max
        if (this.sprite.body.velocity.x > maxVelocity) {
            this.sprite.setVelocityX(maxVelocity);
        } else if (this.sprite.body.velocity.x < -maxVelocity) {
            this.sprite.setVelocityX(-maxVelocity);
        }

        // Ladder climbing: disable gravity and move vertically with Up/Down
        if (this.onLadder) {
            this.sprite.body.setAllowGravity(false);

            if (this.cursors.up.isDown) {
                this.sprite.setVelocityY(-climbSpeed);
            } else if (this.cursors.down.isDown) {
                this.sprite.setVelocityY(climbSpeed);
            } else {
                // No vertical input while on ladder: hang in place
                this.sprite.setVelocityY(0);
            }
            return; // Skip jump logic while on ladder
        }

        // Re-enable gravity if not on a ladder
        this.sprite.body.setAllowGravity(true);

        // Jump: only when grounded and Up is pressed
        if (Phaser.Input.Keyboard.JustDown(this.cursors.up) && onGround) {
            this.sprite.setVelocityY(jumpVelocity);
            this.scene.sound.play('sfx_jump', { volume: 0.4 });
            this.emitJumpBurst();
        }

        // Variable-height jump: releasing Up early clamps upward velocity for short hops
        if (Phaser.Input.Keyboard.JustUp(this.cursors.up)) {
            if (this.sprite.body.velocity.y < -200) {
                this.sprite.setVelocityY(-300);
            }
        }
    }

    // Choose the correct animation based on player state.
    handleAnimation() {
        const onGround = this.sprite.body.blocked.down || this.sprite.body.touching.down;
        const moving = Math.abs(this.sprite.body.velocity.x) > 1;

        if (this.onLadder) {
            // While on a ladder, play the idle frame
            this.sprite.play('idle', true);
        } else if (!onGround) {
            this.sprite.play('jump', true);
        } else if (moving) {
            this.sprite.play('walk', true);
        } else {
            this.sprite.play('idle', true);
        }
    }

    // Manage the walking dust particle emitter: emit when moving on ground, stop otherwise.
    handleParticles() {
        const onGround = this.sprite.body.blocked.down || this.sprite.body.touching.down;
        const moving = Math.abs(this.sprite.body.velocity.x) > 1;

        if (onGround && moving && !this.onLadder) {
            // Start emitting and follow the player's feet with an offset
            this.walkEmitter.startFollow(
                this.sprite,
                this.sprite.displayWidth / 2 - 10,
                this.sprite.displayHeight / 2 - 2
            );
            this.walkEmitter.start();

            const dustDirection = this.sprite.body.velocity.x > 0 ? -50 : 50;
            this.walkEmitter.speedX = dustDirection;
        } else {
            this.walkEmitter.stop();
        }
    }

    // Fire a one-shot burst of 8 particles at the player's feet on jump.
    emitJumpBurst() {
        this.jumpEmitter.emitParticleAt(
            this.sprite.x,
            this.sprite.y + this.sprite.displayHeight / 2,
            8
        );
    }

    // Press R to restart the current level scene.
    handleRestart() {
        if (Phaser.Input.Keyboard.JustDown(this.keyR)) {
            this.scene.scene.restart();
        }
    }

    // Press D to toggle physics debug rendering.
    handleDebugToggle() {
        if (Phaser.Input.Keyboard.JustDown(this.keyD)) {
            this.scene.physics.world.debugGraphic.clear();
            this.scene.physics.world.drawDebug = !this.scene.physics.world.drawDebug;
            if (this.scene.physics.world.drawDebug) {
                this.scene.physics.world.debugGraphic.setVisible(true);
            }
        }
    }

    // Respawn the player at the given spawn point (e.g. after hitting spikes).
    respawnAt(x, y) {
        this.sprite.setPosition(x, y - 20);
    }

    // Get the player's physics sprite for setting up collisions in the scene.
    getSprite() {
        return this.sprite;
    }

    // Destroy the player and its particle emitters when leaving the scene.
    destroy() {
        this.walkEmitter.destroy();
        this.jumpEmitter.destroy();
        this.sprite.destroy();
    }
}
