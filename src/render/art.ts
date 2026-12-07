// Photographic art pack: generated game-piece photography, cut out onto transparency (see docs/ART.md).
// The files ship as separate hashed assets so the browser caches them. Symbols are rasterised from SVG,
// and an SVG drawn as an image cannot load external files, so loadArt() converts each file to a data URL once at start-up.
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

import eTen from '../assets/empire/10.webp';
import eAce from '../assets/empire/A.webp';
import eQueen from '../assets/empire/Q.webp';
import eJack from '../assets/empire/J.webp';
import eKing from '../assets/empire/K.webp';
import eTrain from '../assets/empire/train.webp';
import eHouse from '../assets/empire/house.webp';
import eHat from '../assets/empire/hat.webp';
import eCar from '../assets/empire/car.webp';
import eHotel from '../assets/empire/hotel.webp';
import eMayfair from '../assets/empire/mayfair.webp';
import eParklane from '../assets/empire/parklane.webp';
import eWild from '../assets/empire/wild.webp';
import eScatter from '../assets/empire/scatter.webp';
import eChance from '../assets/empire/chance.webp';
import eChest from '../assets/empire/chest.webp';
import eStreet from '../assets/empire/street.webp';
import eSpin from '../assets/empire/spin.webp';
import eBoard from '../assets/empire/board.webp';
import eLogo from '../assets/empire/logo.webp';

export const ART_URL = { car, chest, crown, dice, hat, hotel, houses, key, train, tycoon, vault, table, eTen, eAce, eQueen, eJack, eKing, eTrain, eHouse, eHat, eCar, eHotel, eMayfair, eParklane, eWild, eScatter, eChance, eChest, eStreet, eSpin, eBoard, eLogo } as const;
export type ArtId = keyof typeof ART_URL;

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

/** Fetches the pieces that symbols embed (the table photograph is a CSS background and is not needed here). */
export async function loadArt(onProgress?: (p: number) => void): Promise<void> {
  const ids = (Object.keys(ART_URL) as ArtId[]).filter((k) => !(['table', 'eStreet', 'eSpin', 'eBoard', 'eLogo'] as ArtId[]).includes(k));
  let done = 0;
  await Promise.all(
    ids.map(async (id) => {
      const res = await fetch(ART_URL[id]);
      if (!res.ok) throw new Error(`Could not load art "${id}" (${res.status})`);
      ART[id] = await toDataUrl(await res.blob());
      onProgress?.(++done / ids.length);
    }),
  );
}
