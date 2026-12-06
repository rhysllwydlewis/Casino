// Photographic art pack (generated game-piece photography, cut out onto transparency).
// Imported as inline data URLs so they can be embedded inside SVG symbols, which are rasterised as images
// and therefore cannot load external files.
import car from '../assets/art/car.webp?inline';
import chest from '../assets/art/chest.webp?inline';
import crown from '../assets/art/crown.webp?inline';
import dice from '../assets/art/dice.webp?inline';
import hat from '../assets/art/hat.webp?inline';
import hotel from '../assets/art/hotel.webp?inline';
import houses from '../assets/art/houses.webp?inline';
import key from '../assets/art/key.webp?inline';
import train from '../assets/art/train.webp?inline';
import tycoon from '../assets/art/tycoon.webp?inline';
import vault from '../assets/art/vault.webp?inline';
import table from '../assets/art/table.jpg?inline';

export const ART = { car, chest, crown, dice, hat, hotel, houses, key, train, tycoon, vault, table } as const;
export type ArtId = keyof typeof ART;
