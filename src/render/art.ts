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

export const ART_URL = { car, chest, crown, dice, hat, hotel, houses, key, train, tycoon, vault, table } as const;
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
  const ids = (Object.keys(ART_URL) as ArtId[]).filter((k) => k !== 'table');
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
