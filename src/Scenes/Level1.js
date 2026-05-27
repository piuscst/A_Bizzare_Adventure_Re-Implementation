// Level 1: first platformer level with ladders, coins, key/block gate, and door.
// Uses the primary tileset and background tileset. Door transitions to Level 2.
class Level1 extends BaseLevel {
    constructor() {
        super('Level1');
    }

    getConfig() {
        return {
            mapKey: 'level_1',
            nextScene: 'Level2',
            playerConfig: {
                gravity: 1200,
                acceleration: 200,
                maxVelocity: 200,
                drag: 1000,
                jumpVelocity: -500,
                climbSpeed: 150
            },
            hasLadders: true,
            hasSpikes: false
        };
    }
}
