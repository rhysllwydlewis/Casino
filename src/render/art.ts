// Original photographs and reviewed Empire Edition artwork. SVG assets contain the source WebP and a silhouette mask.
// Keep each image independently cacheable; SVG rasterisation cannot load external references.
import car from '../assets/art/car.webp';
import chest from '../assets/art/chest.webp';
import crown from '../assets/art/crown.webp';
import dice from '../assets/art/dice.webp';
import hat from '../assets/art/hat.webp';
import hotel from '../assets/art/hotel.webp';
import houses from '../assets/art/houses.webp';
import key from '../assets/art/key.webp';
import train from '../assets/art/train.webp';
import tycoon from '../assets/art/tycoon.webp';
import vault from '../assets/art/vault.webp';
import table from '../assets/art/table.jpg';

import eTen from '../assets/empire/10.svg';
import eAce from '../assets/empire/A.svg';
import eQueen from '../assets/empire/Q.svg';
import eJack from '../assets/empire/J.svg';
import eKing from '../assets/empire/K.svg';
import eTrain from '../assets/empire/train.svg';
import eHouse from '../assets/empire/house.svg';
import eHat from '../assets/empire/hat.svg';
import eCar from '../assets/empire/car.svg';
import eHotel from '../assets/empire/hotel.svg';
import eMayfair from '../assets/empire/mayfair.svg';
import eParklane from '../assets/empire/parklane.svg';
import eWild from '../assets/empire/wild.svg';
import eScatter from '../assets/empire/scatter.svg';
import eChance from '../assets/empire/chance.svg';
import eChest from '../assets/empire/chest.svg';
import eStreet from '../assets/empire/street.webp';
import eSpin from '../assets/empire/spin.svg';
import eBoard from '../assets/empire/board-detail.svg';
import eLogo from '../assets/empire/logo.svg';

export const ART_URL = { car, chest, crown, dice, hat, hotel, houses, key, train, tycoon, vault, table, eTen, eAce, eQueen, eJack, eKing, eTrain, eHouse, eHat, eCar, eHotel, eMayfair, eParklane, eWild, eScatter, eChance, eChest, eStreet, eSpin, eBoard, eLogo } as const;
export type ArtId = keyof typeof ART_URL;

import type { SymbolId } from '../engine/config';

const EMPIRE = {
  TEN: 'eTen', JACK: 'eJack', QUEEN: 'eQueen', KING: 'eKing', ACE: 'eAce',
  HOUSES: 'eHouse', TRAIN: 'eTrain', CAR: 'eCar', DEED_PL: 'eParklane', DEED_MF: 'eMayfair',
  HAT: 'eHat', HOTEL: 'eHotel', WILD: 'eWild', SCATTER: 'eScatter', CHANCE: 'eChance', CHEST: 'eChest',
} as const satisfies Partial<Record<SymbolId, ArtId>>;
export const EMPIRE_SVG: Partial<Record<SymbolId, string>> = {};

const FALLBACK: Partial<Record<SymbolId, ArtId>> = {
  HOUSES: 'houses', TRAIN: 'train', CAR: 'car', HAT: 'hat', HOTEL: 'hotel',
  WILD: 'crown', SCATTER: 'dice', CHEST: 'chest',
};

/** Data URLs for use inside SVG. Filled by loadArt(); until then each entry is the plain file URL. */
export const ART: Record<ArtId, string> = { ...ART_URL };

function toDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(String(r.result));
    r.onerror = () => reject(r.error);
    r.readAsDataURL(blob);
  });
}

const originalLoads = new Map<ArtId, Promise<void>>();
function loadOriginal(id: ArtId): Promise<void> {
  let pending = originalLoads.get(id);
  if (!pending) {
    pending = (async () => {
      const res = await fetch(ART_URL[id]);
      if (!res.ok) throw new Error(`Could not load original art "${id}" (${res.status})`);
      ART[id] = await toDataUrl(await res.blob());
    })();
    originalLoads.set(id, pending);
  }
  return pending;
}

export async function loadFallbackArt(id: SymbolId): Promise<void> {
  const fallback = FALLBACK[id];
  if (fallback) await loadOriginal(fallback);
}

/** Load the 16 new SVGs and only the original art used by the four unmatched symbols.
 * Other legacy images are fetched on demand if their replacement cannot be loaded.
 */
export async function loadArt(onProgress?: (p: number) => void): Promise<void> {
  const entries = Object.entries(EMPIRE) as [SymbolId, ArtId][];
  const required: ArtId[] = ['key', 'vault', 'tycoon', 'crown'];
  let done = 0;
  const progress = () => onProgress?.(++done / (entries.length + required.length));
  await Promise.all([
    ...required.map(async (id) => { await loadOriginal(id); progress(); }),
    ...entries.map(async ([id, art]) => {
      try {
        const res = await fetch(ART_URL[art]);
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const markup = await res.text();
        if (!markup.trimStart().startsWith('<svg')) throw new Error('Not an SVG asset');
        EMPIRE_SVG[id] = markup;
      } catch (error) {
        delete EMPIRE_SVG[id];
        console.warn(`Empire artwork unavailable for ${id}; using original art`, error);
        await loadFallbackArt(id);
      }
      progress();
    }),
  ]);
}
