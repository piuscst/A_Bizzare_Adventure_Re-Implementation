// Base level class: shared logic for setting up tilemaps, physics, cameras,
// and game objects (coins, keys, door, spikes, blocks). Both Level1 and Level2
// extend this class and provide their own config via getConfig().
//
// Object sprites are spawned via Phaser's createFromObjects(), which maps each
// Tiled object's gid to the correct frame in the tileset's spritesheet. This
// handles the multi-tileset gid ranges automatically (e.g. Level 2 objects that
// span the farm, background, and primary tilesets).
//
// getConfig() must return: {
//   mapKey,          // tilemap key to load
//   nextScene,       // scene to transition to on door entry
//   playerConfig,    // Player physics config (see Player.js)
//   hasLadders       // whether this level has ladder tiles
// }

class BaseLevel extends Phaser.Scene {
    constructor(sceneKey) {
        super(sceneKey);
    }

    getConfig() {
        return {};
    }

    create() {
        const cfg = this.getConfig();

        // Build the tilemap from Tiled JSON
        this.map = this.make.tilemap({ key: cfg.mapKey });

        // Register tileset images with the map so Phaser can render tiles
        // and correctly map gids to spritesheet frames for createFromObjects
        this.setupTilesets(cfg);

        // Render tile layers
        this.setupTileLayers(cfg);

        // Find the spawn point from the Spawn object layer in Tiled
        const spawnPoint = this.getSpawnPoint();

        // Create the player at the spawn position
        this.player = new Player(this, spawnPoint.x, spawnPoint.y, cfg.playerConfig);
        this.spawnX = spawnPoint.x;
        this.spawnY = spawnPoint.y;

        // Set up camera with 3x zoom following the player
        this.setupCamera();

        // Set up collisions between the player and solid tile layers
        this.setupCollisions();

        // Spawn game objects from the Tiled object layers
        this.setupObjects(cfg);

        // Track key collection and level completion state
        this.hasKey = false;
        this.levelComplete = false;
    }

    // Register tileset images with the tilemap. The first arg is the tileset
    // name from the .tmj file; the second is the Phaser loader key.
    // Using 'tilemap_sheet' for the primary tileset ensures coin sprites
    // get the same texture key that the coinAnim animation references.
    setupTilesets(cfg) {
        if (cfg.mapKey === 'level_1') {
            this.map.addTilesetImage('kenny_tilemap_packed', 'tilemap_sheet');
            this.map.addTilesetImage('kenney_tilemap_backgrounds_packed', 'kenney_tilemap_backgrounds_packed');
        } else if (cfg.mapKey === 'level_2') {
            this.map.addTilesetImage('kenney_tilemap_farm_packed', 'kenney_tilemap_farm_packed');
            this.map.addTilesetImage('kenney_tilemap_farm_backgrounds_packed', 'kenney_tilemap_farm_backgrounds_packed');
            this.map.addTilesetImage('kenny_tilemap_packed', 'tilemap_sheet');
        }
    }

    // Create each tile layer from the map and store references for collision.
    setupTileLayers(cfg) {
        // Background layer: decorative, no collision
        this.backgroundLayer = this.map.createLayer('Background', this.map.tilesets);

        // Grounds-n-Platforms layer: primary collision surfaces
        this.groundLayer = this.map.createLayer('Grounds-n-Platforms', this.map.tilesets);
        this.groundLayer.setCollisionByProperty({ collides: true });

        // One-way platforms: tiles with oneWay=true only collide from above
        this.setupOneWayPlatforms(this.groundLayer);

        // Blocks layer: barriers that disappear when the key is collected
        const blocksData = this.map.getLayer('Blocks');
        if (blocksData) {
            this.blocksLayer = this.map.createLayer('Blocks', this.map.tilesets);
            this.blocksLayer.setCollisionByProperty({ collides: true });
        }

        // Ladder layer (Level 1 only): tiles are checked by the Player
        // for overlap — no collider needed; the player just queries tile properties
        if (cfg.hasLadders) {
            this.ladderLayer = this.map.createLayer('Ladder', this.map.tilesets);
        } else {
            this.ladderLayer = null;
        }

        // Foreground layer: decorative tiles rendered above the player
        this.foregroundLayer = this.map.createLayer('Foreground', this.map.tilesets);
        if (this.foregroundLayer) {
            this.foregroundLayer.setDepth(2);
        }
    }

    // One-way platforms: tiles with oneWay=true only collide when the player
    // is falling or stationary (vertical velocity >= 0).
    setupOneWayPlatforms(groundLayer) {
        groundLayer.forEachTile(tile => {
            if (tile.properties && tile.properties.oneWay === true) {
                // Only collide on the top face
                tile.setCollision(false, false, true, false);
            }
        });
    }

    // Set up the camera: 3x zoom, follow the player with lerp and deadzone,
    // clamped to the map bounds.
    setupCamera() {
        this.cameras.main.setZoom(3);
        this.cameras.main.startFollow(this.player.getSprite(), false, 0.25, 0.25);
        this.cameras.main.setDeadzone(50, 50);
        this.cameras.main.setBounds(
            0, 0,
            this.map.widthInPixels,
            this.map.heightInPixels
        );
    }

    // Find the first "spawn" object from the Spawn object layer.
    // Tiled's y-coordinate is the bottom edge of the object.
    getSpawnPoint() {
        const spawnLayer = this.map.getObjectLayer('Spawn');
        const spawnObj = spawnLayer.objects.find(o => o.name === 'spawn');
        return { x: spawnObj.x, y: spawnObj.y };
    }

    // Add physics colliders between the player and solid tile layers.
    setupCollisions() {
        // Player collides with the ground/platforms
        this.physics.add.collider(this.player.getSprite(), this.groundLayer);

        // Player collides with the blocks layer (until key is collected)
        if (this.blocksLayer) {
            this.blocksCollider = this.physics.add.collider(
                this.player.getSprite(),
                this.blocksLayer
            );
        }
    }

    // Spawn all interactive game objects from Tiled object layers.
    // Uses createFromObjects() which automatically maps each object's gid
    // to the correct frame in the tileset's spritesheet, handling multi-tileset
    // gid ranges (e.g. Level 2 objects from farm, background, and primary tilesets).
    setupObjects(cfg) {
        this.setupCoins();
        this.setupDiamonds();
        this.setupKeys();
        this.setupDoor(cfg);
        this.setupSpikes(cfg);
    }

    // Helper: create sprites from a named object layer, filter by object name,
    // and convert them into a static physics group.
    createObjectGroup(layerName, objectName) {
        const objLayer = this.map.getObjectLayer(layerName);
        if (!objLayer) return null;

        // createFromObjects returns an array of Phaser.GameObjects.Sprite
        // with frames automatically mapped from each object's gid
        const sprites = this.map.createFromObjects(layerName, { name: objectName });

        // Convert the array of sprites into a static physics group
        const group = this.physics.add.staticGroup();
        sprites.forEach(s => {
            group.add(s);
            s.body.updateFromGameObject();
        });

        return group;
    }

    // Coins: overlap with player → destroy coin, play coin SFX, animate.
    setupCoins() {
        this.coins = this.createObjectGroup('Coins', 'coin');
        if (!this.coins) return;

        // Play the coin spinning animation on all coin sprites
        this.coins.getChildren().forEach(coin => {
            coin.anims.play('coinAnim', true);
        });

        this.physics.add.overlap(this.player.getSprite(), this.coins, (player, coin) => {
            coin.destroy();
            this.sound.play('sfx_coin', { volume: 0.5 });
        });
    }

    // Diamonds: overlap with player → destroy diamond (placeholder, no gameplay effect).
    setupDiamonds() {
        this.diamonds = this.createObjectGroup('Diamonds', 'diamond');
        if (!this.diamonds) return;

        this.physics.add.overlap(this.player.getSprite(), this.diamonds, (player, diamond) => {
            diamond.destroy();
        });
    }

    // Keys: overlap with player → destroy key, grant key, unlock blocks layer.
    setupKeys() {
        this.keys = this.createObjectGroup('Keys', 'key');
        if (!this.keys) return;

        this.physics.add.overlap(this.player.getSprite(), this.keys, (player, keyObj) => {
            keyObj.destroy();
            this.hasKey = true;
            this.sound.play('sfx_key', { volume: 0.6 });

            // Unlock the blocks layer: disable the collider and hide the tiles
            if (this.blocksCollider) {
                this.blocksCollider.active = false;
            }
            if (this.blocksLayer) {
                this.blocksLayer.setVisible(false);
            }
        });
    }

    // Door: overlap with player while holding key → transition to next scene.
    setupDoor(cfg) {
        this.doors = this.createObjectGroup('Door', 'door');
        if (!this.doors) return;

        this.physics.add.overlap(this.player.getSprite(), this.doors, (playerSprite, door) => {
            if (this.hasKey && !this.levelComplete) {
                this.levelComplete = true;
                this.sound.play('sfx_door', { volume: 0.6 });
                this.scene.start(cfg.nextScene);
            }
        });
    }

    // Spikes: overlap with player → teleport to spawn point, play death SFX.
    // No invincibility frame and no velocity reset, per design spec.
    setupSpikes(cfg) {
        if (!cfg.hasSpikes) return;

        this.spikes = this.createObjectGroup('Spikes', 'spike');
        if (!this.spikes) return;

        this.physics.add.overlap(this.player.getSprite(), this.spikes, () => {
            this.sound.play('sfx_death', { volume: 0.5 });
            this.player.respawnAt(this.spawnX, this.spawnY);
        });
    }

    update() {
        this.player.update(this.ladderLayer);
    }
}
