# Game Design Document: A Bizarre Adventure

## Overview

*A Bizarre Adventure* is a 2D side-scrolling platformer. The player controls a small cube-shaped character through tile-based levels, collecting coins and diamonds, finding a key to unlock blocked passages, and reaching a door to advance. The game features two levels with distinct visual themes and a win screen upon completing the second level.

---

## Game Flow

```
Load → Menu → Level 1 → Level 2 → Win
                 ↑         ↑
                 └─ R key (restart current level)
```

| Scene | Description |
|---|---|
| **Load** | Preloads all assets and creates animations. Auto-transitions to Menu. |
| **Menu** | Title screen. Displays game name, instructions, and a blinking "Press SPACE to start" prompt. SPACE starts Level 1. |
| **Level 1** | First platformer level. Door transitions to Level 2. |
| **Level 2** | Second platformer level with hazards (spikes). Door transitions to Win. |
| **Win** | Victory screen. Displays "YOU WIN!" message. R key returns to Menu. |

**Restart**: Pressing R at any time during a level restarts that level from the beginning.

---

## Player Avatar

### Visual Representation

- Sprite from the atlas `"platformer_characters"`, default frame `"tile_0000.png"`
- Scale: **0.9** (relative to the 24×24 source frame)
- Physics body size: **16 × 20** pixels (smaller than the visual for forgiveness)
- Physics body offset: **(4, 5)** from the sprite origin
- Render depth: **1** (above background/ground at depth 0, below foreground at depth 2)
- Flips horizontally to face the direction of movement

### Animations

| Animation Key | Frames | Frame Rate | Repeat | Description |
|---|---|---|---|---|
| `walk` | `platformer_characters` frames `tile_0000.png` → `tile_0001.png` | 15 fps | Loop | Walking cycle (2 frames) |
| `idle` | `platformer_characters` frame `tile_0000.png` | — | Loop | Standing still (1 frame) |
| `jump` | `platformer_characters` frame `tile_0001.png` | — | No repeat | Airborne pose (1 frame) |

### Movement Physics

| Property | Level 1 | Level 2 | Unit |
|---|---|---|---|
| Gravity (Y) | 1200 | 1200 | px/s² |
| Horizontal acceleration | 200 | 200 | px/s² |
| Maximum horizontal velocity | 200 | 150 | px/s |
| Horizontal drag (deceleration) | 1000 | 1000 | px/s² |
| Jump velocity (Y) | -500 | -500 | px/s (negative = upward) |
| Collide with world bounds | Yes | Yes | — |

**Movement behavior**:
- **Left/Right arrow keys**: Apply constant acceleration in the pressed direction. The player flips to face the direction of movement.
- **No horizontal input**: Acceleration is zeroed and horizontal drag is applied, causing rapid deceleration.
- **Jump (Up arrow, pressed)**: Sets vertical velocity to the jump velocity, but only when the player is grounded (`body.blocked.down` is true) and not on a ladder.
- **Variable-height jump (Up arrow, released)**: If the player releases Up while rising faster than -200 px/s vertical velocity, the vertical velocity is clamped to -300 px/s. This allows short hops vs. full jumps. Only applies when not on a ladder.
- **Ladder climbing**: When overlapping a ladder tile, gravity is disabled. Up/Down arrows move the player at **±150 px/s** vertically. Releasing both axes zeroes vertical velocity (player hangs in place).

---

## Level Structure

### Tilemap Format

All levels are defined as Tiled map files (`.tmj` JSON format) with the following parameters:

- **Tile size**: 18 × 18 pixels
- **Map size**: 40 × 20 tiles (720 × 360 pixels at native resolution)
- **Orientation**: Orthogonal
- **Render order**: Right-down

### Camera

- **Zoom**: 3× (the viewport shows roughly 1/3 of the map width)
- **Follow**: Camera follows the player with lerp factor **0.25** on both axes
- **Deadzone**: 50 × 50 pixels
- **Bounds**: Clamped to the full map dimensions (`map.widthInPixels` × `map.heightInPixels`)

### Tile Layers

Each level map contains the following tile layers (in rendering order):

| Layer | Depth | Collision | Description |
|---|---|---|---|
| **Background** | 0 (default) | None | Decorative background tiles. No collision. |
| **Grounds-n-Platforms** | 0 (default) | `collides: true` tiles | Primary ground and platforms. Collision enabled via `setCollisionByProperty({ collides: true })`. Supports `oneWay` property for one-way platforms. |
| **Blocks** | 0 (default) | `collides: true` tiles | Barrier blocks that disappear when the key is collected. Same collision rules as ground. Has layer-level properties: `collides: true`, `unlocked: false`. |
| **Ladder** (Level 1 only) | 0 | `ladder: true` tiles | Ladder tiles. Collision enabled for overlap detection. When the player overlaps a tile with `ladder: true`, ladder-climbing mode activates. |
| **Foreground** | 2 | None | Decorative overlay tiles rendered above the player. No collision. |

### Tile Properties (Defined in Tiled)

Tiles in the tilesets carry custom properties that drive game behavior:

| Property | Type | Effect |
|---|---|---|
| `collides` | bool | If `true`, the tile is solid and the player collides with it. Used by `setCollisionByProperty`. |
| `oneWay` | bool | If `true`, the tile is a one-way platform. The player only collides when their vertical velocity is ≥ 0 (falling or stationary). The player can jump through from below. |
| `ladder` | bool | If `true`, the tile is a ladder. The player can climb it using Up/Down keys, and gravity is suspended while overlapping. |

### Object Layers

Game objects are placed in Tiled as objects within named object layers. Each object has a `name` property that identifies its type. Objects are spawned using `createFromObjects` and converted to static arcade physics bodies.

| Object Layer | Object Name | Sprite Key | Frame | Physics | Behavior |
|---|---|---|---|---|---|
| **Spawn** | `spawn` | `tilemap_sheet` | 157 (Level 1) / 270 (Level 2) | None | Player spawns at the first spawn object's position. |
| **Coins** | `coin` | `tilemap_sheet` | 151 (Level 1) / 264 (Level 2) | Static | Overlap with player → destroy coin, play coin SFX. |
| **Diamonds** | `diamond` | `tilemap_sheet` | 67 (Level 1) / 180 (Level 2) | Static | Overlap with player → destroy diamond. Currently a placeholder with no gameplay effect. |
| **Keys** | `key` | `tilemap_sheet` | 27 (Level 1) / 140 (Level 2) | Static | Overlap with player → destroy key, grant key, disable blocks collider, hide blocks layer, play key SFX. |
| **Door** | `door` | `tilemap_sheet` | 130 (Level 1) / 243 (Level 2) | Static | Overlap with player while holding key → transition to next scene, play door SFX. |
| **Spikes** (Level 2 only) | `spike` | `tilemap_sheet` | 68 (Level 1 gid) / 181 (Level 2 gid) | Static | Overlap with player → teleport to spawn point, play death SFX. |

### Coin Animation

All coins play the `coinAnim` animation on spawn:
- Frames: `tilemap_sheet` frame indices 151 → 152
- Frame rate: 6 fps
- Repeat: Infinite

---

## Game Objects & Interactions

### Key → Block Gate Mechanic

This is the primary level-gating mechanic:

1. **Blocks layer** is visible and solid at level start. It blocks the player's path.
2. **Key object** is placed somewhere in the level (typically beyond a challenge).
3. When the player overlaps the key:
   - The key sprite is destroyed.
   - `hasKey` is set to `true`.
   - The physics collider between the player and the Blocks layer is disabled (`collider.active = false`).
   - The Blocks layer becomes invisible (`setVisible(false)`).
   - The key pickup SFX plays.
4. The player can now pass through the area that was previously blocked.

### Door → Level Transition

1. The door is a static object. The player must overlap it while holding the key.
2. If the player has no key, nothing happens on overlap.
3. If the player has the key, `levelComplete` is set to `true` (preventing double-trigger), the door SFX plays, and the scene transitions to the next scene.
4. Level 1 door → Level 2. Level 2 door → Win screen.

### Spikes (Level 2 Only)

1. Spikes are static objects. Overlap with the player triggers a "death".
2. The death SFX plays.
3. The player is teleported to the spawn point position (with a -20 pixel Y offset above the spawn).
4. **No invincibility frame**: The player can immediately trigger the same spike again.
5. **No velocity reset**: The player's velocity is not cleared on death.

---

## Visual Effects

### Particle Systems

All particles use the `"kenny-particles"` multiatlas (loaded from `kenny-particles.json` with sprite sheets `kenny-particles-0.png` through `kenny-particles-4.png`).

| Effect | Frames | Scale (start → end) | Lifespan | Alpha (start → end) | Auto-emit | Trigger |
|---|---|---|---|---|---|---|
| **Walking dust** | `smoke_06.png`, `smoke_10.png` | 0.01 → 0.1 | 350 ms | 1.0 → 0.1 | No (started/stopped manually) | Emits while the player is moving on the ground. Stops when idle or airborne. |
| **Jump burst** | `smoke_09.png`, `smoke_10.png` | 0.01 → 0.1 | 350 ms | 1.0 → 0.1 | No | Emits 8 particles at the player's feet on jump. Uses `emitParticleAt`. |

**Walking dust behavior**:
- The emitter follows the player (`startFollow`) offset by `(displayWidth/2 - 10, displayHeight/2 - 2)` from the player's origin.
- Particle speed is set to **+50 px/s** (walking left) or **-50 px/s** (walking right) along the X axis, so dust appears to trail behind the player.
- The emitter starts when the player is both moving and grounded, and stops otherwise.

**Jump burst behavior**:
- Emits 8 particles at `(player.x, player.y + displayHeight/2)` — the player's feet.
- One-shot burst; does not continuously emit.

### Menu/Win Tween Effects

- The "Press SPACE to start" and "Press R to play again" text prompts fade to `alpha: 0` over **600 ms**, then yoyo back, repeating infinitely.

---

## Audio

| Sound Key | File | Volume | Trigger |
|---|---|---|---|
| `sfx_jump` | `jump.mp3` | 0.4 | Player presses jump while grounded |
| `sfx_coin` | `coin.mp3` | 0.5 | Player overlaps a coin |
| `sfx_key` | `key.mp3` | 0.6 | Player picks up the key |
| `sfx_door` | `door.mp3` | 0.6 | Player enters door with key |
| `sfx_death` | `death.mp3` | 0.5 | Player touches a spike (Level 2) |
| `sfx_win` | `win.mp3` | 0.6 | Win scene is displayed |

---

## Art Assets

### Tileset Images

| Asset File | Load Key | Description | Tile Size | Tile Count |
|---|---|---|---|---|
| `tilemap_packed.png` (360×162 px) | `kenney_tilemap_packed` | Primary tilemap sprite sheet. Used for ground, platforms, decorations, and object spawning (as a spritesheet with 18×18 frames). Also loaded as `tilemap_sheet` (spritesheet, frameWidth: 18, frameHeight: 18) for `createFromObjects`. | 18×18 | 180 tiles (20 columns) |
| `tilemap-backgrounds_packed.png` | `kenney_tilemap_backgrounds_packed` / `kenney_tilemap_farm_backgrounds_packed` | Background decoration tiles. Loaded with two different keys depending on the level. | 18×18 | — |
| `tilemap_packed_farm.png` (288×126 px) | `kenney_tilemap_packed_farm` | Farm-themed tileset used in Level 2. | 18×18 | 112 tiles (16 columns) |

### Character Atlas

| Asset File | Load Key | Description |
|---|---|---|
| `tilemap-characters-packed.png` + `tilemap-characters-packed.json` | `platformer_characters` | Atlas containing the player character sprites. The player uses frames `tile_0000.png` (idle/walk frame 1) and `tile_0001.png` (walk frame 2 / jump). Source frames are 24×24 px but trimmed. |

### Particle Atlas

| Asset File | Load Key | Description |
|---|---|---|
| `kenny-particles.json` + `kenny-particles-{0..4}.png` | `kenny-particles` | Multi-atlas of particle sprites (circles, smoke, dirt, fire, etc. at 512×512 px each). Walking and jumping effects use `smoke_06.png`, `smoke_09.png`, and `smoke_10.png`. |

### Level Files

| File | Load Key | Used In | Tilesets Referenced |
|---|---|---|---|
| `level_1.tmj` | `level_1` | Level 1 | `kenny_tilemap_packed` (firstgid 1, 20 cols), `kenney_tilemap_backgrounds_packed` (firstgid 181) |
| `level_2.tmj` | `level_2` | Level 2 | `kenney_tilemap_farm_packed` (firstgid 1, 16 cols), `kenney_tilemap_farm_backgrounds_packed` (firstgid 113), `kenney_tilemap_packed` (firstgid 225, 20 cols) |

### Audio Files

| File | Load Key |
|---|---|
| `jump.mp3` | `sfx_jump` |
| `coin.mp3` | `sfx_coin` |
| `key.mp3` | `sfx_key` |
| `death.mp3` | `sfx_death` |
| `door.mp3` | `sfx_door` |
| `win.mp3` | `sfx_win` |

---

## Input

| Input | Action |
|---|---|
| Left arrow | Move left |
| Right arrow | Move right |
| Up arrow | Jump (when grounded and not on ladder); Climb up (when on ladder) |
| Down arrow | Climb down (when on ladder) |
| R | Restart current level |
| D | Toggle physics debug rendering |
| SPACE | Start game (Menu screen only) |

---

## Display Configuration

| Property | Value |
|---|---|
| Canvas size | 1440 × 720 pixels |
| Renderer | Canvas (Phaser.CANVAS) |
| Pixel art mode | Enabled (`pixelArt: true` — prevents blurring on scaled sprites) |
| Physics | Arcade, with debug drawing enabled by default |
| Global scale factor | 2.0 (defined but not directly applied; camera zoom handles visual scaling) |
