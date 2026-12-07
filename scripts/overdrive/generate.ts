import { mkdirSync, writeFileSync } from 'node:fs';
import * as G from './grid';
import * as U from './ui';

/**
 * Writes the OVERDRIVE graphics library to src/assets/overdrive. Every file is a standalone SVG with a transparent
 * background (except the full-scene backdrops) and no text or amounts baked in: lettering is outlines of the game's
 * own typeface, and every amount on screen is drawn live from the game state.
 *
 * Run: npm run art:overdrive
 */
const out = new URL('../../src/assets/overdrive/', import.meta.url);
mkdirSync(out, { recursive: true });

const files: Record<string, string> = {
  'logo-overdrive': U.logo(),
  'emblem-bolt': U.emblem(),
  'bolt-mark': U.boltMark(),
  'toggle-off': U.toggle(false),
  'toggle-on': U.toggle(true),
  'overlay-1': U.overlay(1),
  'overlay-2': U.overlay(2),
  'overlay-3': U.overlay(3),
  'overlay-4': U.overlay(4),
  'overlay-5': U.overlay(5),
  'charge-indicator-off': U.chargeIndicator(false),
  'charge-indicator-on': U.chargeIndicator(true),
  'button-charge-grid': U.buttonChargeGrid(true),
  'button-charge-grid-disabled': U.buttonChargeGrid(false),
  'button-collect': U.buttonCollect(),
  'cabinet-corner': U.cabinetCorner(),
  'particle-spark': U.particleSpark(),
  'particle-glow': U.particleGlow(),
  'arc-texture': U.arcTexture(),
  'transition-burst': U.transitionBurst(),
  'summary-header': U.summaryHeader(),
  'reactor-glass': G.reactorGlass(),
  'reactor-cap': G.reactorCap(),
  'reactor-base': G.reactorBase(),
  'reactor-coil': G.reactorCoil(),
  'reactor-segment-off': G.reactorSegment('off'),
  'reactor-segment-on': G.reactorSegment('on'),
  'reactor-segment-full': G.reactorSegment('full'),
  'reactor-collar': G.reactorCollar(),
  'reactor-display': G.reactorDisplay(),
  'plaque-reward': G.plaqueReward(),
  'plaque-multiplier-dormant': G.plaqueMultiplier(false),
  'plaque-multiplier-armed': G.plaqueMultiplier(true),
  'grid-bg-far': G.gridBgFar(),
  'grid-floor': G.gridFloor(),
  'grid-glow': G.gridGlow(),
  'grid-title': G.gridTitle(),
  'conduit-tile': G.conduitTile(),
};

let bytes = 0;
for (const [name, svg] of Object.entries(files)) {
  writeFileSync(new URL(`${name}.svg`, out), svg);
  bytes += svg.length;
}
console.log(`${Object.keys(files).length} files, ${(bytes / 1024).toFixed(0)} kB written to src/assets/overdrive`);
