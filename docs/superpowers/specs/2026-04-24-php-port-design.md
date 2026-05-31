# PHP Port Design

Date: 2026-04-24
Project: Liar's Dice - Buckshot Roulette
Goal: Convert current single-file React/TypeScript game into plain PHP application while preserving gameplay, 3D presentation, and browser audio behavior as closely as possible.

## Current Context

The current project consists of a single `main.tsx` file that includes:

- game constants and item metadata
- browser audio synthesis via `SoundFX`
- Three.js scene management via `SceneController`
- React-driven UI and state orchestration

The existing code already runs browser-native 3D and audio. Because of that, a true "PHP-only" rendering approach is not appropriate for an exact conversion. The correct architecture is a PHP-served application that keeps browser-side JavaScript for rendering, interaction, and audio.

## Decision Summary

This port will use:

- plain PHP, not Laravel or another framework
- Three.js for browser 3D rendering
- vanilla JavaScript for gameplay and UI updates
- Web Audio API for sound effects

This port will not use:

- React
- server-side 3D rendering
- PHP-driven render loops

## Alternatives Considered

### 1. Plain PHP plus Three.js front end

Recommended.

Benefits:

- closest fit to existing code
- least risky path for preserving current behavior
- allows near-direct port of `SceneController`
- keeps browser-native audio intact
- minimal infrastructure overhead

Trade-offs:

- React UI must be rewritten in DOM-based JavaScript
- gameplay state remains client-side initially

### 2. Plain PHP plus Babylon.js rewrite

Benefits:

- capable 3D engine
- good tooling and scene features

Trade-offs:

- larger rewrite cost
- existing Three.js scene code would not map cleanly
- higher risk of visual and behavioral drift

### 3. Plain PHP plus another engine-oriented rewrite

Benefits:

- possible if long-term engine migration were desired

Trade-offs:

- unnecessary complexity
- worst option for exact-match conversion
- large amount of throwaway translation work

## Chosen Architecture

The new PHP version will live in a new sibling folder inside the workspace.

Proposed structure:

```text
php-port/
  public/
    index.php
    assets/
      css/
        style.css
      js/
        audio.js
        scene.js
        game.js
      vendor/
        (Three.js and optional loaders, if stored locally)
  src/
    (optional future PHP helpers)
```

### Responsibilities

`public/index.php`

- renders the page shell
- includes HUD containers, overlays, and button regions
- injects script and stylesheet references
- optionally exposes small configuration values for the browser runtime

`public/assets/js/audio.js`

- ports `SoundFX` as closely as possible
- preserves click, blank click, bang, spin, and other procedural sounds

`public/assets/js/scene.js`

- ports `SceneController`
- keeps Three.js camera, lighting, materials, dice, revolver, and animations
- preserves browser resize behavior and render loop

`public/assets/js/game.js`

- owns runtime game state
- ports rules, turn flow, item usage, bidding, liar resolution, and event wiring
- updates DOM to reflect state changes

`public/assets/css/style.css`

- replaces React-era class-driven styling with regular CSS rules
- preserves existing visual tone and layout as closely as possible

## Runtime Model

The PHP application acts as a host shell. The browser handles:

- 3D rendering
- animation loop
- audio playback
- player interactions
- local game state

This keeps the PHP version structurally correct without forcing game behavior into the server layer, which would add complexity and reduce fidelity.

## Conversion Strategy

The conversion will proceed in layers rather than as a full rewrite in one pass.

### Layer 1: Extract portable logic

- isolate constants and item metadata from `main.tsx`
- identify pure gameplay rules that can move into plain JavaScript unchanged or nearly unchanged

### Layer 2: Port audio

- copy `SoundFX` behavior into `audio.js`
- preserve lazy audio context resume behavior and effect sequencing

### Layer 3: Port 3D scene

- copy `SceneController` behavior into `scene.js`
- keep Three.js-specific scene setup intact where possible
- maintain procedural revolver and dice setup unless external model loading is already configured

### Layer 4: Replace React UI

- identify all rendered panels, overlays, controls, and status sections from `main.tsx`
- rebuild them as regular HTML in `index.php`
- implement DOM updates in `game.js`

### Layer 5: Wire state and interaction

- bind buttons and controls to game actions
- sync state changes to both DOM and 3D scene
- preserve action ordering, cooldowns, reveals, and round resolution behavior

## Library Choice

Three.js is the chosen 3D library for the PHP version.

Reasons:

- the current code already depends conceptually on Three.js patterns
- direct mapping exists for scene, camera, fog, lights, materials, meshes, and loaders
- this minimizes visual drift and implementation risk

Initial asset-loading approach:

- use CDN-hosted Three.js first for speed of migration
- move to local vendored files later if needed for packaging or offline use

## Fidelity Goals

The requested target is "exactly the same" as the current game. In practice, the port should preserve:

- core game rules and turn flow
- item behavior and descriptions
- 3D table/revolver/dice presentation
- atmosphere and general layout
- browser audio effects
- visible game text and action labels

Some implementation details will necessarily differ because React is being removed. That is acceptable as long as the user-facing behavior and presentation remain materially equivalent.

## Non-Goals

The first PHP port will not include:

- multiplayer networking
- database persistence
- user accounts
- admin tooling
- framework migration
- server-authoritative game logic

These can be added later if needed, but they are out of scope for the initial exact-match port.

## Risks and Mitigations

### Risk: React UI rewrite introduces behavioral drift

Mitigation:

- preserve labels, visible state, and action flow exactly
- port state transitions carefully before restyling

### Risk: Styling changes alter feel of game

Mitigation:

- mirror structure and naming from current UI
- translate inline/class-driven styling into explicit CSS with parity as primary goal

### Risk: Hidden coupling inside `main.tsx`

Mitigation:

- port incrementally by subsystem
- verify each subsystem after extraction

### Risk: PHP adds no value if everything stays client-side

Mitigation:

- use PHP as page host now
- leave room for future endpoints or persistence without blocking current conversion

## Success Criteria

The work is successful when:

- a new PHP folder exists without modifying the original `main.tsx`
- the new version runs via PHP's built-in server
- the page loads successfully in a browser
- the 3D scene renders and animates correctly
- the main game loop works end to end
- item usage and liar-resolution flow match the current implementation
- audio effects still play in the browser

## Implementation Notes

- original `main.tsx` remains untouched during initial port creation
- game state will remain client-side for the first version
- PHP is responsible for structure and delivery, not gameplay execution
- future PHP endpoints can be introduced without restructuring the browser game modules

## Spec Review

Self-review completed with these checks:

- no placeholders or TBD sections remain
- architecture and conversion strategy are consistent
- scope is focused on one implementation effort
- ambiguous "PHP-only 3D" expectation has been resolved explicitly

## Next Step

After user review of this spec, the next step is to write an implementation plan before creating the PHP port files.
