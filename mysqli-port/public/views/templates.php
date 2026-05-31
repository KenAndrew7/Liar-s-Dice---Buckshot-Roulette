<?php
declare(strict_types=1);

function php_ui_templates(): string
{
    return <<<'HTML'
<template id="php-template-title">
  <div class="screen title-screen">
    <div class="title-grid">
      <div class="hero-panel title-hero">
        <div class="eyebrow">LIAR'S DICE</div>
        <h1>BUCKSHOT ROULETTE</h1>
        <p>barilan</p>
        <div class="difficulty-row">
          <button data-action="set-difficulty" data-value="NORMAL" class="{{TITLE_NORMAL_CLASS}}">NORMAL</button>
          <button data-action="set-difficulty" data-value="HARD" class="{{TITLE_HARD_CLASS}}">HARD</button>
        </div>
        <button class="primary" data-action="start-game">SIGN WAIVER</button>
      </div>
      <div class="hero-panel leaderboard-panel">
        <div class="eyebrow">LEADERBOARD</div>
        <h2>HALL OF CODENAMES</h2>
        <p>Unique tag per finished game. No duplicates.</p>
        {{LEADERBOARD_HTML}}
      </div>
    </div>
  </div>
</template>

<template id="php-template-game-over">
  <div class="screen game-over-screen">
    <div class="game-over-grid">
      <div class="hero-panel game-over-panel">
        <div class="skull">{{SUMMARY_ICON}}</div>
        <h1>{{SUMMARY_TITLE}}</h1>
        <p>FINAL SCORE: {{SUMMARY_SCORE}}</p>
        <div class="result-grid">
          <div><span>DIFFICULTY</span><strong>{{SUMMARY_DIFFICULTY}}</strong></div>
          <div><span>TURNS</span><strong>{{SUMMARY_TURNS}}</strong></div>
          <div><span>YOU</span><strong>{{PLAYER_HP}}</strong></div>
          <div><span>DEALER</span><strong>{{DEALER_HP}}</strong></div>
        </div>
        {{AUTH_SCORE_NOTICE}}
        <div class="codename-form">
          <label for="codename-input">ENTER UNIQUE CODENAME</label>
          <input
            id="codename-input"
            data-action="codename-input"
            value="{{CODENAME_VALUE}}"
            maxlength="16"
            autocomplete="off"
            spellcheck="false"
            placeholder="ARCADE TAG"
          />
          <div class="codename-help">3-16 chars. Letters, numbers, underscore, hyphen. Must be unique.</div>
          {{CODENAME_ERROR}}
          <div class="button-row">
            <button class="primary" data-action="submit-codename" {{CODENAME_DISABLED}}>{{CODENAME_LABEL}}</button>
            <button data-action="back-to-title">BACK TO TITLE</button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<template id="php-template-pause">
  <div class="pause-overlay">
    <div class="pause-panel">
      <div class="eyebrow">Paused</div>
      <h2>TABLE FROZEN</h2>
      <div class="pause-actions">
        <button class="primary" data-action="{{PAUSE_RESUME_ACTION}}">RESUME</button>
        <button data-action="restart-game">RESTART</button>
        <button data-action="pause-set-difficulty" data-value="NORMAL" class="{{PAUSE_NORMAL_CLASS}}">NORMAL</button>
        <button data-action="pause-set-difficulty" data-value="HARD" class="{{PAUSE_HARD_CLASS}}">HARD</button>
        <button data-action="back-to-title">BACK TO TITLE</button>
      </div>
    </div>
  </div>
</template>

<template id="php-template-game-shell">
  <div class="overlay-shell">
    <div class="top-row">
      {{TOP_ROW}}
    </div>
    <div class="middle-row">
      {{MIDDLE_ROW}}
    </div>
    <div class="bottom-row">
      {{BOTTOM_ROW}}
    </div>
    {{MESSAGE}}
    {{PAUSE_OVERLAY}}
  </div>
</template>

<template id="php-template-hp-bar">
  <div class="{{HP_CLASS}}"></div>
</template>

<template id="php-template-die-face">
  <div class="{{DIE_CLASS}}" data-face="{{FACE_VALUE}}" aria-label="Die face {{FACE_VALUE}}">
    <span class="pip p1"></span>
    <span class="pip p2"></span>
    <span class="pip p3"></span>
    <span class="pip p4"></span>
    <span class="pip p5"></span>
    <span class="pip p6"></span>
    <span class="pip p7"></span>
    <span class="pip p8"></span>
    <span class="pip p9"></span>
  </div>
</template>

<template id="php-template-cylinder-shell">
  <div class="{{SHELL_CLASS}}">
    <span class="shell-tip"></span>
    <span class="shell-body"></span>
  </div>
</template>

<template id="php-template-item-card">
  <button class="item-card {{ITEM_BORDER}}" data-action="use-item" data-index="{{ITEM_INDEX}}" {{ITEM_DISABLED}}>
    <i class="uil {{ITEM_ICON}} {{ITEM_COLOR}}"></i>
    <span class="tooltip"><strong>{{ITEM_NAME}}</strong>{{ITEM_DESC}}</span>
  </button>
</template>

<template id="php-template-player-die">
  <button class="{{PLAYER_DIE_CLASS}}" data-action="select-die" data-index="{{DIE_INDEX}}">{{DIE_FACE}}</button>
</template>

<template id="php-template-log-line">
  <div>&gt; {{LOG_TEXT}}</div>
</template>

<template id="php-template-status-banner">
  <div class="status-banner">{{STATUS_TEXT}}</div>
</template>

<template id="php-template-shoot-panel">
  <div class="shoot-panel">
    <div class="crosshair">+</div>
    <div class="shoot-copy">
      <strong>{{SHOOT_TITLE}}</strong>
      <span>{{SHOOT_TARGET}}</span>
      {{SAWED_TEXT}}
    </div>
    {{SHOOT_ACTION}}
  </div>
</template>

<template id="php-template-dev-panel">
  <div class="debug-panel">
    <div>difficulty: {{DEV_DIFFICULTY}}</div>
    <div>dealer hp: {{DEV_DEALER_HP}}</div>
    <div>dealer dice: {{DEV_DEALER_DICE}}</div>
    <div>player dice: {{DEV_PLAYER_DICE}}</div>
    <div>bid: {{DEV_BID}}</div>
    <div>gun: {{DEV_GUN}}</div>
    <div>chamber index: {{DEV_CHAMBER_INDEX}}</div>
    <div>state: {{DEV_STATE}}</div>
    <div class="debug-actions">{{DEV_ACTIONS}}</div>
  </div>
</template>

<template id="php-template-top-controls">
  <div class="dealer-column">
    <div class="top-controls">
      <button class="dev-toggle" data-action="toggle-dev">{{DEV_LABEL}}</button>
      <button class="pause-toggle icon-button" data-action="{{PAUSE_ACTION}}" aria-label="{{PAUSE_LABEL}}">
        <span class="pause-icon" aria-hidden="true">{{PAUSE_ICON}}</span>
      </button>
    </div>
    {{DEV_PANEL}}
    {{DEALER_CARD}}
  </div>
</template>

<template id="php-template-dealer-card">
  <div class="combatant-card">
    <div class="hp-row">{{DEALER_HP}}</div>
    <div>
      <div class="label dealer">DEALER</div>
      <div class="subtle">{{DEALER_DICE_COUNT}} DICE REMAINING</div>
      {{DEALER_CUFFED}}
    </div>
  </div>
</template>

<template id="php-template-middle-column">
  <div class="log-panel">
    {{LOG_LINES}}
  </div>
  <div class="center-stage">
    {{STATUS_MARKUP}}
    {{BID_PANEL}}
  </div>
  <div class="right-stats">
    {{SAWED_OFF}}
    <div class="subtle">CYLINDER CAPACITY</div>
    <div class="cylinder-row">{{CYLINDER_ROW}}</div>
    <div class="subtle">KNOWN: {{KNOWN_LIVE}} LIVE / {{KNOWN_BLANK}} BLANK</div>
  </div>
</template>

<template id="php-template-bottom-row">
  <div class="dice-panel">
    <div class="subtle">YOUR DICE (UI REFERENCE)</div>
    {{PLAYER_DICE}}
  </div>
  <div class="player-column">
    {{ITEM_ROW}}
    {{PLAYER_CARD}}
  </div>
</template>

<template id="php-template-player-card">
  <div class="combatant-card player-card">
    <div>
      <div class="label">YOU</div>
      <div class="subtle">SUBJECT 01</div>
    </div>
    <div class="hp-row">{{PLAYER_HP}}</div>
  </div>
</template>

<template id="php-template-leaderboard-loading">
  <div class="leaderboard-empty">LOADING RECORDS...</div>
</template>

<template id="php-template-leaderboard-error">
  <div class="leaderboard-empty error">{{ERROR_MESSAGE}}</div>
</template>

<template id="php-template-leaderboard-empty">
  <div class="leaderboard-empty">NO RECORDS YET. BE FIRST.</div>
</template>

<template id="php-template-leaderboard-list">
  <div class="leaderboard-list">
    {{LEADERBOARD_ROWS}}
  </div>
  {{LEADERBOARD_FOOTER}}
</template>

<template id="php-template-leaderboard-row">
  <div class="leaderboard-row">
    <div class="leaderboard-rank">#{{RANK}}</div>
    <div class="leaderboard-main">
      <strong>{{CODENAME}}</strong>
      <span>{{OUTCOME}} / {{DIFFICULTY}} / {{TURNS}} TURNS</span>
    </div>
    <div class="leaderboard-score">{{SCORE}}</div>
  </div>
</template>

<template id="php-template-leaderboard-pagination">
  <div class="leaderboard-pagination">
    <button data-action="{{PREV_ACTION}}" {{PREV_DISABLED}}>PREV</button>
    <div class="leaderboard-page-label">{{PAGE_LABEL}}</div>
    <button data-action="{{NEXT_ACTION}}" {{NEXT_DISABLED}}>NEXT</button>
  </div>
</template>
HTML;
}
