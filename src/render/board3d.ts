import { gsap } from 'gsap';
import {
  ACESFilmicToneMapping,
  AdditiveBlending,
  AmbientLight,
  BoxGeometry,
  CanvasTexture,
  CircleGeometry,
  Color,
  ConeGeometry,
  CylinderGeometry,
  DirectionalLight,
  DoubleSide,
  Euler,
  Fog,
  Group,
  LatheGeometry,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  PCFSoftShadowMap,
  PerspectiveCamera,
  PMREMGenerator,
  PlaneGeometry,
  PointLight,
  Quaternion,
  RingGeometry,
  SRGBColorSpace,
  Scene,
  Sprite,
  SpriteMaterial,
  SpotLight,
  TorusGeometry,
  Vector2,
  Vector3,
  WebGLRenderer,
  type Material,
  type Object3D,
} from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { audio } from '../audio/audio';
import { GROUPS, SQUARES, type Square } from '../engine/boardData';
import { JACKPOT_LEVELS, JACKPOTS, type JackpotLevel } from '../engine/config';
import type { TourEvent, TourResult } from '../engine/board';
import type { TourHud } from '../game/store';
import { gbp } from '../game/store';
import { perfLevel, reducedMotion } from './perf';

export interface TourHooks {
  hud(patch: Partial<TourHud>): void;
  credit(pence: number): void;
  waitRoll(): Promise<void>;
  sleep(ms: number): Promise<void>;
  jackpot(level: JackpotLevel, amount: number): Promise<void>;
  alive(): void;
}

const TILE = 1.2;
const CORNER = 2.0;
const HALF = 7.4;
const CORNER_C = HALF - 1.0;
const EDGE_START = HALF - 2.6;

/** World position of the centre of a square. y is the top surface of the board. */
export function tileCentre(i: number): Vector3 {
  const k = (n: number) => EDGE_START - (n - 1) * TILE;
  if (i === 0) return new Vector3(CORNER_C, 0.07, CORNER_C);
  if (i < 10) return new Vector3(k(i), 0.07, CORNER_C);
  if (i === 10) return new Vector3(-CORNER_C, 0.07, CORNER_C);
  if (i < 20) return new Vector3(-CORNER_C, 0.07, EDGE_START - (i - 11) * TILE);
  if (i === 20) return new Vector3(-CORNER_C, 0.07, -CORNER_C);
  if (i < 30) return new Vector3(-EDGE_START + (i - 21) * TILE, 0.07, -CORNER_C);
  if (i === 30) return new Vector3(CORNER_C, 0.07, -CORNER_C);
  return new Vector3(CORNER_C, 0.07, -EDGE_START + (i - 31) * TILE);
}

function tileRotation(i: number): number {
  if (i % 10 === 0) return 0;
  if (i < 10) return 0;
  if (i < 20) return -Math.PI / 2;
  if (i < 30) return Math.PI;
  return Math.PI / 2;
}

const FONT = '"Cinzel", "Times New Roman", serif';

function canvasTex(w: number, h: number, draw: (c: CanvasRenderingContext2D) => void, aniso = 8): CanvasTexture {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  draw(c.getContext('2d')!);
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  t.anisotropy = aniso;
  return t;
}

function wrapText(c: CanvasRenderingContext2D, text: string, maxW: number): string[] {
  const words = text.split(' ');
  const lines: string[] = [];
  let cur = '';
  for (const w of words) {
    const t = cur ? `${cur} ${w}` : w;
    if (c.measureText(t).width > maxW && cur) {
      lines.push(cur);
      cur = w;
    } else cur = t;
  }
  if (cur) lines.push(cur);
  return lines;
}

function drawTile(sq: Square, aniso: number): CanvasTexture {
  const corner = sq.index % 10 === 0;
  const W = corner ? 512 : 320;
  const H = corner ? 512 : 533;
  return canvasTex(W, H, (c) => {
    const g = c.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#f6efd6');
    g.addColorStop(1, '#e5d9b3');
    c.fillStyle = g;
    c.fillRect(0, 0, W, H);
    c.strokeStyle = '#8a7436';
    c.lineWidth = 6;
    c.strokeRect(3, 3, W - 6, H - 6);
    c.textAlign = 'center';
    c.fillStyle = '#1b1710';
    const grp = sq.group ? GROUPS[sq.group] : null;
    const jackpot = JACKPOT_LEVELS.find((l) => JACKPOTS[l].square === sq.index);
    let y = 0;
    if (grp) {
      const bh = 118;
      c.fillStyle = grp.colour;
      c.fillRect(6, 6, W - 12, bh);
      const sh = c.createLinearGradient(0, 6, 0, bh);
      sh.addColorStop(0, 'rgba(255,255,255,.35)');
      sh.addColorStop(0.5, 'rgba(255,255,255,0)');
      sh.addColorStop(1, 'rgba(0,0,0,.25)');
      c.fillStyle = sh;
      c.fillRect(6, 6, W - 12, bh);
      c.strokeStyle = '#2a2108';
      c.lineWidth = 3;
      c.strokeRect(6, 6, W - 12, bh);
      y = bh + 12;
      if (jackpot) {
        c.fillStyle = '#fff';
        c.font = `900 34px ${FONT}`;
        c.fillText(JACKPOTS[jackpot].label.toUpperCase(), W / 2, 62);
        c.font = `700 22px ${FONT}`;
        c.fillStyle = 'rgba(255,255,255,.9)';
        c.fillText('JACKPOT', W / 2, 98);
      }
    }
    c.fillStyle = '#1b1710';
    const icon = (draw: () => void) => {
      c.save();
      draw();
      c.restore();
    };
    if (corner) {
      const label: Record<string, [string, string]> = {
        go: ['GO', 'Collect 5× and a multiplier'],
        jail: ['JAIL', 'Just visiting'],
        parking: ['FREE PARKING', 'Collect the pot'],
        gotojail: ['GO TO JAIL', 'No penalty'],
      };
      const [big, small] = label[sq.kind];
      c.fillStyle = sq.kind === 'go' ? '#a31226' : sq.kind === 'gotojail' ? '#1b3a8a' : '#1b1710';
      c.font = `900 ${big.length > 6 ? 62 : 150}px ${FONT}`;
      const lines = wrapText(c, big, W - 60);
      lines.forEach((l, k) => c.fillText(l, W / 2, 190 + k * (big.length > 6 ? 66 : 0) + (big.length > 6 ? 0 : 20)));
      c.font = `600 28px ${FONT}`;
      c.fillStyle = '#3a2f12';
      c.fillText(small, W / 2, H - 70);
      c.fillStyle = sq.kind === 'go' ? '#a31226' : '#1b1710';
      c.beginPath();
      if (sq.kind === 'go') {
        c.moveTo(70, H - 150);
        c.lineTo(250, H - 150);
        c.lineTo(250, H - 190);
        c.lineTo(340, H - 120);
        c.lineTo(250, H - 50);
        c.lineTo(250, H - 90);
        c.lineTo(70, H - 90);
        c.closePath();
        c.fill();
      } else if (sq.kind === 'jail') {
        c.strokeStyle = '#1b1710';
        c.lineWidth = 8;
        for (let k = 0; k < 6; k++) {
          c.beginPath();
          c.moveTo(150 + k * 42, 250);
          c.lineTo(150 + k * 42, 400);
          c.stroke();
        }
        c.strokeRect(138, 250, 230, 150);
      } else if (sq.kind === 'parking') {
        c.arc(W / 2, 330, 80, 0, 6.28);
        c.lineWidth = 10;
        c.strokeStyle = '#a31226';
        c.stroke();
        c.fillStyle = '#a31226';
        c.font = `900 110px ${FONT}`;
        c.fillText('P', W / 2, 368);
      } else {
        c.strokeStyle = '#1b3a8a';
        c.lineWidth = 12;
        c.beginPath();
        c.arc(W / 2 - 40, 340, 50, 0, 6.28);
        c.stroke();
        c.beginPath();
        c.arc(W / 2 + 40, 340, 50, 0, 6.28);
        c.stroke();
      }
      return;
    }
    const nameSize = sq.kind === 'property' ? 30 : 32;
    c.font = `700 ${nameSize}px ${FONT}`;
    const lines = wrapText(c, sq.name.toUpperCase(), W - 36);
    const top = grp ? y + 34 : 70;
    lines.forEach((l, k) => c.fillText(l, W / 2, top + k * (nameSize + 4)));
    const cy = grp ? 380 : 330;
    if (sq.kind === 'rail') {
      icon(() => {
        c.fillStyle = '#1b1710';
        c.fillRect(70, cy - 44, 120, 56);
        c.fillRect(150, cy - 80, 40, 36);
        c.fillRect(190, cy - 30, 70, 42);
        c.fillRect(100, cy - 70, 24, 26);
        [100, 150, 210].forEach((x) => {
          c.beginPath();
          c.arc(x, cy + 20, 18, 0, 6.28);
          c.fill();
        });
        c.fillStyle = '#e8c25a';
        [100, 150, 210].forEach((x) => {
          c.beginPath();
          c.arc(x, cy + 20, 7, 0, 6.28);
          c.fill();
        });
      });
    } else if (sq.kind === 'utility') {
      icon(() => {
        c.fillStyle = sq.index === 12 ? '#e8b020' : '#2a7ac8';
        c.beginPath();
        c.arc(W / 2, cy - 10, 50, 0, 6.28);
        c.fill();
        c.fillStyle = '#1b1710';
        c.fillRect(W / 2 - 22, cy + 36, 44, 30);
        c.fillStyle = '#fff';
        c.globalAlpha = 0.5;
        c.beginPath();
        c.arc(W / 2 - 16, cy - 28, 14, 0, 6.28);
        c.fill();
      });
    } else if (sq.kind === 'chance') {
      c.fillStyle = '#e8812b';
      c.font = `900 230px ${FONT}`;
      c.fillText('?', W / 2, cy + 90);
    } else if (sq.kind === 'chest') {
      icon(() => {
        c.fillStyle = '#1f3f9a';
        c.fillRect(60, cy - 40, W - 120, 90);
        c.fillStyle = '#e8c25a';
        c.fillRect(60, cy - 10, W - 120, 14);
        c.fillRect(W / 2 - 14, cy - 28, 28, 40);
        c.beginPath();
        c.moveTo(60, cy - 40);
        c.quadraticCurveTo(W / 2, cy - 110, W - 60, cy - 40);
        c.fill();
      });
    } else if (sq.kind === 'tax') {
      c.fillStyle = '#7a1a26';
      c.font = `900 150px ${FONT}`;
      c.fillText('£', W / 2, cy + 60);
    } else if (grp) {
      c.font = `600 26px ${FONT}`;
      c.fillStyle = '#3a2f12';
      c.fillText(`REWARD  ×${grp.base}`, W / 2, H - 70);
      c.fillStyle = '#7a6a30';
      c.font = `600 21px ${FONT}`;
      c.fillText('Houses build to a hotel', W / 2, H - 36);
    }
    if (sq.kind === 'rail') {
      c.font = `600 24px ${FONT}`;
      c.fillStyle = '#3a2f12';
      c.fillText('REWARD × stations owned', W / 2, H - 40);
    }
  }, aniso);
}

function centreTex(aniso: number): CanvasTexture {
  const S = 1024;
  return canvasTex(S, S, (c) => {
    const g = c.createRadialGradient(S / 2, S / 2, 40, S / 2, S / 2, S * 0.7);
    g.addColorStop(0, '#12684a');
    g.addColorStop(0.6, '#0a3a2a');
    g.addColorStop(1, '#04180f');
    c.fillStyle = g;
    c.fillRect(0, 0, S, S);
    c.strokeStyle = 'rgba(232,194,90,.55)';
    for (let r = 120; r < 520; r += 60) {
      c.lineWidth = r % 120 === 0 ? 4 : 1.5;
      c.beginPath();
      c.arc(S / 2, S / 2, r, 0, 6.28);
      c.stroke();
    }
    c.lineWidth = 2;
    for (let k = 0; k < 48; k++) {
      const a = (k / 48) * 6.28;
      c.beginPath();
      c.moveTo(S / 2 + Math.cos(a) * 130, S / 2 + Math.sin(a) * 130);
      c.lineTo(S / 2 + Math.cos(a) * 500, S / 2 + Math.sin(a) * 500);
      c.strokeStyle = 'rgba(232,194,90,.14)';
      c.stroke();
    }
    c.textAlign = 'center';
    c.fillStyle = '#000';
    c.font = `900 120px ${FONT}`;
    c.fillText('GRAND', S / 2 + 4, S / 2 - 24);
    c.fillText('TOUR', S / 2 + 4, S / 2 + 104);
    const gg = c.createLinearGradient(0, S / 2 - 120, 0, S / 2 + 110);
    gg.addColorStop(0, '#fff3b0');
    gg.addColorStop(0.5, '#e8b83a');
    gg.addColorStop(1, '#8a5a08');
    c.fillStyle = gg;
    c.fillText('GRAND', S / 2, S / 2 - 28);
    c.fillText('TOUR', S / 2, S / 2 + 100);
    c.font = `700 34px ${FONT}`;
    c.fillStyle = '#e8d9a0';
    c.fillText('M A Y F A I R   ·   P A R K   L A N E', S / 2, S / 2 - 190);
    c.fillText('UNOFFICIAL DEMONSTRATION · FICTIONAL CREDITS', S / 2, S / 2 + 220);
  }, aniso);
}

function pipTex(n: number, aniso: number): CanvasTexture {
  return canvasTex(256, 256, (c) => {
    const g = c.createRadialGradient(100, 90, 20, 128, 128, 190);
    g.addColorStop(0, '#fffef6');
    g.addColorStop(1, '#e3d5a8');
    c.fillStyle = g;
    c.fillRect(0, 0, 256, 256);
    const P: Record<number, [number, number][]> = {
      1: [[0.5, 0.5]],
      2: [[0.27, 0.27], [0.73, 0.73]],
      3: [[0.27, 0.27], [0.5, 0.5], [0.73, 0.73]],
      4: [[0.27, 0.27], [0.73, 0.27], [0.27, 0.73], [0.73, 0.73]],
      5: [[0.27, 0.27], [0.73, 0.27], [0.5, 0.5], [0.27, 0.73], [0.73, 0.73]],
      6: [[0.27, 0.27], [0.73, 0.27], [0.27, 0.5], [0.73, 0.5], [0.27, 0.73], [0.73, 0.73]],
    };
    for (const [x, y] of P[n]) {
      const rg = c.createRadialGradient(x * 256 - 6, y * 256 - 6, 2, x * 256, y * 256, 26);
      rg.addColorStop(0, '#e0505a');
      rg.addColorStop(1, '#6a0f1d');
      c.fillStyle = rg;
      c.beginPath();
      c.arc(x * 256, y * 256, n === 1 ? 40 : 28, 0, 6.28);
      c.fill();
    }
  }, aniso);
}

function glowTex(): CanvasTexture {
  return canvasTex(128, 128, (c) => {
    const g = c.createRadialGradient(64, 64, 2, 64, 64, 64);
    g.addColorStop(0, 'rgba(255,230,140,.9)');
    g.addColorStop(0.5, 'rgba(255,200,80,.3)');
    g.addColorStop(1, 'rgba(255,200,80,0)');
    c.fillStyle = g;
    c.fillRect(0, 0, 128, 128);
  }, 1);
}

function textSprite(text: string, colour = '#ffe28a'): Sprite {
  const tex = canvasTex(768, 192, (c) => {
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.font = `900 108px ${FONT}`;
    c.lineWidth = 16;
    c.strokeStyle = '#2a1600';
    c.lineJoin = 'round';
    c.strokeText(text, 384, 100);
    const g = c.createLinearGradient(0, 40, 0, 150);
    g.addColorStop(0, '#fffbe0');
    g.addColorStop(0.5, colour);
    g.addColorStop(1, '#b8841a');
    c.fillStyle = g;
    c.fillText(text, 384, 100);
  }, 4);
  const sp = new Sprite(new SpriteMaterial({ map: tex, transparent: true, depthTest: false, depthWrite: false }));
  sp.scale.set(4.2, 1.05, 1);
  sp.renderOrder = 20;
  return sp;
}

const tween = (target: object, vars: gsap.TweenVars): Promise<void> =>
  new Promise((resolve) => {
    gsap.to(target, { ...vars, onComplete: () => resolve() });
  });

export class BoardScene {
  private canvas!: HTMLCanvasElement;
  private renderer!: WebGLRenderer;
  private scene = new Scene();
  private camera = new PerspectiveCamera(38, 16 / 9, 0.1, 120);
  private camTarget = new Vector3(0, 0, 0);
  private camOffset = new Vector3(0, 17, 15);
  private focus = new Vector3(0, 0, 0);
  private followToken = false;
  private token = new Group();
  private tokenGlow!: Mesh;
  private spot!: SpotLight;
  private dice: Mesh[] = [];
  private houses = new Map<number, Group>();
  private flags = new Map<number, Object3D>();
  private pos = 0;
  private running = false;
  private raf = 0;
  private last = 0;
  private ro?: ResizeObserver;
  private aborted = false;
  private tileMeshes: Mesh[] = [];
  private dust!: Group;
  private time = 0;
  private glow = glowTex();

  async preload(): Promise<void> {
    const layer = document.getElementById('board-layer');
    if (!layer) throw new Error('board layer missing');
    this.canvas = document.createElement('canvas');
    this.canvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block';
    layer.appendChild(this.canvas);
    const high = perfLevel() >= 2;
    this.renderer = new WebGLRenderer({ canvas: this.canvas, antialias: high, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, high ? 2 : 1.25));
    this.renderer.toneMapping = ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.15;
    this.renderer.outputColorSpace = SRGBColorSpace;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = PCFSoftShadowMap;
    const pm = new PMREMGenerator(this.renderer);
    this.scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene.environmentIntensity = 0.55;
    this.build(high);
    this.resize();
    this.ro = new ResizeObserver(() => this.resize());
    this.ro.observe(layer);
    this.renderer.compile(this.scene, this.camera);
    this.renderOnce();
  }

  private resize() {
    const w = this.canvas.parentElement!.clientWidth;
    const h = this.canvas.parentElement!.clientHeight;
    if (!w || !h) return;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    // Portrait screens need a wider vertical field to fit the board.
    this.camera.fov = w / h < 1 ? 56 : 38;
    this.camera.updateProjectionMatrix();
  }

  private build(high: boolean) {
    const aniso = Math.min(8, this.renderer.capabilities.getMaxAnisotropy());
    const s = this.scene;
    s.background = canvasTex(8, 512, (c) => {
      const g = c.createLinearGradient(0, 0, 0, 512);
      g.addColorStop(0, '#02100c');
      g.addColorStop(0.55, '#0a2a20');
      g.addColorStop(1, '#2a0d14');
      c.fillStyle = g;
      c.fillRect(0, 0, 8, 512);
    }, 1);
    s.fog = new Fog(0x06180f, 26, 70);
    s.add(new AmbientLight(0xffe9c8, 0.55));

    const key = new DirectionalLight(0xffe2b0, 2.1);
    key.position.set(-8, 16, 10);
    key.castShadow = true;
    key.shadow.mapSize.set(high ? 2048 : 1024, high ? 2048 : 1024);
    const sc = key.shadow.camera;
    sc.left = -12;
    sc.right = 12;
    sc.top = 12;
    sc.bottom = -12;
    sc.near = 1;
    sc.far = 50;
    key.shadow.bias = -0.0004;
    s.add(key);
    const rim = new PointLight(0x69ffc9, 40, 40, 2);
    rim.position.set(10, 7, -10);
    s.add(rim);
    const warm = new PointLight(0xffa860, 50, 40, 2);
    warm.position.set(-10, 6, 9);
    s.add(warm);
    this.spot = new SpotLight(0xfff0c0, 90, 18, 0.6, 0.6, 1.6);
    this.spot.position.set(0, 8, 0);
    s.add(this.spot, this.spot.target);

    // Table and slab
    const gold = new MeshStandardMaterial({ color: 0xe0b040, metalness: 1, roughness: 0.28 });
    const wood = new MeshStandardMaterial({ color: 0x3a160c, metalness: 0.2, roughness: 0.45 });
    const slab = new Mesh(new BoxGeometry(HALF * 2 + 0.8, 0.5, HALF * 2 + 0.8), wood);
    slab.position.y = -0.3;
    slab.receiveShadow = true;
    slab.castShadow = true;
    s.add(slab);
    const trimGeo = (w: number, d: number) => new BoxGeometry(w, 0.1, d);
    [[0, HALF + 0.38, HALF * 2 + 0.8, 0.1], [0, -HALF - 0.38, HALF * 2 + 0.8, 0.1], [HALF + 0.38, 0, 0.1, HALF * 2 + 0.8], [-HALF - 0.38, 0, 0.1, HALF * 2 + 0.8]].forEach(([x, z, w, d]) => {
      const m = new Mesh(trimGeo(w, d), gold);
      m.position.set(x, -0.02, z);
      s.add(m);
    });
    const ground = new Mesh(new CircleGeometry(60, 48), new MeshStandardMaterial({ color: 0x07140f, roughness: 0.35, metalness: 0.6 }));
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = -0.56;
    ground.receiveShadow = true;
    s.add(ground);

    // Centre
    const centre = new Mesh(new PlaneGeometry(9.5, 9.5), new MeshBasicMaterial({ map: centreTex(aniso) }));
    centre.rotation.x = -Math.PI / 2;
    centre.position.y = 0.012;
    s.add(centre);

    // Tiles
    const edge = new MeshStandardMaterial({ color: 0xd9c98c, roughness: 0.5, metalness: 0.2 });
    SQUARES.forEach((sq) => {
      const corner = sq.index % 10 === 0;
      const tex = drawTile(sq, aniso);
      const top = new MeshStandardMaterial({ map: tex, roughness: 0.38, metalness: 0.05 });
      const mats: Material[] = [edge, edge, top, edge, edge, edge];
      const m = new Mesh(new BoxGeometry(corner ? CORNER - 0.04 : TILE - 0.04, 0.14, corner ? CORNER - 0.04 : CORNER - 0.04), mats);
      const c = tileCentre(sq.index);
      m.position.set(c.x, 0, c.z);
      m.rotation.y = tileRotation(sq.index);
      m.receiveShadow = true;
      m.castShadow = true;
      s.add(m);
      this.tileMeshes.push(m);
    });

    // Card piles
    const pile = (x: number, z: number, rot: number, colA: string, label: string) => {
      const tex = canvasTex(256, 160, (c) => {
        c.fillStyle = colA;
        c.fillRect(0, 0, 256, 160);
        c.strokeStyle = '#f6e9b8';
        c.lineWidth = 8;
        c.strokeRect(10, 10, 236, 140);
        c.fillStyle = '#fff6d8';
        c.textAlign = 'center';
        c.font = `900 30px ${FONT}`;
        label.split('|').forEach((l, k) => c.fillText(l, 128, 70 + k * 44));
      }, aniso);
      const g = new Group();
      for (let k = 0; k < 6; k++) {
        const card = new Mesh(new BoxGeometry(2.3, 0.05, 1.45), new MeshStandardMaterial({ color: 0xf2e8c8, roughness: 0.6 }));
        card.position.y = 0.05 + k * 0.055;
        card.rotation.y = (k % 2 ? 0.03 : -0.02) * k;
        card.castShadow = true;
        g.add(card);
      }
      const faceMesh = new Mesh(new PlaneGeometry(2.3, 1.45), new MeshStandardMaterial({ map: tex, roughness: 0.5 }));
      faceMesh.rotation.x = -Math.PI / 2;
      faceMesh.position.y = 0.05 + 6 * 0.055 + 0.002;
      g.add(faceMesh);
      g.position.set(x, 0.05, z);
      g.rotation.y = rot;
      g.scale.setScalar(0.75);
      s.add(g);
    };
    pile(-3.5, -3.9, 0.5, '#e8812b', 'CHANCE');
    pile(3.5, 3.9, 0.5 + Math.PI, '#1f3f9a', 'COMMUNITY|CHEST');

    // Token: a gold top hat
    const gMat = new MeshStandardMaterial({ color: 0xf2c14e, metalness: 1, roughness: 0.2, envMapIntensity: 1.6 });
    const profile = [
      new Vector2(0, 0), new Vector2(0.4, 0), new Vector2(0.43, 0.03), new Vector2(0.66, 0.05), new Vector2(0.68, 0.09),
      new Vector2(0.64, 0.14), new Vector2(0.34, 0.17), new Vector2(0.32, 0.22), new Vector2(0.31, 0.7), new Vector2(0.34, 0.75), new Vector2(0.3, 0.8), new Vector2(0, 0.8),
    ];
    const hat = new Mesh(new LatheGeometry(profile, 40), gMat);
    hat.castShadow = true;
    const band = new Mesh(new TorusGeometry(0.325, 0.045, 12, 40), new MeshStandardMaterial({ color: 0x8f1428, metalness: 0.3, roughness: 0.35 }));
    band.rotation.x = Math.PI / 2;
    band.position.y = 0.3;
    this.token.add(hat, band);
    this.token.scale.setScalar(1.15);
    this.token.position.copy(tileCentre(0));
    s.add(this.token);
    this.tokenGlow = new Mesh(new CircleGeometry(1.0, 32), new MeshBasicMaterial({ map: this.glow, transparent: true, blending: AdditiveBlending, depthWrite: false }));
    this.tokenGlow.rotation.x = -Math.PI / 2;
    s.add(this.tokenGlow);

    // Dice
    const mats = [3, 4, 1, 6, 2, 5].map((n) => new MeshStandardMaterial({ map: pipTex(n, aniso), roughness: 0.3, metalness: 0.1 }));
    for (let i = 0; i < 2; i++) {
      const d = new Mesh(new RoundedBoxGeometry(0.9, 0.9, 0.9, 4, 0.12), mats);
      d.castShadow = true;
      d.visible = false;
      this.dice.push(d);
      s.add(d);
    }

    // Floating dust
    this.dust = new Group();
    for (let i = 0; i < (high ? 70 : 24); i++) {
      const m = new Mesh(new CircleGeometry(0.05 + Math.random() * 0.07, 6), new MeshBasicMaterial({ color: 0xffe28a, transparent: true, opacity: 0.5, blending: AdditiveBlending, depthWrite: false }));
      m.position.set((Math.random() - 0.5) * 24, Math.random() * 9 + 0.5, (Math.random() - 0.5) * 24);
      m.userData.sp = 0.1 + Math.random() * 0.3;
      m.userData.ph = Math.random() * 6.28;
      this.dust.add(m);
    }
    s.add(this.dust);
    this.camera.position.set(0, 17, 15);
  }

  // ----------------------------------------------------------------------------------------------------
  // Rendering loop
  // ----------------------------------------------------------------------------------------------------
  private renderOnce() {
    this.camera.position.copy(this.camTarget).add(this.camOffset);
    this.camera.lookAt(this.camTarget);
    this.renderer.render(this.scene, this.camera);
  }

  private startLoop() {
    if (this.running) return;
    this.running = true;
    this.last = performance.now();
    const loop = (t: number) => {
      if (!this.running) return;
      this.raf = requestAnimationFrame(loop);
      const dt = Math.min(0.05, (t - this.last) / 1000);
      this.last = t;
      this.time += dt;
      const target = this.followToken ? this.token.position : this.focus;
      this.camTarget.lerp(target, 1 - Math.pow(0.0008, dt));
      this.spot.position.set(this.token.position.x - 2, 8, this.token.position.z + 3);
      this.spot.target.position.copy(this.token.position);
      this.spot.target.updateMatrixWorld();
      this.tokenGlow.position.set(this.token.position.x, 0.09, this.token.position.z);
      const gs = 1 + Math.sin(this.time * 3) * 0.08;
      this.tokenGlow.scale.setScalar(gs * 1.2);
      this.token.rotation.y += dt * 0.7;
      this.dust.children.forEach((m) => {
        m.position.y += m.userData.sp * dt;
        m.position.x += Math.sin(this.time * 0.6 + m.userData.ph) * dt * 0.2;
        if (m.position.y > 10) m.position.y = 0.4;
        m.lookAt(this.camera.position);
      });
      this.renderOnce();
    };
    this.raf = requestAnimationFrame(loop);
  }

  private stopLoop() {
    this.running = false;
    cancelAnimationFrame(this.raf);
  }

  // ----------------------------------------------------------------------------------------------------
  // Lifecycle
  // ----------------------------------------------------------------------------------------------------
  async enter(): Promise<void> {
    this.aborted = false;
    this.resetBoard();
    const layer = this.canvas.parentElement!;
    layer.style.display = 'block';
    this.resize();
    this.camOffset.set(0, 24, 18);
    this.focus.set(0, 0, 0);
    this.followToken = false;
    this.camTarget.set(0, 0, 0);
    this.startLoop();
    gsap.fromTo(layer, { opacity: 0 }, { opacity: 1, duration: 1.1, ease: 'power2.out' });
    await tween(this.camOffset, { x: 0, y: 15, z: 14, duration: 2.2, ease: 'power2.inOut' });
    this.followToken = true;
    await tween(this.camOffset, { x: 0, y: 8.5, z: 9.5, duration: 1.3, ease: 'power2.inOut' });
  }

  async exit(): Promise<void> {
    const layer = this.canvas.parentElement!;
    await tween(layer.style, { opacity: 0, duration: 0.8, ease: 'power2.in' });
    layer.style.display = 'none';
    this.stopLoop();
  }

  abort() {
    this.aborted = true;
    if (!this.canvas) return;
    const layer = this.canvas.parentElement!;
    gsap.killTweensOf(layer);
    gsap.killTweensOf(this.camOffset);
    layer.style.display = 'none';
    layer.style.opacity = '1';
    this.stopLoop();
  }

  private resetBoard() {
    this.houses.forEach((g) => this.scene.remove(g));
    this.houses.clear();
    this.flags.forEach((f) => this.scene.remove(f));
    this.flags.clear();
    this.pos = 0;
    this.token.position.copy(tileCentre(0));
    this.dice.forEach((d) => (d.visible = false));
  }

  // ----------------------------------------------------------------------------------------------------
  // Building blocks
  // ----------------------------------------------------------------------------------------------------
  private marker(sq: number, level: number) {
    let g = this.houses.get(sq);
    if (!g) {
      g = new Group();
      const c = tileCentre(sq);
      g.position.set(c.x, 0.07, c.z);
      g.rotation.y = tileRotation(sq);
      this.scene.add(g);
      this.houses.set(sq, g);
    }
    while (g.children.length) g.remove(g.children[0]);
    if (level <= 0) return g;
    const greenM = new MeshStandardMaterial({ color: 0x1f9a5a, roughness: 0.4, metalness: 0.2 });
    const roofM = new MeshStandardMaterial({ color: 0x0c5a36, roughness: 0.5 });
    const redM = new MeshStandardMaterial({ color: 0xc4262e, roughness: 0.35, metalness: 0.25 });
    const goldM = new MeshStandardMaterial({ color: 0xe8b83a, metalness: 1, roughness: 0.25 });
    if (level >= 5) {
      const body = new Mesh(new BoxGeometry(0.9, 0.5, 0.36), redM);
      body.position.set(0, 0.25, -0.76);
      const roof = new Mesh(new BoxGeometry(0.98, 0.07, 0.42), goldM);
      roof.position.set(0, 0.54, -0.76);
      body.castShadow = true;
      g.add(body, roof);
    } else {
      for (let h = 0; h < level; h++) {
        const x = -0.42 + h * 0.28;
        const body = new Mesh(new BoxGeometry(0.2, 0.17, 0.2), greenM);
        body.position.set(x, 0.085, -0.76);
        const roof = new Mesh(new ConeGeometry(0.17, 0.12, 4), roofM);
        roof.rotation.y = Math.PI / 4;
        roof.position.set(x, 0.23, -0.76);
        body.castShadow = true;
        g.add(body, roof);
      }
    }
    return g;
  }

  private flag(sq: number) {
    if (this.flags.has(sq)) return;
    const grp = new Group();
    const c = tileCentre(sq);
    const pole = new Mesh(new CylinderGeometry(0.014, 0.014, 0.55, 6), new MeshStandardMaterial({ color: 0xe8b83a, metalness: 1, roughness: 0.3 }));
    pole.position.y = 0.28;
    const flag = new Mesh(new PlaneGeometry(0.3, 0.2), new MeshStandardMaterial({ color: 0xe8b83a, metalness: 0.6, roughness: 0.3, side: DoubleSide }));
    flag.position.set(0.16, 0.48, 0);
    grp.add(pole, flag);
    const rot = tileRotation(sq);
    const off = new Vector3(0.4, 0, 0.7).applyAxisAngle(new Vector3(0, 1, 0), rot);
    grp.position.set(c.x + off.x, 0.07, c.z + off.z);
    grp.scale.setScalar(0.001);
    this.scene.add(grp);
    this.flags.set(sq, grp);
    gsap.to(grp.scale, { x: 1, y: 1, z: 1, duration: 0.6, ease: 'back.out(2.2)' });
  }

  private float(text: string, at: Vector3, colour?: string) {
    const sp = textSprite(text, colour);
    sp.position.copy(at).add(new Vector3(0, 1.1, 0));
    sp.scale.multiplyScalar(0.01);
    this.scene.add(sp);
    gsap.timeline({ onComplete: () => { this.scene.remove(sp); (sp.material as SpriteMaterial).map?.dispose(); sp.material.dispose(); } })
      .to(sp.scale, { x: 4.2, y: 1.05, duration: 0.35, ease: 'back.out(2)' }, 0)
      .to(sp.position, { y: at.y + 3.2, duration: 1.8, ease: 'power1.out' }, 0)
      .to(sp.material, { opacity: 0, duration: 0.5 }, 1.3);
  }

  private ring(at: Vector3, colour = 0xffd45a) {
    const r = new Mesh(new RingGeometry(0.2, 0.28, 40), new MeshBasicMaterial({ color: colour, transparent: true, opacity: 0.9, blending: AdditiveBlending, depthWrite: false, side: DoubleSide }));
    r.rotation.x = -Math.PI / 2;
    r.position.set(at.x, 0.12, at.z);
    this.scene.add(r);
    gsap.to(r.scale, { x: 5, y: 5, z: 5, duration: 0.9, ease: 'power2.out' });
    gsap.to(r.material, { opacity: 0, duration: 0.9, onComplete: () => { this.scene.remove(r); } });
  }

  private glowTile(sq: number, colour = 0xffd45a) {
    const m = this.tileMeshes[sq];
    const mat = (m.material as MeshStandardMaterial[])[2];
    mat.emissive = new Color(colour);
    gsap.fromTo(mat, { emissiveIntensity: 0 }, { emissiveIntensity: 0.55, duration: 0.35, yoyo: true, repeat: 3, ease: 'sine.inOut', onComplete: () => { mat.emissiveIntensity = 0; } });
    this.ring(tileCentre(sq), colour);
  }

  private async cam(offset: [number, number, number], dur = 0.9, focus?: Vector3) {
    if (focus) {
      this.followToken = false;
      this.focus.copy(focus);
    } else this.followToken = true;
    await tween(this.camOffset, { x: offset[0], y: offset[1], z: offset[2], duration: reducedMotion() ? 0.01 : dur, ease: 'power2.inOut' });
  }

  private async throwDice(values: [number, number], turbo: boolean) {
    audio.diceRoll(turbo ? 0.9 : 1.35);
    const dur = turbo ? 0.9 : 1.35;
    const spots = [new Vector3(-0.9, 0.52, 0.8), new Vector3(0.9, 0.52, -0.5)];
    const quatFor = (v: number): Quaternion => {
      const e = new Euler();
      const base: Record<number, [number, number, number]> = { 1: [0, 0, 0], 6: [Math.PI, 0, 0], 3: [0, 0, Math.PI / 2], 4: [0, 0, -Math.PI / 2], 2: [-Math.PI / 2, 0, 0], 5: [Math.PI / 2, 0, 0] };
      e.set(...base[v]);
      const q = new Quaternion().setFromEuler(e);
      const yaw = new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), (Math.random() - 0.5) * 1.2);
      return yaw.multiply(q);
    };
    await this.cam([0, 11, 8.5], 0.7, new Vector3(0, 0, 0));
    const ps: Promise<void>[] = [];
    this.dice.forEach((d, i) => {
      d.visible = true;
      const start = new Vector3(-4 + i * 0.8, 7 + i, 8 + i);
      d.position.copy(start);
      const targetE = new Euler().setFromQuaternion(quatFor(values[i]));
      d.rotation.set(targetE.x + Math.PI * 2 * (2 + i), targetE.y + Math.PI * 2 * 3, targetE.z + Math.PI * 2 * 2);
      ps.push(
        tween(d.position, { x: spots[i].x, z: spots[i].z, duration: dur, ease: 'power2.out' }),
        tween(d.position, { y: spots[i].y, duration: dur, ease: 'bounce.out' }),
        tween(d.rotation, { x: targetE.x, y: targetE.y, z: targetE.z, duration: dur, ease: 'power2.out' }),
      );
    });
    await Promise.all(ps);
    audio.land();
    this.ring(new Vector3(0, 0, 0.2), 0xfff0b0);
  }

  private async hopTo(from: number, steps: number, turbo: boolean, k0 = 0) {
    const d = turbo ? 0.15 : 0.26;
    for (let s = 1; s <= steps; s++) {
      const idx = (from + s) % 40;
      const c = tileCentre(idx);
      audio.step(k0 + s);
      await Promise.all([
        tween(this.token.position, { x: c.x, z: c.z, duration: d, ease: 'none' }),
        tween(this.token.position, { y: 0.07 + 0.55, duration: d / 2, ease: 'sine.out', yoyo: true, repeat: 1 }),
      ]);
      this.pos = idx;
    }
    this.token.position.y = 0.07;
    audio.land();
  }

  private async slideTo(to: number) {
    const c = tileCentre(to);
    await Promise.all([
      tween(this.token.position, { x: c.x, z: c.z, duration: 0.9, ease: 'power2.inOut' }),
      tween(this.token.position, { y: 2.2, duration: 0.45, ease: 'sine.out', yoyo: true, repeat: 1 }),
    ]);
    this.token.position.y = 0.07;
    this.pos = to;
    audio.land();
  }

  // ----------------------------------------------------------------------------------------------------
  // The tour
  // ----------------------------------------------------------------------------------------------------
  async run(res: TourResult, _stake: number, h: TourHooks, turbo = false): Promise<void> {
    let prevTotal = 0;
    let rollNo = 0;
    const owned: Record<number, number> = {};
    const pay = (ev: TourEvent) => {
      const delta = ev.totalAfter - prevTotal;
      prevTotal = ev.totalAfter;
      if (delta > 0) h.credit(delta);
    };
    const stamp = (ev: TourEvent, extra: Partial<TourHud> = {}) =>
      h.hud({ rollsLeft: ev.rollsLeftAfter, mult: ev.multAfter, total: ev.totalAfter, pot: ev.potAfter, owned: { ...owned }, ...extra });
    const banner = async (text: string, sub: string | null, ms: number) => {
      h.hud({ banner: text, sub });
      await h.sleep(turbo ? ms * 0.6 : ms);
      h.alive();
    };
    const at = () => tileCentre(this.pos);

    await h.sleep(500);
    for (const ev of res.events) {
      if (this.aborted) return;
      h.alive();
      switch (ev.type) {
        case 'roll': {
          rollNo++;
          h.hud({ banner: null, sub: `Roll ${rollNo} of ${res.rollsAwarded}`, canRoll: false });
          await this.cam([0, 9, 9.5], 0.6, new Vector3(0, 0, 0));
          h.hud({ banner: 'ROLL THE DICE', sub: null });
          await h.waitRoll();
          h.hud({ banner: null });
          await this.throwDice(ev.dice, turbo);
          h.alive();
          stamp(ev, { banner: `${ev.dice[0]} + ${ev.dice[1]} = ${ev.dice[0] + ev.dice[1]}`, sub: null });
          await h.sleep(turbo ? 350 : 650);
          this.dice.forEach((d) => gsap.to(d.scale, { x: 0.01, y: 0.01, z: 0.01, duration: 0.35, onComplete: () => { d.visible = false; d.scale.setScalar(1); } }));
          await this.cam([0, 6.4, 6.4], 0.7);
          await this.hopTo(ev.from, ev.dice[0] + ev.dice[1], turbo, rollNo);
          h.alive();
          break;
        }
        case 'move': {
          if (ev.reason === 'jail') {
            await banner('GO TO JAIL', 'No penalty: your tour continues from the jail square', 1200);
            await this.slideTo(ev.to);
          } else {
            const steps = (ev.to - ev.from + 40) % 40;
            await this.hopTo(ev.from, steps, true);
          }
          stamp(ev);
          break;
        }
        case 'salary': {
          pay(ev);
          audio.coins(8, 0.6);
          this.float(`+${gbp(ev.amount)}`, tileCentre(0));
          await banner(ev.landed ? 'LANDED ON GO' : 'PASSED GO', `Salary ${gbp(ev.amount)}${ev.landed ? ' and multiplier +1' : ''}`, 1100);
          stamp(ev);
          break;
        }
        case 'acquire': {
          const sq = SQUARES[ev.square];
          owned[ev.square] = 0;
          await this.cam([1.6, 3.6, 4.6], 0.8, tileCentre(ev.square));
          this.glowTile(ev.square);
          this.flag(ev.square);
          audio.card();
          pay(ev);
          audio.coins(6, 0.5);
          this.float(`+${gbp(ev.amount)}`, tileCentre(ev.square));
          const grp = sq.group ? GROUPS[sq.group] : null;
          stamp(ev, { banner: `${sq.name.toUpperCase()} ACQUIRED`, sub: grp ? `${grp.name} group · reward ${gbp(ev.amount)}` : null });
          await h.sleep(turbo ? 700 : 1500);
          await this.cam([0, 6.4, 6.4], 0.7);
          break;
        }
        case 'develop': {
          const sq = SQUARES[ev.square];
          owned[ev.square] = ev.level;
          await this.cam([1.6, 3.4, 4.2], 0.8, tileCentre(ev.square));
          const g = this.marker(ev.square, ev.level);
          g.scale.set(1, 0.01, 1);
          audio.hammer();
          await tween(g.scale, { y: 1, duration: 0.5, ease: 'back.out(2.4)' });
          this.ring(tileCentre(ev.square), ev.level >= 5 ? 0xff6a6a : 0x6affb0);
          pay(ev);
          audio.coins(ev.level >= 5 ? 14 : 7, 0.7);
          this.float(`+${gbp(ev.amount)}`, tileCentre(ev.square), ev.level >= 5 ? '#ff9a8a' : '#ffe28a');
          stamp(ev, { banner: ev.level >= 5 ? `HOTEL ON ${sq.name.toUpperCase()}` : `HOUSE ${ev.level} ON ${sq.name.toUpperCase()}`, sub: `Development reward ${gbp(ev.amount)}` });
          if (ev.level >= 5) audio.levelUp();
          await h.sleep(turbo ? 700 : 1500);
          await this.cam([0, 6.4, 6.4], 0.7);
          break;
        }
        case 'rail': {
          owned[ev.square] = 0;
          this.glowTile(ev.square, 0x9ad0ff);
          this.flag(ev.square);
          pay(ev);
          audio.coins(8, 0.6);
          this.float(`+${gbp(ev.amount)}`, at());
          stamp(ev, { banner: ev.fresh ? 'STATION ACQUIRED' : 'STATION VISITED', sub: `${ev.owned} of 4 stations owned · ${gbp(ev.amount)}` });
          await h.sleep(turbo ? 600 : 1300);
          break;
        }
        case 'utility': {
          owned[ev.square] = 0;
          this.glowTile(ev.square, 0xfff09a);
          this.flag(ev.square);
          pay(ev);
          audio.coins(6, 0.5);
          this.float(`+${gbp(ev.amount)}`, at());
          stamp(ev, { banner: 'UTILITY', sub: `Dice total ${ev.pips} × ${ev.owned} owned × 0.5 = ${gbp(ev.amount)}` });
          await h.sleep(turbo ? 600 : 1300);
          break;
        }
        case 'setBonus': {
          pay(ev);
          audio.win('big');
          audio.coins(24, 1.4);
          this.float(`SET +${gbp(ev.amount)}`, at(), '#9affc8');
          stamp(ev, { banner: `${GROUPS[ev.group].name.toUpperCase()} SET COMPLETE`, sub: `Set bonus ${gbp(ev.amount)}` });
          await h.sleep(turbo ? 800 : 1700);
          break;
        }
        case 'jackpotDraw': {
          const level = ev.level;
          await this.cam([0.6, 2.9, 3.8], 0.9, tileCentre(ev.square));
          const chance = Math.round(JACKPOTS[level].drawChance * 1000) / 10;
          stamp(ev, { banner: `${JACKPOTS[level].label.toUpperCase()} JACKPOT DRAW`, sub: `${JACKPOTS[level].property}: ${chance}% chance on every landing` });
          audio.anticipation(2);
          this.glowTile(ev.square, 0xffe28a);
          await h.sleep(turbo ? 900 : 1800);
          if (ev.hit) {
            pay(ev);
            await h.jackpot(level, ev.amount);
            stamp(ev, { banner: `${JACKPOTS[level].label.toUpperCase()} JACKPOT!`, sub: gbp(ev.amount) });
            await h.sleep(600);
          } else {
            stamp(ev, { banner: 'NO JACKPOT THIS TIME', sub: 'The property reward is still yours' });
            await h.sleep(turbo ? 500 : 1000);
          }
          await this.cam([0, 6.4, 6.4], 0.7);
          break;
        }
        case 'card': {
          const title = ev.deck === 'chance' ? 'CHANCE' : 'COMMUNITY CHEST';
          audio.card();
          stamp(ev, { banner: title, sub: ev.card.text });
          if (ev.amount > 0) {
            pay(ev);
            audio.coins(10, 0.8);
            this.float(`+${gbp(ev.amount)}`, at());
          }
          await h.sleep(turbo ? 900 : 2100);
          break;
        }
        case 'multiplier': {
          audio.levelUp();
          this.ring(at(), 0x9affc8);
          this.float(`×${ev.value}`, at(), '#9affc8');
          stamp(ev, { banner: `MULTIPLIER ×${ev.value}`, sub: 'Applies to every reward that follows' });
          await h.sleep(turbo ? 600 : 1200);
          break;
        }
        case 'extraRoll': {
          audio.levelUp();
          stamp(ev, { banner: 'EXTRA ROLL', sub: 'One more turn added' });
          await h.sleep(turbo ? 500 : 1000);
          break;
        }
        case 'pot': {
          pay(ev);
          audio.win('good');
          audio.coins(20, 1.2);
          this.float(`POT +${gbp(ev.amount)}`, at());
          stamp(ev, { banner: 'FREE PARKING', sub: `You collect the pot: ${gbp(ev.amount)}` });
          await h.sleep(turbo ? 800 : 1700);
          break;
        }
        case 'nothing': {
          const sq = SQUARES[ev.square];
          stamp(ev, { banner: sq.kind === 'tax' ? 'TAX HOLIDAY' : sq.kind === 'jail' ? 'JUST VISITING' : sq.name.toUpperCase(), sub: sq.kind === 'tax' ? 'No reward on this square' : null });
          await h.sleep(turbo ? 400 : 800);
          break;
        }
      }
      stamp(ev);
    }
    h.hud({ banner: 'TOUR COMPLETE', sub: null, canRoll: false });
    await h.sleep(1400);
    await this.cam([0, 17, 14], 1.2, new Vector3(0, 0, 0));
  }
}
