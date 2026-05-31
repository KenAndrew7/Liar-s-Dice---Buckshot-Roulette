const {
  CYLINDER_CAPACITY = 6,
  ITEM_DETAILS = {},
  ITEM_TYPES = [],
  MAX_HEALTH = 5,
  STARTING_DICE = 5,
} = globalThis.window?.__GAME_CONFIG__ || {};

export { CYLINDER_CAPACITY, ITEM_DETAILS, ITEM_TYPES, MAX_HEALTH, STARTING_DICE };

export function createFighterState() {
  return {
    hp: MAX_HEALTH,
    diceCount: STARTING_DICE,
    dice: [],
    items: [],
  };
}

export function createInitialState() {
  return {
    player: createFighterState(),
    dealer: createFighterState(),
    cylinder: [],
    chamberIndex: 0,
    gunStats: { live: 0, blank: 0 },
    sawedOff: false,
  };
}

export function isValidBid(currentBid, qty, face) {
  if (currentBid.qty === 0) {
    return qty >= 1 && face >= 1 && face <= 6;
  }

  return qty > currentBid.qty || (qty === currentBid.qty && face > currentBid.face);
}

export function countMatchingDice(playerDice, dealerDice, face) {
  return [...playerDice, ...dealerDice].filter((value) => value === face).length;
}

export function applyLoadedDie(state, dieIndex) {
  const nextState = structuredClone(state);
  nextState.player.dice[dieIndex] = 6;
  return nextState;
}

export function peekCylinder(cylinder, chamberIndex) {
  return cylinder[chamberIndex] ?? null;
}

export function resolveShot(state, shot) {
  const nextState = structuredClone(state);
  const shell = shot.cylinder[shot.chamberIndex];
  const damage = shell === 'LIVE' ? (nextState.sawedOff ? 2 : 1) : 0;
  const targetKey = shot.target.toLowerCase();

  if (damage > 0 && nextState[targetKey]) {
    nextState[targetKey].hp = Math.max(0, nextState[targetKey].hp - damage);
    nextState[targetKey].diceCount = Math.max(0, nextState[targetKey].diceCount - damage);
    nextState[targetKey].dice = nextState[targetKey].dice.slice(0, nextState[targetKey].diceCount);
  }

  nextState.sawedOff = false;
  nextState.chamberIndex = Math.min(CYLINDER_CAPACITY, shot.chamberIndex + 1);
  return nextState;
}

export function buildDevPatch(state, action) {
  if (action === 'force-live' || action === 'force-blank') {
    const cylinder = [...(state.cylinder || [])];
    const chamberIndex = Math.max(0, state.chamberIndex || 0);
    while (cylinder.length <= chamberIndex) {
      cylinder.push('BLANK');
    }
    cylinder[chamberIndex] = action === 'force-live' ? 'LIVE' : 'BLANK';
    return { cylinder };
  }

  if (action === 'dealer-critical') {
    return {
      dealer: {
        ...state.dealer,
        hp: 1,
        diceCount: Math.min(1, state.dealer.diceCount),
        dice: state.dealer.dice.slice(0, 1),
      },
    };
  }

  if (action === 'player-critical') {
    return {
      player: {
        ...state.player,
        hp: 1,
        diceCount: Math.min(1, state.player.diceCount),
        dice: state.player.dice.slice(0, 1),
      },
    };
  }

  if (action === 'heal-player') {
    return {
      player: {
        ...state.player,
        hp: MAX_HEALTH,
        diceCount: STARTING_DICE,
      },
    };
  }

  if (action === 'give-items') {
    return {
      player: {
        ...state.player,
        items: ['BURNER_PHONE', 'BEER', 'HANDSAW', 'LOADED_DIE'],
      },
      dealer: {
        ...state.dealer,
        items: ['BURNER_PHONE', 'BEER'],
      },
    };
  }

  return {};
}
