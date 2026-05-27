// Level 2: farm-themed platformer level with spikes, coins, key/block gate, and door.
// Uses the farm tileset plus the primary tileset. Door transitions to Win screen.
// The player has a slower max horizontal speed (150 vs 200) for tighter control.
class Level2 extends BaseLevel {
    constructor() {
        super('Level2');
    }

    getConfig() {
        return {
            mapKey: 'level_2',
            nextScene: 'Win',
            playerConfig: {
                gravity: 1200,
                acceleration: 200,
                maxVelocity: 150,  // Slower max speed than Level 1
                drag: 1000,
                jumpVelocity: -500,
                climbSpeed: 150
            },
            hasLadders: false,
            hasSpikes: true
        };
    }
}
