import { sfx } from './audio.js';
import { LeaderboardApi } from './leaderboard-api.js';
import { gameRenderer } from './scene.js';
import { applyLoadedDie, buildDevPatch, createFighterState, createInitialState, CYLINDER_CAPACITY } from './rules.js';
import { renderApp } from './ui.js';

const { ITEM_TYPES = [], MAX_HEALTH = 5 } = window.__GAME_CONFIG__ || {};
const LEADERBOARD_PAGE_SIZE = 5;
const PENDING_BROWSER_SCORE_KEY = 'liars_dice_pending_score';

const sceneRoot = document.getElementById('scene-root');
const uiRoot = document.getElementById('ui-root');

class GameApp {
  constructor() {
    this.state = {
      ...createInitialState(),
      gameState: 'START',
      aiDifficulty: 'NORMAL',
      devMode: false,
      bid: { qty: 0, face: 0, owner: null },
      playerInput: { qty: 1, face: 2 },
      logs: ["Sit down. Don't look away."],
      dealerHandcuffed: false,
      shooter: null,
      target: null,
      activeItem: null,
      msgPopup: '',
      paused: false,
      turns: 0,
      leaderboard: [],
      leaderboardLoading: true,
      leaderboardError: '',
      leaderboardPage: 1,
      authUser: window.__AUTH_USER__ || null,
      codenameInput: '',
      codenameError: '',
      codenameSaving: false,
      awaitingCodename: false,
      finalSummary: null,
      bidPanelPos: { x: window.innerWidth / 2 - 160, y: window.innerHeight / 2 - 150 },
    };
    this.msgTimer = null;
    this.flowTimer = null;
    this.timeoutHandles = new Set();
    this.dragState = null;
    this.shotResolutionTimer = null;
    this.leaderboardApi = new LeaderboardApi();
  }

  init() {
    this.injectHeadAssets();
    this.bindGlobalEvents();
    if (sceneRoot) {
      gameRenderer.init(sceneRoot);
    }
    this.loadLeaderboard();
    this.restorePendingScoreAfterAuth();
    this.render();
  }

  injectHeadAssets() {
    if (!document.querySelector('[data-unicons]')) {
      const uniconsLink = document.createElement('link');
      uniconsLink.rel = 'stylesheet';
      uniconsLink.href = 'https://unicons.iconscout.com/release/v4.0.8/css/line.css';
      uniconsLink.dataset.unicons = 'true';
      document.head.appendChild(uniconsLink);
    }
  }

  bindGlobalEvents() {
    window.addEventListener('keydown', (event) => {
      if (event.key !== 'Escape') {
        return;
      }
      if (this.state.gameState === 'START' || this.state.gameState === 'GAME_OVER') {
        return;
      }
      event.preventDefault();
      if (this.state.paused) {
        this.resumeGame();
      } else {
        this.pauseGame();
      }
    });
  }

  maxBidQuantity() {
    return this.state.player.diceCount + this.state.dealer.diceCount;
  }

  setState(updater) {
    const nextState = typeof updater === 'function' ? updater(this.state) : { ...this.state, ...updater };
    this.state = nextState;
    this.render();
    this.runStateEffects();
  }

  async loadLeaderboard() {
    this.setState((state) => ({
      ...state,
      leaderboardLoading: true,
      leaderboardError: '',
      leaderboardPage: 1,
    }));
    try {
      const data = await this.leaderboardApi.list(20);
      this.setState((state) => ({
        ...state,
        leaderboard: data.items || [],
        leaderboardLoading: false,
        leaderboardError: '',
      }));
    } catch (error) {
      this.setState((state) => ({
        ...state,
        leaderboardLoading: false,
        leaderboardError: error.message || 'Unable to load leaderboard.',
      }));
    }
  }

  schedule(callback, delay) {
    const handle = setTimeout(() => {
      this.timeoutHandles.delete(handle);
      callback();
    }, delay);
    this.timeoutHandles.add(handle);
    return handle;
  }

  clearScheduled() {
    this.timeoutHandles.forEach((handle) => clearTimeout(handle));
    this.timeoutHandles.clear();
    clearTimeout(this.shotResolutionTimer);
    this.shotResolutionTimer = null;
  }

  addLog(message) {
    this.setState((state) => ({ ...state, logs: [...state.logs, message] }));
  }

  setLeaderboardPage(page) {
    const totalPages = Math.max(1, Math.ceil(this.state.leaderboard.length / LEADERBOARD_PAGE_SIZE));
    const nextPage = Math.min(totalPages, Math.max(1, page));
    this.setState((state) => ({
      ...state,
      leaderboardPage: nextPage,
    }));
  }

  showMsg(message) {
    clearTimeout(this.msgTimer);
    this.setState((state) => ({ ...state, msgPopup: message }));
    this.msgTimer = setTimeout(() => {
      this.setState((state) => ({ ...state, msgPopup: '' }));
    }, 2500);
  }

  randomDie() {
    return Math.floor(Math.random() * 6) + 1;
  }

  shuffle(list) {
    return [...list].sort(() => Math.random() - 0.5);
  }

  isValidBid(qty, face) {
    if (qty > this.maxBidQuantity()) {
      return false;
    }
    if (this.state.bid.qty === 0) {
      return qty >= 1 && face >= 1 && face <= 6;
    }
    if (qty > this.state.bid.qty) {
      return face >= 1 && face <= 6;
    }
    if (qty === this.state.bid.qty) {
      return face > this.state.bid.face && face <= 6;
    }
    return false;
  }

  countBidMatches(face) {
    const allDice = [...this.state.player.dice, ...this.state.dealer.dice];
    if (face === 1) {
      return allDice.filter((die) => die === 1).length;
    }
    return allDice.filter((die) => die === face || die === 1).length;
  }

  startGame() {
    this.clearScheduled();
    if (sfx.ctx.state === 'suspended') {
      sfx.ctx.resume();
    }
    this.setState((state) => ({
      ...state,
      ...createInitialState(),
      gameState: 'RELOAD',
      player: createFighterState(),
      dealer: createFighterState(),
      logs: [`The contract is sealed. ${state.aiDifficulty === 'HARD' ? 'Hard' : 'Normal'} dealer sits across from you.`],
      shooter: null,
      target: null,
      activeItem: null,
      paused: false,
      turns: 0,
      codenameInput: '',
      codenameError: '',
      codenameSaving: false,
      awaitingCodename: false,
      finalSummary: null,
      bid: { qty: 0, face: 0, owner: null },
      playerInput: { qty: 1, face: 2 },
      bidPanelPos: { x: window.innerWidth / 2 - 160, y: window.innerHeight / 2 - 150 },
    }));
    gameRenderer.resetCamera();
    this.startReloadPhase();
  }

  startReloadPhase() {
    if (this.state.paused) {
      return;
    }
    const liveCount = Math.floor(Math.random() * (CYLINDER_CAPACITY - 1)) + 1;
    const blankCount = CYLINDER_CAPACITY - liveCount;
    const cylinder = this.shuffle(Array(liveCount).fill('LIVE').concat(Array(blankCount).fill('BLANK')));

    const playerItems = [...this.state.player.items];
    const dealerItems = [...this.state.dealer.items];
    const numItems = Math.floor(Math.random() * 2) + 1;
    for (let i = 0; i < numItems; i += 1) {
      if (playerItems.length < 8) {
        playerItems.push(ITEM_TYPES[Math.floor(Math.random() * ITEM_TYPES.length)]);
      }
      if (dealerItems.length < 8) {
        dealerItems.push(ITEM_TYPES[Math.floor(Math.random() * ITEM_TYPES.length)]);
      }
    }

    this.setState((state) => ({
      ...state,
      gameState: 'RELOAD',
      dealerHandcuffed: false,
      sawedOff: false,
      shooter: null,
      target: null,
      cylinder,
      chamberIndex: 0,
      gunStats: { live: liveCount, blank: blankCount },
      player: { ...state.player, items: playerItems },
      dealer: { ...state.dealer, items: dealerItems },
    }));
    this.addLog('--- RELOADING ---');
    this.addLog(`Dealer inserts ${liveCount} LIVE, ${blankCount} BLANK.`);
    gameRenderer.playReloadAnimation(() => this.rollDice());
  }

  rollDice() {
    if (this.state.paused) {
      return;
    }
    const playerDice = Array.from({ length: this.state.player.diceCount }, () => this.randomDie()).sort((a, b) => a - b);
    const dealerDice = Array.from({ length: this.state.dealer.diceCount }, () => this.randomDie()).sort((a, b) => a - b);
    this.setState((state) => ({
      ...state,
      gameState: 'ROLL',
      shooter: null,
      target: null,
      bid: { qty: 0, face: 0, owner: null },
      player: { ...state.player, dice: playerDice },
      dealer: { ...state.dealer, dice: dealerDice },
    }));
    this.addLog('Dice are rolled.');
    gameRenderer.playDiceRoll(playerDice, dealerDice);
    this.schedule(() => {
      this.setState((state) => ({ ...state, gameState: 'PLAYER_TURN', playerInput: { qty: 1, face: 2 } }));
    }, 2000);
  }

  calculateScore(outcome) {
    const base = this.state.player.hp * 250 + this.state.player.diceCount * 100 + this.state.turns * 10;
    const outcomeBonus = outcome === 'WIN' ? 1000 : 0;
    const difficultyBonus = this.state.aiDifficulty === 'HARD' ? 400 : 0;
    return Math.max(0, base + outcomeBonus + difficultyBonus);
  }

  buildFinalSummary(outcome) {
    return {
      outcome,
      score: this.calculateScore(outcome),
      turns: this.state.turns,
      difficulty: this.state.aiDifficulty,
      player_hp: this.state.player.hp,
      dealer_hp: this.state.dealer.hp,
    };
  }

  finishGame(outcome) {
    this.clearScheduled();
    clearTimeout(this.flowTimer);
    const finalSummary = this.buildFinalSummary(outcome);
    this.savePendingScore(finalSummary);
    this.setState((state) => ({
      ...state,
      gameState: 'GAME_OVER',
      paused: false,
      awaitingCodename: true,
      finalSummary,
      codenameError: '',
      codenameSaving: false,
    }));
  }

  submitBid() {
    if (this.state.paused) {
      return;
    }
    const { qty, face } = this.state.playerInput;
    if (!this.isValidBid(qty, face)) {
      return;
    }
    this.setState((state) => ({
      ...state,
      bid: { qty, face, owner: 'PLAYER' },
      gameState: 'DEALER_TURN',
      turns: state.turns + 1,
    }));
    this.addLog(`YOU bid: ${qty}x [${face}].`);
    gameRenderer.playRaise();
  }

  callLiar(caller) {
    if (this.state.paused) {
      return;
    }
    const totalCount = this.countBidMatches(this.state.bid.face);
    const bidWasTrue = totalCount >= this.state.bid.qty;
    const winner = bidWasTrue ? this.state.bid.owner : caller;
    this.setState((state) => ({ ...state, gameState: 'REVEAL' }));
    this.addLog(`${caller === 'PLAYER' ? 'YOU' : 'DEALER'} called LIAR!`);
    gameRenderer.playLiar();
    gameRenderer.revealDealerDice(this.state.dealer.dice);
    this.schedule(() => {
      this.addLog(`Total [${this.state.bid.face}] on table${this.state.bid.face === 1 ? '' : ' (ones wild)'}: ${totalCount}.`);
      this.addLog(`Bid was ${bidWasTrue ? 'TRUE' : 'FALSE'}. ${winner} controls the gun.`);
      this.setState((state) => ({ ...state, shooter: winner, target: null }));
      this.schedule(() => {
        this.setState((state) => ({ ...state, gameState: 'AIM_SELECT' }));
      }, 2500);
    }, 1800);
  }

  confirmTarget(target) {
    if (this.state.paused) {
      return;
    }
    this.setState((state) => ({ ...state, target }));
    this.addLog(`${this.state.shooter === 'PLAYER' ? 'YOU' : 'DEALER'} aim at ${target}.`);
    gameRenderer.aimAtTarget(target === 'PLAYER', () => {
      this.setState((state) => ({ ...state, gameState: 'SHOOT' }));
    });
  }

  pullTrigger() {
    if (this.state.paused) {
      return;
    }
    const isLive = this.state.cylinder[this.state.chamberIndex] === 'LIVE';
    const targetIsPlayer = this.state.target === 'PLAYER';
    const selfInflictedBlank = !isLive && this.state.shooter === this.state.target;
    const damage = isLive && this.state.sawedOff ? 2 : isLive ? 1 : 0;
    let shotResolved = false;

    this.setState((state) => ({ ...state, gameState: 'SHOOTING_ANIMATION' }));
    const resolveShot = () => {
      if (shotResolved) {
        return;
      }
      shotResolved = true;
      clearTimeout(this.shotResolutionTimer);
      this.shotResolutionTimer = null;

      if (isLive) {
        this.addLog(`BANG. It was a LIVE round. (${damage} Damage)`);
        this.setState((state) => {
          const targetKey = targetIsPlayer ? 'player' : 'dealer';
          const target = state[targetKey];
          const nextHp = Math.max(0, target.hp - damage);
          const nextDiceCount = Math.max(0, target.diceCount - damage);
          return {
            ...state,
            [targetKey]: {
              ...target,
              hp: nextHp,
              diceCount: nextDiceCount,
              dice: target.dice.slice(0, nextDiceCount),
            },
            sawedOff: false,
          };
        });
      } else {
        this.addLog('Click. Just a BLANK.');
        if (selfInflictedBlank) {
          this.addLog(`${this.state.shooter === 'PLAYER' ? 'YOU' : 'DEALER'} keep control of gun.`);
        }
        this.setState((state) => ({ ...state, sawedOff: false }));
      }

      this.schedule(() => {
        if (this.state.player.hp <= 0 || this.state.dealer.hp <= 0) {
          this.finishGame(this.state.player.hp > 0 ? 'WIN' : 'LOSS');
          return;
        }

        if (isLive) {
          this.addLog('Live hit. Cylinder resets.');
          this.schedule(() => this.startReloadPhase(), 1400);
          return;
        }

        const nextIndex = this.state.chamberIndex + 1;
        this.setState((state) => ({ ...state, chamberIndex: nextIndex }));
        if (nextIndex >= CYLINDER_CAPACITY) {
          this.addLog('Cylinder is empty.');
          this.schedule(() => this.startReloadPhase(), 1400);
        } else if (selfInflictedBlank) {
          this.setState((state) => ({ ...state, target: null, gameState: 'AIM_SELECT' }));
        } else {
          this.rollDice();
        }
      }, 1400);
    };

    this.shotResolutionTimer = setTimeout(resolveShot, 5500);
    gameRenderer.playShoot(targetIsPlayer, isLive, resolveShot);
  }

  handleItemUse(index) {
    if (this.state.paused) {
      return;
    }
    if (this.state.gameState !== 'PLAYER_TURN' || this.state.activeItem) {
      return;
    }
    const item = this.state.player.items[index];
    if (!item) {
      return;
    }

    if (item === 'CIGARETTES' && this.state.player.hp === MAX_HEALTH) {
      this.showMsg('Health is already full.');
      return;
    }
    if (item === 'BEER' && this.state.chamberIndex >= CYLINDER_CAPACITY) {
      this.showMsg('Chamber is empty.');
      return;
    }
    if (item === 'HANDSAW' && this.state.sawedOff) {
      this.showMsg('Barrel is already sawed off.');
      return;
    }

    this.setState((state) => {
      const items = [...state.player.items];
      items.splice(index, 1);
      return { ...state, player: { ...state.player, items } };
    });
    this.addLog(`Used ${item.replaceAll('_', ' ')}.`);

    switch (item) {
      case 'MAGNIFYING_GLASS':
        this.showMsg("One of the dealer's dice is revealed to you.");
        this.addLog(`[GLIMPSE]: DEALER holds a [${this.state.dealer.dice[0]}].`);
        break;
      case 'CIGARETTES':
        this.setState((state) => ({
          ...state,
          player: { ...state.player, hp: Math.min(MAX_HEALTH, state.player.hp + 1) },
        }));
        break;
      case 'HANDCUFFS':
        this.setState((state) => ({ ...state, dealerHandcuffed: true }));
        this.showMsg('Dealer is cuffed. Must raise quantity.');
        break;
      case 'LOADED_DIE':
        this.setState((state) => ({ ...state, activeItem: 'LOADED_DIE' }));
        this.showMsg('Select a die in your UI to change it to a 6.');
        break;
      case 'BURNER_PHONE':
        this.addLog(`[TEXT]: "Next chamber is ${this.state.cylinder[this.state.chamberIndex] === 'LIVE' ? 'LIVE' : 'BLANK'}."`);
        this.showMsg('You check the burner phone.');
        break;
      case 'BEER': {
        const shell = this.state.cylinder[this.state.chamberIndex];
        const nextIndex = this.state.chamberIndex + 1;
        this.addLog(`Ejected a ${shell} shell safely.`);
        this.showMsg('Popped open a beer. Chamber racked.');
        this.setState((state) => ({ ...state, chamberIndex: nextIndex }));
        if (nextIndex >= CYLINDER_CAPACITY) {
          this.schedule(() => this.startReloadPhase(), 1200);
        }
        break;
      }
      case 'HANDSAW':
        this.setState((state) => ({ ...state, sawedOff: true }));
        this.addLog('The shotgun barrel was sawed off.');
        this.showMsg('Next shot deals double damage.');
        break;
      default:
        break;
    }
  }

  handleDieClick(index) {
    if (this.state.paused) {
      return;
    }
    if (this.state.activeItem !== 'LOADED_DIE') {
      return;
    }
    const nextState = applyLoadedDie(this.state, index);
    nextState.player.dice = [...nextState.player.dice].sort((a, b) => a - b);
    nextState.activeItem = null;
    this.state = nextState;
    this.addLog('YOU slid a loaded die onto the table.');
    gameRenderer.playDiceRoll(this.state.player.dice, this.state.dealer.dice);
    this.render();
    this.runStateEffects();
  }

  handleDevAction(action) {
    if (!this.state.devMode) {
      return;
    }

    if (action === 'next-step') {
      this.advanceDevStep();
      return;
    }
    if (action === 'win-now') {
      this.finishGame('WIN');
      return;
    }
    if (action === 'lose-now') {
      this.finishGame('LOSS');
      return;
    }

    const patch = buildDevPatch(this.state, action);
    this.setState((state) => ({ ...state, ...patch }));
    this.addLog(`[DEV] ${action.replaceAll('-', ' ')}.`);
  }

  advanceDevStep() {
    clearTimeout(this.flowTimer);
    if (this.state.gameState === 'START') {
      this.startGame();
      return;
    }
    if (this.state.gameState === 'RELOAD') {
      this.rollDice();
      return;
    }
    if (this.state.gameState === 'ROLL') {
      this.setState((state) => ({ ...state, gameState: 'PLAYER_TURN' }));
      return;
    }
    if (this.state.gameState === 'DEALER_TURN') {
      this.executeDealerTurn();
      return;
    }
    if (this.state.gameState === 'AIM_SELECT' && this.state.shooter === 'DEALER' && !this.state.target) {
      this.confirmTarget(this.chooseDealerTarget());
      return;
    }
    if (this.state.gameState === 'SHOOT' && this.state.shooter === 'DEALER') {
      this.pullTrigger();
      return;
    }
    if (this.state.gameState === 'GAME_OVER') {
      this.backToTitle();
      return;
    }
    this.showMsg(`No dev skip for ${this.state.gameState}.`);
  }

  evaluateDealerBid(counts, qty, face) {
    const knownMatches = face === 1 ? counts[1] : counts[face] + counts[1];
    const baseExpected = knownMatches + this.state.player.diceCount * (face === 1 ? 1 / 6 : 1 / 3);
    const chamber = this.state.cylinder.slice(this.state.chamberIndex);
    const blanksLeft = chamber.filter((shell) => shell === 'BLANK').length;
    const livesLeft = chamber.length - blanksLeft;
    const pressure = Math.max(0, (2 - this.state.dealer.hp) * 0.55) + Math.max(0, (2 - this.state.dealer.diceCount) * 0.25);
    const aggression = Math.max(0, (2 - this.state.player.hp) * 0.4) + Math.max(0, (2 - this.state.player.diceCount) * 0.2);
    const shellFear = chamber.length > 0 ? (livesLeft / chamber.length) * 0.35 : 0;
    const noise = this.state.aiDifficulty === 'NORMAL' ? (Math.random() - 0.5) * (0.9 + this.state.player.diceCount * 0.12) : (Math.random() - 0.5) * 0.18;
    const expectedTotal = baseExpected + noise;
    const slack = expectedTotal - qty;
    const certainty = baseExpected / Math.max(1, qty);
    const score = slack * 2.2 + knownMatches * 0.9 + certainty * 1.1 + aggression - pressure - shellFear - (face === 1 ? 0.2 : 0);
    return { slack, score, impossible: qty > knownMatches + this.state.player.diceCount };
  }

  executeDealerTurn() {
    const counts = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0, 6: 0 };
    this.state.dealer.dice.forEach((die) => {
      counts[die] += 1;
    });

    const options = [];
    for (let qty = 1; qty <= this.maxBidQuantity(); qty += 1) {
      for (let face = 1; face <= 6; face += 1) {
        if (!this.isValidBid(qty, face)) {
          continue;
        }
        if (this.state.dealerHandcuffed && this.state.bid.qty > 0 && qty <= this.state.bid.qty) {
          continue;
        }
        options.push({ qty, face, ...this.evaluateDealerBid(counts, qty, face) });
      }
    }

    options.sort((a, b) => b.score - a.score);
    const currentEval = this.state.bid.qty > 0 ? this.evaluateDealerBid(counts, this.state.bid.qty, this.state.bid.face) : null;
    const bestBid = options[0];
    if (this.state.bid.qty > 0 && currentEval) {
      const callScore = (currentEval.impossible ? 3.2 : 0) + (-currentEval.slack * 2.4) + (this.state.dealerHandcuffed ? 0.5 : 0);
      const bestRaiseScore = bestBid ? bestBid.score : -999;
      const threshold = this.state.aiDifficulty === 'HARD' ? 0.15 : 0.95;
      if (!bestBid || callScore > bestRaiseScore + threshold) {
        this.callLiar('DEALER');
        return;
      }
    }

    if (!bestBid) {
      this.callLiar('DEALER');
      return;
    }

    let suggestQty = bestBid.qty;
    let suggestFace = bestBid.face + 1;
    if (suggestFace > 6) {
      suggestFace = 1;
      suggestQty = Math.min(this.maxBidQuantity(), bestBid.qty + 1);
    }

    this.setState((state) => ({
      ...state,
      bid: { qty: bestBid.qty, face: bestBid.face, owner: 'DEALER' },
      dealerHandcuffed: false,
      gameState: 'PLAYER_TURN',
      turns: state.turns + 1,
      playerInput: { qty: suggestQty, face: suggestFace },
    }));
    this.addLog(`DEALER bids: ${bestBid.qty}x [${bestBid.face}].`);
    gameRenderer.playRaise();
  }

  chooseDealerTarget() {
    const chamber = this.state.cylinder.slice(this.state.chamberIndex);
    const totalLeft = chamber.length || CYLINDER_CAPACITY;
    const blanksLeft = chamber.filter((shell) => shell === 'BLANK').length;
    const livesLeft = chamber.filter((shell) => shell === 'LIVE').length;
    const blankRate = blanksLeft / totalLeft;
    const liveRate = livesLeft / totalLeft;
    const selfScore = blankRate * 1.8 - liveRate * (2.3 + (this.state.sawedOff ? 0.9 : 0));
    const playerScore = liveRate * (2.4 + (this.state.sawedOff ? 0.8 : 0)) - blankRate * 0.65;
    const normalBias = this.state.aiDifficulty === 'NORMAL' ? 0.45 + (Math.random() - 0.5) * 1.6 : 0;
    return playerScore + normalBias >= selfScore ? 'PLAYER' : 'DEALER';
  }

  bindEvents() {
    uiRoot.querySelectorAll('[data-action]').forEach((node) => {
      node.addEventListener('click', (event) => {
        const { action } = event.currentTarget.dataset;
        if (action === 'start-game') this.startGame();
        if (action === 'set-difficulty') this.setState((state) => ({ ...state, aiDifficulty: event.currentTarget.dataset.value }));
        if (action === 'pause-set-difficulty') this.setState((state) => ({ ...state, aiDifficulty: event.currentTarget.dataset.value }));
        if (action === 'toggle-dev') this.setState((state) => ({ ...state, devMode: !state.devMode }));
        if (action === 'leaderboard-prev') this.setLeaderboardPage(this.state.leaderboardPage - 1);
        if (action === 'leaderboard-next') this.setLeaderboardPage(this.state.leaderboardPage + 1);
        if (action === 'pause-game') this.pauseGame();
        if (action === 'resume-game') this.resumeGame();
        if (action === 'restart-game') this.startGame();
        if (action === 'back-to-title') this.backToTitle();
        if (action === 'submit-codename') this.submitCodename();
        if (action === 'auth-login') this.goToAuth('/login.php');
        if (action === 'auth-register') this.goToAuth('/register.php');
        if (action === 'dev-action') this.handleDevAction(event.currentTarget.dataset.devAction);
        if (action === 'adjust-qty') {
          const delta = Number(event.currentTarget.dataset.delta);
          this.setState((state) => ({
            ...state,
            playerInput: {
              ...state.playerInput,
              qty: Math.max(1, Math.min(this.maxBidQuantity(), state.playerInput.qty + delta)),
            },
          }));
        }
        if (action === 'adjust-face') {
          const delta = Number(event.currentTarget.dataset.delta);
          this.setState((state) => ({
            ...state,
            playerInput: {
              ...state.playerInput,
              face: Math.max(1, Math.min(6, state.playerInput.face + delta)),
            },
          }));
        }
        if (action === 'submit-bid') this.submitBid();
        if (action === 'call-liar') this.callLiar('PLAYER');
        if (action === 'confirm-target') this.confirmTarget(event.currentTarget.dataset.target);
        if (action === 'pull-trigger') this.pullTrigger();
        if (action === 'use-item') this.handleItemUse(Number(event.currentTarget.dataset.index));
        if (action === 'select-die') this.handleDieClick(Number(event.currentTarget.dataset.index));
      });
    });

    const codenameInput = uiRoot.querySelector('[data-action="codename-input"]');
    if (codenameInput) {
      codenameInput.addEventListener('input', (event) => {
        this.updateCodename(event.currentTarget.value);
      });
    }

    const handle = uiRoot.querySelector('[data-role="drag-handle"]');
    if (handle) {
      handle.addEventListener('pointerdown', (event) => {
        this.dragState = {
          startX: event.clientX,
          startY: event.clientY,
          initX: this.state.bidPanelPos.x,
          initY: this.state.bidPanelPos.y,
        };
        handle.setPointerCapture(event.pointerId);
      });
      handle.addEventListener('pointermove', (event) => {
        if (!this.dragState) {
          return;
        }
        this.setState((state) => ({
          ...state,
          bidPanelPos: {
            x: this.dragState.initX + (event.clientX - this.dragState.startX),
            y: this.dragState.initY + (event.clientY - this.dragState.startY),
          },
        }));
      });
      const endDrag = () => {
        this.dragState = null;
      };
      handle.addEventListener('pointerup', endDrag);
      handle.addEventListener('pointercancel', endDrag);
    }
  }

  runStateEffects() {
    gameRenderer.setDealerQuestionMarksVisible(!this.state.devMode && this.state.gameState !== 'REVEAL', this.state.dealer.diceCount);
    clearTimeout(this.flowTimer);
    if (this.state.paused) {
      return;
    }
    if (this.state.gameState === 'DEALER_TURN') {
      this.flowTimer = setTimeout(() => this.executeDealerTurn(), 1600);
    }
    if (this.state.gameState === 'AIM_SELECT' && this.state.shooter === 'DEALER' && !this.state.target) {
      this.flowTimer = setTimeout(() => this.confirmTarget(this.chooseDealerTarget()), 1400);
    }
    if (this.state.gameState === 'SHOOT' && this.state.shooter === 'DEALER') {
      this.flowTimer = setTimeout(() => this.pullTrigger(), 2000);
    }
  }

  pauseGame() {
    if (this.state.gameState === 'START' || this.state.gameState === 'GAME_OVER' || this.state.paused) {
      return;
    }
    clearTimeout(this.flowTimer);
    this.clearScheduled();
    this.setState((state) => ({ ...state, paused: true }));
  }

  resumeGame() {
    if (!this.state.paused) {
      return;
    }
    this.setState((state) => ({ ...state, paused: false }));
  }

  backToTitle() {
    this.clearScheduled();
    clearTimeout(this.flowTimer);
    this.setState((currentState) => ({
      ...createInitialState(),
      gameState: 'START',
      aiDifficulty: currentState.aiDifficulty,
      devMode: currentState.devMode,
      bid: { qty: 0, face: 0, owner: null },
      playerInput: { qty: 1, face: 2 },
      logs: ["Sit down. Don't look away."],
      dealerHandcuffed: false,
      shooter: null,
      target: null,
      activeItem: null,
      msgPopup: '',
      paused: false,
      turns: 0,
      leaderboard: currentState.leaderboard,
      leaderboardLoading: currentState.leaderboardLoading,
      leaderboardError: currentState.leaderboardError,
      leaderboardPage: 1,
      authUser: currentState.authUser,
      codenameInput: '',
      codenameError: '',
      codenameSaving: false,
      awaitingCodename: false,
      finalSummary: null,
      bidPanelPos: { x: window.innerWidth / 2 - 160, y: window.innerHeight / 2 - 150 },
    }));
    gameRenderer.resetCamera();
    this.clearPendingScore();
    this.loadLeaderboard();
  }

  updateCodename(value) {
    const codename = value.toUpperCase().replace(/[^A-Z0-9_-]/g, '').slice(0, 16);
    this.setState((state) => ({ ...state, codenameInput: codename, codenameError: '' }));
    if (this.state.finalSummary) {
      this.savePendingScore(this.state.finalSummary, codename);
    }
  }

  async submitCodename() {
    if (this.state.codenameSaving || !this.state.finalSummary) {
      return;
    }

    if (!this.state.authUser) {
      this.savePendingScore(this.state.finalSummary);
      this.setState((state) => ({ ...state, codenameError: 'Login or register first, then save this score.' }));
      return;
    }

    const codename = this.state.codenameInput.trim().toUpperCase();
    if (!codename) {
      this.setState((state) => ({ ...state, codenameError: 'Codename required.' }));
      return;
    }

    this.setState((state) => ({ ...state, codenameSaving: true, codenameError: '' }));

    try {
      await this.leaderboardApi.create({
        codename,
        score: this.state.finalSummary.score,
        outcome: this.state.finalSummary.outcome,
        difficulty: this.state.finalSummary.difficulty,
        turns: this.state.finalSummary.turns,
        player_hp: this.state.finalSummary.player_hp,
        dealer_hp: this.state.finalSummary.dealer_hp,
      });

      this.setState((state) => ({
        ...state,
        codenameSaving: false,
        awaitingCodename: false,
        codenameInput: '',
        codenameError: '',
      }));
      this.clearPendingScore();
      this.backToTitle();
    } catch (error) {
      this.setState((state) => ({
        ...state,
        codenameSaving: false,
        codenameError: error.message || 'Unable to save leaderboard entry.',
      }));
    }
  }

  savePendingScore(finalSummary, codename = this.state.codenameInput) {
    const payload = {
      finalSummary,
      codename,
      savedAt: Date.now(),
    };
    localStorage.setItem(PENDING_BROWSER_SCORE_KEY, JSON.stringify(payload));
  }

  clearPendingScore() {
    localStorage.removeItem(PENDING_BROWSER_SCORE_KEY);
  }

  restorePendingScoreAfterAuth() {
    if (!this.state.authUser) {
      return;
    }

    const raw = localStorage.getItem(PENDING_BROWSER_SCORE_KEY);
    if (!raw) {
      return;
    }

    try {
      const pending = JSON.parse(raw);
      if (!pending?.finalSummary) {
        return;
      }

      const fallbackCodename = String(this.state.authUser.username || '')
        .toUpperCase()
        .replace(/[^A-Z0-9_-]/g, '')
        .slice(0, 16);

      this.setState((state) => ({
        ...state,
        gameState: 'GAME_OVER',
        paused: false,
        awaitingCodename: true,
        finalSummary: pending.finalSummary,
        codenameInput: pending.codename || fallbackCodename,
        codenameError: '',
        codenameSaving: false,
      }));
    } catch {
      this.clearPendingScore();
    }
  }

  goToAuth(path) {
    if (this.state.finalSummary) {
      this.savePendingScore(this.state.finalSummary);
    }

    const returnTo = encodeURIComponent('/browser-game.php');
    window.location.href = `${path}?return=${returnTo}`;
  }

  render() {
    if (!uiRoot) {
      return;
    }
    document.body.classList.toggle(
      'show-back-to-webpage',
      this.state.gameState === 'START' || this.state.paused
    );
    renderApp(uiRoot, this.state);
    this.bindEvents();
  }
}

new GameApp().init();
