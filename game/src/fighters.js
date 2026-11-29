// Fighter definitions and move data for Bram vs Vesk.
// Frames are 60fps units. range = how far in front of the attacker's
// chest the hitbox reaches; a move connects when the defender's body
// box overlaps [chest, chest + range] on the facing side.

export const MOVES = {
  bram: {
    light:   { name: 'Hammer Jab',     startup: 8,  active: 4, recovery: 12, range: 100, damage: 6,  hitstop: 4, push: 6 },
    heavy:   { name: 'Forge Slam',     startup: 16, active: 5, recovery: 24, range: 118, damage: 13, hitstop: 6, push: 14, shake: 7, chip: 3 },
    special: { name: 'Leaping Overhead', startup: 20, active: 6, recovery: 26, range: 120, damage: 16, hitstop: 7, push: 16, shake: 9, chip: 4, leap: 260 },
  },
  vesk: {
    light:   { name: 'Rapier Flick',   startup: 5,  active: 3, recovery: 9,  range: 108, damage: 4,  hitstop: 3, push: 4 },
    heavy:   { name: 'Lunge Thrust',   startup: 11, active: 4, recovery: 18, range: 152, damage: 10, hitstop: 5, push: 10, shake: 4, chip: 2, lunge: 120 },
    special: { name: 'Dash-Through',   startup: 9,  active: 8, recovery: 20, range: 90,  damage: 12, hitstop: 6, push: 8,  chip: 3, dash: 340 },
  },
};

export const FIGHTERS = {
  bram: {
    id: 'bram', name: 'BRAM', title: 'the Forge Smith',
    hp: 120, speed: 3.1, width: 74, height: 168,
    body: '#b8452c', trim: '#3a2e2a', skin: '#e8b08a', weapon: '#8a8f98',
    accent: '#ffb347',
  },
  vesk: {
    id: 'vesk', name: 'VESK', title: 'the Duelist',
    hp: 100, speed: 4.4, width: 52, height: 176,
    body: '#274b8f', trim: '#d8dee9', skin: '#f0c8a8', weapon: '#cfd6dd',
    accent: '#7fd4ff',
  },
};

FIGHTERS.bram.moves = MOVES.bram;
FIGHTERS.vesk.moves = MOVES.vesk;

export function makeFighter(def, x, facing) {
  return {
    def, x, y: 0, vx: 0, vy: 0, facing,
    hp: def.hp, state: 'idle', stateT: 0,
    move: null, moveKind: null, hasHit: false,
    block: false, wins: 0, flash: 0,
  };
}
