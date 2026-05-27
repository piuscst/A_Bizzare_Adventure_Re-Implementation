// Load scene: preloads all game assets (tilemaps, spritesheets, atlases, audio)
// and creates the global animations used by other scenes.
class Load extends Phaser.Scene {
    constructor() {
        super('Load');
    }

    preload() {
        this.loadTilesets();
        this.loadCharacterAtlas();
        this.loadParticleAtlas();
        this.loadLevelFiles();
        this.loadAudio();
    }

    // Load the tileset spritesheets and images used by the Tiled maps.
    // Each tileset is loaded with a key that matches the name in the .tmj file
    // so Phaser can resolve them automatically when creating the tilemap.
    // Background tilesets are loaded as spritesheets so createFromObjects can
    // extract individual frames for game objects placed in their gid range.
    loadTilesets() {
        // Primary tilemap spritesheet (18x18 frames, 20 columns).
        // Loaded as "tilemap_sheet" — this is the key used for coin animations
        // and for the primary tileset image in both levels via addTilesetImage.
        this.load.spritesheet('tilemap_sheet', 'assets/tilemap_packed.png', {
            frameWidth: 18,
            frameHeight: 18
        });

        // Background tileset for Level 1 (firstgid 181 in level_1.tmj)
        // Loaded as spritesheet so objects in this gid range can be spawned
        this.load.spritesheet('kenney_tilemap_backgrounds_packed', 'assets/tilemap-backgrounds_packed.png', {
            frameWidth: 18,
            frameHeight: 18
        });

        // Farm-themed tileset for Level 2 (firstgid 1 in level_2.tmj, 16 columns)
        this.load.spritesheet('kenney_tilemap_farm_packed', 'assets/tilemap_packed_farm.png', {
            frameWidth: 18,
            frameHeight: 18
        });

        // Farm background tileset for Level 2 (firstgid 293 in level_2.tmj)
        this.load.spritesheet('kenney_tilemap_farm_backgrounds_packed', 'assets/tilemap-backgrounds_packed.png', {
            frameWidth: 18,
            frameHeight: 18
        });
    }

    // Load the character atlas (atlas + JSON) for the player sprite.
    loadCharacterAtlas() {
        this.load.atlas('platformer_characters', 'assets/tilemap-characters-packed.png', 'assets/tilemap-characters-packed.json');
    }

    // Load the particle multi-atlas for walking dust and jump burst effects.
    loadParticleAtlas() {
        this.load.multiatlas('kenny-particles', 'assets/kenny-particles.json', 'assets');
    }

    // Load the Tiled map JSON files for each level.
    loadLevelFiles() {
        this.load.tilemapTiledJSON('level_1', 'assets/level_1.tmj');
        this.load.tilemapTiledJSON('level_2', 'assets/level_2.tmj');
    }

    // Load all sound effects with their designated keys and volumes.
    loadAudio() {
        this.load.audio('sfx_jump', 'assets/jump.mp3');
        this.load.audio('sfx_coin', 'assets/coin.mp3');
        this.load.audio('sfx_key', 'assets/key.mp3');
        this.load.audio('sfx_door', 'assets/door.mp3');
        this.load.audio('sfx_death', 'assets/death.mp3');
        this.load.audio('sfx_win', 'assets/win.mp3');
    }

    create() {
        this.createAnimations();
        // All assets loaded and animations created — transition to the Menu scene
        this.scene.start('Menu');
    }

    // Define the sprite animations used throughout the game.
    createAnimations() {
        // Player walk animation: alternates between two frames at 15fps
        this.anims.create({
            key: 'walk',
            frames: [
                { key: 'platformer_characters', frame: 'tile_0000.png' },
                { key: 'platformer_characters', frame: 'tile_0001.png' }
            ],
            frameRate: 15,
            repeat: -1
        });

        // Player idle animation: single frame, looping
        this.anims.create({
            key: 'idle',
            frames: [{ key: 'platformer_characters', frame: 'tile_0000.png' }],
            frameRate: 1,
            repeat: -1
        });

        // Player jump animation: single frame, no repeat (plays once per jump)
        this.anims.create({
            key: 'jump',
            frames: [{ key: 'platformer_characters', frame: 'tile_0001.png' }],
            frameRate: 1,
            repeat: 0
        });

        // Coin spinning animation: alternates between two tilemap frames at 6fps
        this.anims.create({
            key: 'coinAnim',
            frames: [
                { key: 'tilemap_sheet', frame: 151 },
                { key: 'tilemap_sheet', frame: 152 }
            ],
            frameRate: 6,
            repeat: -1
        });
    }
}
