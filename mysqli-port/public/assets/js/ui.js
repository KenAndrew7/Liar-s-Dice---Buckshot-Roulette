const {
  CYLINDER_CAPACITY = 6,
  ITEM_DETAILS = {},
  MAX_HEALTH = 5,
} = window.__GAME_CONFIG__ || {};

const LEADERBOARD_PAGE_SIZE = 5;

function fillTemplate(id, replacements = {}) {
  const template = document.getElementById(id);
  if (!template) {
    return '';
  }

  return Object.entries(replacements).reduce((html, [key, value]) => {
    const pattern = new RegExp(`\\{\\{${key}\\}\\}`, 'g');
    return html.replace(pattern, value);
  }, template.innerHTML);
}

function renderTemplateList(templateId, items) {
  return items.join('');
}

function escapeHtml(value) {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#039;');
}

function dieFaceMarkup(value, mini = false) {
  return fillTemplate('php-template-die-face', {
    DIE_CLASS: mini ? 'pip-die mini' : 'pip-die',
    FACE_VALUE: value,
  });
}

function hpMarkup(hp) {
  return Array.from({ length: MAX_HEALTH }, (_, index) => fillTemplate('php-template-hp-bar', {
    HP_CLASS: index < hp ? 'hp-bar active' : 'hp-bar',
  })).join('');
}

function cylinderMarkup(state) {
  return renderTemplateList('php-template-cylinder-shell', Array.from({ length: CYLINDER_CAPACITY }, (_, index) => fillTemplate('php-template-cylinder-shell', {
    SHELL_CLASS: index < state.chamberIndex ? 'cylinder-shell spent' : 'cylinder-shell live',
  })));
}

function itemMarkup(state) {
  return state.player.items.map((itemKey, index) => {
    const item = ITEM_DETAILS[itemKey];
    return fillTemplate('php-template-item-card', {
      ITEM_BORDER: item.border,
      ITEM_INDEX: index,
      ITEM_DISABLED: state.gameState !== 'PLAYER_TURN' || state.activeItem ? 'disabled' : '',
      ITEM_ICON: item.iconClass,
      ITEM_COLOR: item.color,
      ITEM_NAME: item.name,
      ITEM_DESC: item.desc,
    });
  }).join('');
}

function playerDiceMarkup(state) {
  return state.player.dice.map((value, index) => fillTemplate('php-template-player-die', {
    PLAYER_DIE_CLASS: state.activeItem === 'LOADED_DIE' ? 'player-die selectable' : 'player-die',
    DIE_INDEX: index,
    DIE_FACE: fillTemplate('php-template-die-face', {
      DIE_CLASS: 'pip-die',
      FACE_VALUE: value,
    }),
  })).join('');
}

function bidPanelMarkup(state) {
  if (!['PLAYER_TURN', 'DEALER_TURN', 'AIM_SELECT'].includes(state.gameState)) {
    return '';
  }

  const style = `left:${state.bidPanelPos.x}px;top:${state.bidPanelPos.y}px;`;

  if (state.gameState === 'AIM_SELECT') {
    if (state.shooter === 'PLAYER') {
      return `
        <div class="bid-panel" style="${style}">
          <div class="panel-handle" data-role="drag-handle">&#8942;</div>
          <div class="panel-body">
            <div class="panel-caption">CHOOSE TARGET</div>
            <p class="helper-copy">YOU WON BID. PICK WHERE BARREL POINTS.</p>
            <div class="button-row">
              <button data-action="confirm-target" data-target="PLAYER">POINT AT YOU</button>
              <button class="primary" data-action="confirm-target" data-target="DEALER">POINT AT DEALER</button>
            </div>
          </div>
        </div>
      `;
    }

    return `
      <div class="bid-panel" style="${style}">
        <div class="panel-handle" data-role="drag-handle">&#8942;</div>
        <div class="panel-body waiting-copy">DEALER CHOOSING TARGET...</div>
      </div>
    `;
  }

  if (state.gameState === 'PLAYER_TURN') {
    return `
      <div class="bid-panel" style="${style}">
        <div class="panel-handle" data-role="drag-handle">&#8942;</div>
        <div class="panel-body">
          <div class="panel-caption">YOUR NEXT BID</div>
          <div class="bid-grid">
            <div class="bid-card">
              <span>QUANTITY</span>
              <div class="stepper">
                <button data-action="adjust-qty" data-delta="-1">-</button>
                <strong>${state.playerInput.qty}</strong>
                <button data-action="adjust-qty" data-delta="1">+</button>
              </div>
            </div>
            <div class="bid-card">
              <span>FACE VALUE</span>
              <div class="stepper">
                <button data-action="adjust-face" data-delta="-1">-</button>
                <div class="face-value-display">${dieFaceMarkup(state.playerInput.face)}</div>
                <button data-action="adjust-face" data-delta="1">+</button>
              </div>
            </div>
          </div>
          <div class="button-row">
            <button class="primary" data-action="submit-bid">RAISE</button>
            <button data-action="call-liar" ${state.bid.qty === 0 ? 'disabled' : ''}>LIAR</button>
          </div>
        </div>
      </div>
    `;
  }

  return `
    <div class="bid-panel" style="${style}">
      <div class="panel-handle" data-role="drag-handle">&#8942;</div>
      <div class="panel-body waiting-copy">AWAITING DEALER...</div>
    </div>
  `;
}

function statusMarkup(state) {
  if (state.gameState === 'RELOAD' || state.gameState === 'ROLL' || state.gameState === 'REVEAL') {
    const label = state.gameState === 'RELOAD' ? 'CHAMBERING...' : state.gameState === 'ROLL' ? 'ROLLING...' : 'JUDGEMENT...';
    return fillTemplate('php-template-status-banner', { STATUS_TEXT: label });
  }

  if (state.gameState === 'SHOOT') {
    return fillTemplate('php-template-shoot-panel', {
      SHOOT_TITLE: state.shooter === 'PLAYER' ? 'YOU HOLD THE GUN' : 'DEALER HOLDS THE GUN',
      SHOOT_TARGET: state.target === 'PLAYER' ? 'BARREL ON YOU' : 'BARREL ON DEALER',
      SAWED_TEXT: state.sawedOff ? '<em>SAWED OFF - 2 DMG</em>' : '',
      SHOOT_ACTION: state.shooter === 'PLAYER'
        ? '<button class="primary danger" data-action="pull-trigger">PULL TRIGGER</button>'
        : '<div class="awaiting">AWAITING SHOT...</div>',
    });
  }

  return '';
}

function devMarkup(state) {
  if (!state.devMode) {
    return '';
  }

  return fillTemplate('php-template-dev-panel', {
    DEV_DIFFICULTY: state.aiDifficulty.toLowerCase(),
    DEV_DEALER_HP: state.dealer.hp,
    DEV_DEALER_DICE: state.dealer.dice.join(', ') || 'none',
    DEV_PLAYER_DICE: state.player.dice.join(', ') || 'none',
    DEV_BID: state.bid.qty > 0 ? `${state.bid.qty} x ${state.bid.face} (${state.bid.owner})` : 'none',
    DEV_GUN: state.cylinder.join(', ') || 'empty',
    DEV_CHAMBER_INDEX: state.chamberIndex,
    DEV_STATE: state.gameState,
    DEV_ACTIONS: [
      ['next-step', 'NEXT'],
      ['force-live', 'LIVE'],
      ['force-blank', 'BLANK'],
      ['give-items', 'ITEMS'],
      ['dealer-critical', 'DEALER 1HP'],
      ['player-critical', 'YOU 1HP'],
      ['heal-player', 'HEAL'],
      ['win-now', 'WIN'],
      ['lose-now', 'LOSE'],
    ].map(([action, label]) => `<button data-action="dev-action" data-dev-action="${action}">${label}</button>`).join(''),
  });
}

function pauseOverlayMarkup(state) {
  if (!state.paused) {
    return '';
  }

  return fillTemplate('php-template-pause', {
    PAUSE_RESUME_ACTION: state.paused ? 'resume-game' : 'pause-game',
    PAUSE_NORMAL_CLASS: state.aiDifficulty === 'NORMAL' ? 'selected' : '',
    PAUSE_HARD_CLASS: state.aiDifficulty === 'HARD' ? 'selected danger' : '',
  });
}

function leaderboardMarkup(state) {
  if (state.leaderboardLoading) {
    return fillTemplate('php-template-leaderboard-loading');
  }

  if (state.leaderboardError) {
    return fillTemplate('php-template-leaderboard-error', {
      ERROR_MESSAGE: state.leaderboardError,
    });
  }

  if (!state.leaderboard.length) {
    return fillTemplate('php-template-leaderboard-empty');
  }

  const totalEntries = state.leaderboard.length;
  const totalPages = Math.max(1, Math.ceil(totalEntries / LEADERBOARD_PAGE_SIZE));
  const currentPage = Math.min(totalPages, Math.max(1, state.leaderboardPage || 1));
  const startIndex = (currentPage - 1) * LEADERBOARD_PAGE_SIZE;
  const visibleEntries = state.leaderboard.slice(startIndex, startIndex + LEADERBOARD_PAGE_SIZE);

  return fillTemplate('php-template-leaderboard-list', {
    LEADERBOARD_ROWS: visibleEntries.map((entry, index) => fillTemplate('php-template-leaderboard-row', {
      RANK: startIndex + index + 1,
      CODENAME: entry.codename,
      OUTCOME: entry.outcome,
      DIFFICULTY: entry.difficulty,
      TURNS: entry.turns,
      SCORE: entry.score,
    })).join(''),
    LEADERBOARD_FOOTER: totalPages > 1 ? fillTemplate('php-template-leaderboard-pagination', {
      PAGE_LABEL: `PAGE ${currentPage} OF ${totalPages}`,
      PREV_DISABLED: currentPage <= 1 ? 'disabled' : '',
      NEXT_DISABLED: currentPage >= totalPages ? 'disabled' : '',
      PREV_ACTION: 'leaderboard-prev',
      NEXT_ACTION: 'leaderboard-next',
    }) : '',
  });
}

function gameOverMarkup(state) {
  const summary = state.finalSummary || {
    outcome: state.player.hp > 0 ? 'WIN' : 'LOSS',
    score: 0,
    turns: state.turns,
    difficulty: state.aiDifficulty,
  };

  return fillTemplate('php-template-game-over', {
    SUMMARY_ICON: summary.outcome === 'WIN' ? '✦' : '☠',
    SUMMARY_TITLE: summary.outcome === 'WIN' ? 'SURVIVAL' : 'OBLIVION',
    SUMMARY_SCORE: summary.score,
    SUMMARY_DIFFICULTY: summary.difficulty,
    SUMMARY_TURNS: summary.turns,
    PLAYER_HP: state.player.hp,
    DEALER_HP: state.dealer.hp,
    AUTH_SCORE_NOTICE: state.authUser
      ? `<div class="auth-score-notice success">Logged in as ${escapeHtml(state.authUser.username)}. Save this 3D game score to your account.</div>`
      : `<div class="auth-score-notice">Login or register to save this finished 3D game score. Your result will stay here while you authenticate.<div class="button-row"><button data-action="auth-login">LOGIN</button><button data-action="auth-register">REGISTER</button></div></div>`,
    CODENAME_VALUE: state.codenameInput,
    CODENAME_ERROR: state.codenameError ? `<div class="codename-error">${state.codenameError}</div>` : '',
    CODENAME_DISABLED: state.codenameSaving || !state.authUser ? 'disabled' : '',
    CODENAME_LABEL: state.codenameSaving ? 'SAVING...' : 'SAVE SCORE',
  });
}

export function renderApp(root, state) {
  if (state.gameState === 'START') {
    root.innerHTML = fillTemplate('php-template-title', {
      TITLE_NORMAL_CLASS: state.aiDifficulty === 'NORMAL' ? 'selected' : '',
      TITLE_HARD_CLASS: state.aiDifficulty === 'HARD' ? 'selected danger' : '',
      LEADERBOARD_HTML: leaderboardMarkup(state),
    });
    return;
  }

  if (state.gameState === 'GAME_OVER') {
    root.innerHTML = gameOverMarkup(state);
    return;
  }

  const topRow = fillTemplate('php-template-top-controls', {
    DEV_LABEL: state.devMode ? 'DEV MODE ON' : 'DEV MODE OFF',
    PAUSE_ACTION: state.paused ? 'resume-game' : 'pause-game',
    PAUSE_LABEL: state.paused ? 'Resume game' : 'Pause game',
    PAUSE_ICON: state.paused ? '&#9654;' : '&#10074;&#10074;',
    DEV_PANEL: devMarkup(state),
    DEALER_CARD: fillTemplate('php-template-dealer-card', {
      DEALER_HP: hpMarkup(state.dealer.hp),
      DEALER_DICE_COUNT: state.dealer.diceCount,
      DEALER_CUFFED: state.dealerHandcuffed ? '<div class="subtle">CUFFED</div>' : '',
    }),
  });

  const middleRow = fillTemplate('php-template-middle-column', {
    LOG_LINES: state.logs.slice(-6).map((line) => fillTemplate('php-template-log-line', { LOG_TEXT: line })).join(''),
    STATUS_MARKUP: statusMarkup(state),
    BID_PANEL: bidPanelMarkup(state),
    SAWED_OFF: state.sawedOff ? '<div class="danger-pill">SAWED OFF</div>' : '',
    CYLINDER_ROW: cylinderMarkup(state),
    KNOWN_LIVE: state.gunStats.live,
    KNOWN_BLANK: state.gunStats.blank,
  });

  const bottomRow = fillTemplate('php-template-bottom-row', {
    PLAYER_DICE: `<div class="player-dice-row">${playerDiceMarkup(state)}</div>`,
    ITEM_ROW: `<div class="item-row">${itemMarkup(state)}</div>`,
    PLAYER_CARD: fillTemplate('php-template-player-card', {
      PLAYER_HP: hpMarkup(state.player.hp),
    }),
  });

  root.innerHTML = fillTemplate('php-template-game-shell', {
    TOP_ROW: topRow,
    MIDDLE_ROW: middleRow,
    BOTTOM_ROW: bottomRow,
    MESSAGE: state.msgPopup ? `<div class="msg-popup">${state.msgPopup}</div>` : '',
    PAUSE_OVERLAY: pauseOverlayMarkup(state),
  });
}
