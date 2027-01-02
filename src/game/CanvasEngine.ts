import {
  BOSS_ROSTER_16,
  DIFFICULTIES,
  DRONES,
  getEquippedPetSkin,
  getEquippedSkinForHero,
  getGearSetTier,
  getStageClearKey,
  getTodayDailyModifier,
  HEROES,
  HERO_SKINS,
  PETS,
  RELICS,
  STAGE_ENEMY_ROSTER,
  STAGES,
  UPGRADE_POOL,
  WEAPONS
} from '../constants';
import {
  createPlatformImage,
  getPlatformPixelRatio,
  platformVibrate,
  resolveAssetUrl,
  startDouyinBattleRecord
} from '../platform';
import type {
  DroneDef,
  EnchantKind,
  GameState,
  GemStatType,
  HeroDef,
  HeroSkinDef,
  HudSnapshot,
  PetDef,
  SaveData,
  StageDef,
  UpgradeDef,
  WeaponDef,
  ZombieKind
} from '../types';
import { SoundEngine } from '../audio/SoundEngine';

// Polyfill CanvasRenderingContext2D.roundRect for Android 7-11 WebViews / Emulators (Chromium < 99)!
if (typeof CanvasRenderingContext2D !== 'undefined' && !CanvasRenderingContext2D.prototype.roundRect) {
  CanvasRenderingContext2D.prototype.roundRect = function (
    this: CanvasRenderingContext2D,
    x: number,
    y: number,
    w: number,
    h: number,
    radii?: number | DOMPointInit | Iterable<number | DOMPointInit>
  ) {
    const rRaw = typeof radii === 'number' ? radii : Array.isArray(radii) ? Number(radii[0] || 0) : 6;
    const r = Math.max(0, Math.min(rRaw, Math.abs(w) / 2, Math.abs(h) / 2));
    this.moveTo(x + r, y);
    this.arcTo(x + w, y, x + w, y + h, r);
    this.arcTo(x + w, y + h, x, y + h, r);
    this.arcTo(x, y + h, x, y, r);
    this.arcTo(x, y, x + w, y, r);
    this.closePath();
    return this;
  } as typeof CanvasRenderingContext2D.prototype.roundRect;
}

// Logical 9:16 HD stage coordinates (crisp on both desktop vertical stage & mobile!)
export const STAGE_W = 540;
export const STAGE_H = 960;
const ROAD_LEFT = 46;
const ROAD_RIGHT = STAGE_W - 46;
const WALL_Y = 780;
const HERO_X = STAGE_W / 2;
const HERO_Y = 842;

interface Bullet {
  x: number;
  y: number;
  vx: number;
  vy: number;
  damage: number;
  radius: number;
  life: number;
  pierce: number;
  hitIds: Set<number>;
  kind: 'normal' | 'split' | 'thermo' | 'cryo' | 'acid';
  aoeRadius?: number;
  freezeDuration?: number;
  incendiary?: boolean;
  knockback?: number;
  weaponColor?: string;
  sourceLabel?: string;
  angle: number;
}

interface Zombie {
  id: number;
  kind: ZombieKind;
  x: number;
  y: number;
  hp: number;
  maxHp: number;
  shieldHp?: number;
  shieldMaxHp?: number;
  speed: number;
  radius: number;
  size: number;
  wallDamage: number;
  xpValue: number;
  scoreValue: number;
  creditValue: number;
  attackTimer: number;
  flashTimer: number;
  freezeTimer: number;
  burnTimer: number;
  burnDps: number;
  poisonTimer?: number;
  poisonDps?: number;
  hasteTimer?: number;
  slowTimer?: number;
  reflectTimer?: number;
  skillCd?: number;
  bossSkill?: 'laser_beam' | 'rage_dash' | 'portal_summon' | 'hazard_zone';
  laserTelegraphTimer?: number;
  laserTargetX?: number;
  rageDashed?: boolean;
  stunTimer: number;
  blinkTimer?: number;
  isBoss: boolean;
  isElite?: boolean;
  isFlying?: boolean;
  bossName?: string;
}

interface FallingMeteor {
  sx: number;
  sy: number;
  tx: number;
  ty: number;
  delay: number;
  t: number;
  dur: number;
  radius: number;
  dmg: number;
  lv: number;
  hasBlackhole: boolean;
  isWukong: boolean;
  color: string;
  beamColor: string;
  label: string;
  isFirst: boolean;
}

interface BladeSlashVfx {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  color: string;
  accent: string;
  life: number;
  maxLife: number;
}

interface AirstrikeJetVfx {
  x: number;
  y: number;
  vy: number;
  life: number;
  maxLife: number;
}

interface PetProjectile {
  kind: 'phoenix_fireball' | 'frost_feather' | 'titan_shell' | 'fox_starfire';
  sx: number;
  sy: number;
  ctrlX: number;
  ctrlY: number;
  tx: number;
  ty: number;
  x: number;
  y: number;
  prevX: number;
  prevY: number;
  t: number;
  dur: number;
  delay: number;
  dmg: number;
  crit: boolean;
  splashR: number;
  petName: string;
  targetId?: number;
}

interface PetBeamVfx {
  kind: 'void_twin_laser' | 'qinglong_breath' | 'xuanwu_bagua' | 'xuanwu_heal' | 'frost_star' | 'fox_star';
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  radius: number;
  life: number;
  maxLife: number;
  color: string;
  accent: string;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  alpha: number;
  life: number;
  maxLife: number;
  additive?: boolean;
  kind?: 'spark' | 'smoke' | 'ring' | 'star' | 'shell' | 'frost';
  rot?: number;
  vrot?: number;
}

interface FireZone {
  x: number;
  y: number;
  radius: number;
  dps: number;
  life: number;
  maxLife: number;
  tickTimer: number;
  crater?: boolean;
  craterColor?: string;
}

interface LightningVfx {
  segments: { x1: number; y1: number; x2: number; y2: number }[];
  life: number;
  maxLife: number;
  color: string;
}

interface LaserBeamVfx {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  width: number;
  life: number;
  maxLife: number;
}

interface TruckEntity {
  x: number;
  y: number;
  damage: number;
  hitIds: Set<number>;
  jolt?: number;
  lastHitSfx?: number;
}

interface TornadoEntity {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  dps: number;
  life: number;
  tickTimer: number;
}

interface SupplyCrate {
  x: number;
  y: number;
  targetY: number;
  hp: number;
  life: number;
  isSkillChest?: boolean;
}

interface LandMine {
  x: number;
  y: number;
  radius: number;
  damage: number;
  life: number;
}

interface OrbitalPillarVfx {
  x: number;
  y: number;
  radius: number;
  life: number;
  maxLife: number;
}

interface DamageText {
  x: number;
  y: number;
  vy: number;
  text: string;
  color: string;
  crit: boolean;
  life: number;
  maxLife: number;
}

export interface EngineCallbacks {
  onHudUpdate: (hud: HudSnapshot) => void;
  onLevelUpChoices: (choices: UpgradeDef[]) => void;
  onReviveOffer?: () => void;
  onAfterRender?: (ctx: CanvasRenderingContext2D) => void;
  onGameOver: (summary: {
    score: number;
    wave: number;
    kills: number;
    level: number;
    goldEarned: number;
    creditsEarned: number;
    isNewBest: boolean;
    victory: boolean;
    stars: number;
    firstClearBonus: number;
    bossRushDamage?: number;
  }) => void;
}

type AssetKey =
  | 'highway'
  | 'bg_frost'
  | 'bg_toxic'
  | 'bg_void'
  | 'bg_lava'
  | 'bg_cyber'
  | 'bg_desert'
  | 'bg_cosmos'
  | 'wall'
  | 'hero'
  | 'hero_pyro'
  | 'hero_frost'
  | 'hero_void'
  | 'hero_sakura'
  | 'hero_stella'
  | 'hero_swordlord'
  | 'hero_feitian'
  | 'hero_wukong'
  | 'hero_change'
  | 'hero_vanguard_back'
  | 'hero_pyro_back'
  | 'hero_frost_back'
  | 'hero_void_back'
  | 'hero_valkyrie_back'
  | 'hero_alchemist_back'
  | 'hero_sakura_back'
  | 'hero_stella_back'
  | 'hero_swordlord_back'
  | 'hero_feitian_back'
  | 'hero_wukong_back'
  | 'hero_change_back'
  | 'skin_vanguard_knight_back'
  | 'skin_phantom_back'
  | 'skin_reaper_back'
  | 'skin_pyro_demon_back'
  | 'skin_frostqueen_back'
  | 'skin_frost_witch_back'
  | 'skin_void_assassin_back'
  | 'skin_voidemperor_back'
  | 'skin_valkyrie_fallen_back'
  | 'skin_valkyrie_seraph_back'
  | 'skin_alchemist_plague_back'
  | 'skin_alchemist_nuke_back'
  | 'skin_sakura_oni_back'
  | 'skin_sakura_shogun_back'
  | 'skin_stella_dj_back'
  | 'skin_stella_empress_back'
  | 'skin_vanguard_mythic_back'
  | 'skin_pyro_mythic_back'
  | 'skin_frost_mythic_back'
  | 'skin_void_mythic_back'
  | 'skin_valkyrie_mythic_back'
  | 'skin_alchemist_mythic_back'
  | 'skin_sakura_mythic_back'
  | 'skin_stella_mythic_back'
  | 'skin_swordlord_epic_back'
  | 'skin_swordlord_leg_back'
  | 'skin_swordlord_mythic_back'
  | 'skin_feitian_epic_back'
  | 'skin_feitian_leg_back'
  | 'skin_feitian_mythic_back'
  | 'skin_wukong_epic_back'
  | 'skin_wukong_leg_back'
  | 'skin_wukong_mythic_back'
  | 'skin_change_epic_back'
  | 'skin_change_leg_back'
  | 'skin_change_mythic_back'
  | 'skin_vanguard_classic_back'
  | 'skin_pyro_classic_back'
  | 'skin_frost_classic_back'
  | 'skin_void_classic_back'
  | 'skin_valkyrie_classic_back'
  | 'skin_alchemist_classic_back'
  | 'skin_sakura_classic_back'
  | 'skin_stella_classic_back'
  | 'skin_swordlord_classic_back'
  | 'skin_feitian_classic_back'
  | 'skin_wukong_classic_back'
  | 'skin_change_classic_back'
  | 'skin_vanguard_mythic_red_back'
  | 'skin_pyro_mythic_red_back'
  | 'skin_frost_mythic_red_back'
  | 'skin_void_mythic_red_back'
  | 'skin_valkyrie_mythic_red_back'
  | 'skin_alchemist_mythic_red_back'
  | 'skin_sakura_mythic_red_back'
  | 'skin_stella_mythic_red_back'
  | 'skin_feitian_mythic_red_back'
  | 'skin_change_mythic_red_back'
  | 'skin_swordlord_mythic_red_back'
  | 'skin_wukong_mythic_red_back'
  | 'drone_pulse'
  | 'drone_missile'
  | 'drone_frost'
  | 'drone_rail'
  | 'drone_suzaku'
  | 'drone_taiji'
  | 'drone_thunder'
  | 'drone_aegis'
  | 'skin_valkyrie'
  | 'skin_reaper'
  | 'skin_phantom'
  | 'skin_voidemperor'
  | 'skin_frostqueen'
  | 'skin_viper'
  | 'pet_spark'
  | 'pet_phoenix'
  | 'pet_frostowl'
  | 'pet_mechadragon'
  | 'pet_titanbot'
  | 'pet_celestial'
  | 'pet_qinglong'
  | 'pet_xuanwu'
  | 'pet_skin_whitetiger'
  | 'pet_skin_goldphoenix'
  | 'pet_skin_icephoenix'
  | 'pet_skin_omegabot'
  | 'pet_skin_abyssdragon'
  | 'pet_skin_starfox'
  | 'pet_skin_qinglong'
  | 'pet_skin_xuanwu'
  | 'pet_mythic_spark'
  | 'pet_mythic_phoenix'
  | 'pet_mythic_frostowl'
  | 'pet_mythic_titanbot'
  | 'pet_mythic_mechadragon'
  | 'pet_mythic_celestial'
  | 'pet_mythic_qinglong'
  | 'pet_mythic_xuanwu'
  | 'pet_collector_spark'
  | 'pet_collector_phoenix'
  | 'pet_collector_frostowl'
  | 'pet_collector_titanbot'
  | 'pet_collector_mechadragon'
  | 'pet_collector_celestial'
  | 'pet_collector_qinglong'
  | 'pet_collector_xuanwu'
  | 'vfx_tornado'
  | 'vfx_fire_tornado'
  | 'vfx_blackhole'
  | 'vfx_meteor'
  | 'vfx_fire_crater'
  | 'vfx_cryo_burst'
  | 'vfx_blade_wave'
  | 'vfx_lightning_ring'
  | 'vfx_striker_jet'
  | 'vfx_energy_shield'
  | 'vfx_rocket_thermo'
  | 'vfx_ice_spear'
  | 'vfx_xuanwu_bagua'
  | 'vfx_fox_starburst'
  | 'vfx_fox_orb'
  | 'vfx_qinglong_breath'
  | 'walker'
  | 'bucket'
  | 'boomer'
  | 'spitter'
  | 'boss'
  | 'boss_frost_dragon'
  | 'boss_bio_queen'
  | 'boss_mecha_overlord'
  | 'boss_void_emperor'
  | 'boss_star_titan'
  | 'boss_lava_behemoth'
  | 'boss_omega_demon'
  | 'truck'
  | 'crate'
  | 'mine'
  | 'sawblade'
  | 'enemy_splitter'
  | 'enemy_stalker'
  | 'enemy_acidbug'
  | 'enemy_bannerman'
  | 'enemy_reflector'
  | 'enemy_jammer'
  | 'enemy_runner'
  | 'enemy_shieldbearer'
  | 'enemy_healer'
  | 'enemy_assassin'
  | 'enemy_juggernaut'
  | 'enemy_frostling'
  | 'enemy_necro'
  | 'enemy_bat'
  | 'enemy_drone_enemy'
  | 'enemy_wyvern';

export class CanvasEngine {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private sound: SoundEngine;
  private save: SaveData;
  private callbacks: EngineCallbacks;

  private images: Partial<Record<AssetKey, HTMLImageElement>> = {};
  public state: GameState = 'menu';
  public speedMultiplier: 1 | 2 | 10 | 20 | 50 = 1;

  private rafId = 0;
  private dpr = 1;
  private vpOffsetX = 0;
  private vpOffsetY = 0;
  private vpScale = 1;
  private useCustomViewport = false;
  private lastTime = 0;
  private elapsed = 0;
  private nextId = 1;

  // Combat state
  private wallHp = 1000;
  private wallMaxHp = 1000;
  private wallHitFlash = 0;
  private wallInvulnTimer = 0;
  private empShieldCd = 0;
  private empShieldMaxCd = 22;
  private aegisTriggered = false;
  private reviveUsed = false;
  private aimAngle = -Math.PI / 2; // straight up (-Y)
  private heroRecoil = 0;
  private muzzleFlashTimer = 0;
  private muzzleX = HERO_X;
  private muzzleY = HERO_Y - 40;

  private pointerDown = false;
  private pointerX = HERO_X;
  private pointerY = 300;

  // Progression
  private xp = 0;
  private xpToNext = 240;
  private level = 1;
  private wave = 1;
  private waveTimer = 19;
  private spawnTimer = 0.5;
  private score = 0;
  private goldEarned = 0;
  private creditsEarned = 0;
  private kills = 0;
  private combo = 0;
  private comboTimer = 0;
  private airstrikeCharge = 0;
  private airstrikeFreeLeft = 1;
  private airstrikePaidCount = 0;
  private airstrikeCd = 0;
  private inAirstrikeBlast = false;

  // Skills & cooldowns
  private upgrades: Record<string, number> = {};
  private fireTimer = 0;
  private thermoTimer = 2.0;
  private thermoMaxCd = 4.0;
  private cryoTimer = 2.2;
  private cryoMaxCd = 4.0;
  private lightningTimer = 2.0;
  private lightningMaxCd = 3.6;
  private truckTimer = 4.5;
  private truckMaxCd = 7.2;
  private tornadoTimer = 3.8;
  private tornadoMaxCd = 7.0;
  private beamTimer = 3.2;
  private beamMaxCd = 5.4;
  private orbitalTimer = 4.5;
  private orbitalMaxCd = 6.2;
  private mineTimer = 3.4;
  private mineMaxCd = 5.2;
  private sawTimer = 3.0;
  private sawMaxCd = 4.6;
  private bhTimer = 4.8;
  private bhMaxCd = 7.6;
  private meteorTimer = 4.4;
  private meteorMaxCd = 6.8;
  private chainTimer = 2.6;
  private chainMaxCd = 3.8;
  private crateTimer = 15;
  private airdropsSpawned = 0;
  private eliteChestsDropped = 0;
  private eliteTimer = 16;
  private droneTimer = 1.4;
  private petTimer = 1.8;
  private droneGuardCd = 0;
  private allyFireTimer = 0.6;
  private allySkillTimer = 5.5;
  private allyAimAngle = -Math.PI / 2;
  private bossSummonTimer = 8;
  public rerollsLeft = 2;
  private lastOfferedIds: string[] = [];
  private endlessBonusMult = 1;
  private runBuffDmgMult = 1;
  private frenzyTimer = 0;
  private regenAccum = 0;
  private bossRushTotalDmg = 0;
  private weatherEvent: 'none' | 'storm' | 'goldrush' | 'blizzard' | 'bloodfrenzy' = 'none';
  private weatherTimer = 0;
  private weatherTick = 0;
  private damageLog: Record<string, number> = {};

  // Entities
  private zombies: Zombie[] = [];
  private bullets: Bullet[] = [];
  private particles: Particle[] = [];
  private fireZones: FireZone[] = [];
  private enemyHazards: {
    x: number;
    y: number;
    radius: number;
    dps: number;
    life: number;
    maxLife: number;
    tickTimer: number;
    kind: 'acid' | 'frost';
  }[] = [];
  private lightnings: LightningVfx[] = [];
  private lasers: LaserBeamVfx[] = [];
  private orbitalPillars: OrbitalPillarVfx[] = [];
  private mines: LandMine[] = [];
  private sawblades: {
    x: number;
    y: number;
    vx: number;
    vy: number;
    returning: boolean;
    damage: number;
    radius: number;
    rot: number;
    tickTimer: number;
    fiery: boolean;
  }[] = [];
  private blackholes: {
    x: number;
    y: number;
    radius: number;
    dps: number;
    boomDmg: number;
    life: number;
    maxLife: number;
    tickTimer: number;
  }[] = [];
  private trucks: TruckEntity[] = [];
  private tornados: TornadoEntity[] = [];
  private fallingMeteors: FallingMeteor[] = [];
  private bladeSlashes: BladeSlashVfx[] = [];
  private airstrikeJets: AirstrikeJetVfx[] = [];
  private petProjectiles: PetProjectile[] = [];
  private petBeams: PetBeamVfx[] = [];
  private petCastTimer = 0;
  private petCastColor = '#38bdf8';
  private comboGoldMilestones = 0;
  private crates: SupplyCrate[] = [];
  private damageTexts: DamageText[] = [];

  private shake = 0;
  private screenFlash = 0;
  private bannerText: string | null = null;
  private bannerTimer = 0;
  private hudSyncTimer = 0;

  private boundKeyDown: (e: KeyboardEvent) => void;
  private boundPointerDown: (e: PointerEvent) => void;
  private boundPointerMove: (e: PointerEvent) => void;
  private boundPointerUp: () => void;

  constructor(
    canvas: HTMLCanvasElement,
    sound: SoundEngine,
    save: SaveData,
    callbacks: EngineCallbacks
  ) {
    this.canvas = canvas;
    this.dpr = getPlatformPixelRatio();
    if (typeof window !== 'undefined' && typeof this.canvas.addEventListener === 'function') {
      this.canvas.width = Math.round(STAGE_W * this.dpr);
      this.canvas.height = Math.round(STAGE_H * this.dpr);
    }
    this.ctx = canvas.getContext('2d')!;
    this.ctx.imageSmoothingEnabled = true;
    this.ctx.imageSmoothingQuality = 'high';
    this.sound = sound;
    this.save = save;
    this.callbacks = callbacks;

    this.preloadImages();

    this.boundKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'KeyP' || e.code === 'Escape') {
        this.togglePause();
      } else if (e.code === 'KeyQ') {
        this.tryAirstrike();
      } else if (e.code === 'KeyW') {
        this.tryEmpShield();
      } else if (e.code === 'Space' && this.state === 'playing') {
        e.preventDefault();
        this.toggleSpeed();
      }
    };

    this.boundPointerDown = (e: PointerEvent) => {
      if (this.state !== 'playing') return;
      const target = e.target as HTMLElement | null;
      if (target && target.closest('button, .modal-card, .upgrade-card, .hud-btn')) return;
      this.pointerDown = true;
      this.mapPointer(e);
      // Instant tap on supply crate OR intercept enemy acid/mortar fireballs!
      for (let i = this.crates.length - 1; i >= 0; i--) {
        const c = this.crates[i];
        if (Math.hypot(c.x - this.pointerX, c.y - this.pointerY) < 44) {
          this.collectCrate(i);
        }
      }
      for (let i = this.bullets.length - 1; i >= 0; i--) {
        const b = this.bullets[i];
        if (b.kind === 'acid' && Math.hypot(b.x - this.pointerX, b.y - this.pointerY) < 46) {
          this.spawnExplosionVfx(b.x, b.y, 52, '#38bdf8');
          this.goldEarned += 40;
          this.airstrikeCharge = Math.min(100, this.airstrikeCharge + 4);
          this.spawnDamageText(b.x, b.y, '💥 完美拦截 +40💰', '#38bdf8', true);
          this.sound.playHit(true);
          this.bullets.splice(i, 1);
        }
      }
    };

    this.boundPointerMove = (e: PointerEvent) => {
      if (this.pointerDown) this.mapPointer(e);
    };

    this.boundPointerUp = () => {
      this.pointerDown = false;
    };

    if (typeof window !== 'undefined' && typeof this.canvas.addEventListener === 'function') {
      window.addEventListener('keydown', this.boundKeyDown);
      this.canvas.addEventListener('pointerdown', this.boundPointerDown);
      window.addEventListener('pointermove', this.boundPointerMove);
      window.addEventListener('pointerup', this.boundPointerUp);
      window.addEventListener('pointercancel', this.boundPointerUp);
    }

    this.lastTime = typeof performance !== 'undefined' ? performance.now() : Date.now();
    this.loop(this.lastTime);
  }

  /** For WeChat / Douyin fullscreen native canvas: map 540x960 logical stage onto full device screen cleanly */
  public setNativeViewport(offsetX: number, offsetY: number, scale: number): void {
    this.useCustomViewport = true;
    this.vpOffsetX = offsetX;
    this.vpOffsetY = offsetY;
    this.vpScale = scale;
  }

  /** Native Mini-Game touch handlers (stage logical coordinates 0..540 x 0..960) */
  public setStagePointer(stageX: number, stageY: number, down: boolean): void {
    this.pointerX = stageX;
    this.pointerY = stageY;
    this.pointerDown = down;
    if (down && this.state === 'playing') {
      for (let i = this.crates.length - 1; i >= 0; i--) {
        const c = this.crates[i];
        if (Math.hypot(c.x - stageX, c.y - stageY) < 48) {
          this.collectCrate(i);
        }
      }
      for (let i = this.bullets.length - 1; i >= 0; i--) {
        const b = this.bullets[i];
        if (b.kind === 'acid' && Math.hypot(b.x - stageX, b.y - stageY) < 48) {
          this.spawnExplosionVfx(b.x, b.y, 52, '#38bdf8');
          this.goldEarned += 40;
          this.airstrikeCharge = Math.min(100, this.airstrikeCharge + 4);
          this.spawnDamageText(b.x, b.y, '💥 完美拦截 +40💰', '#38bdf8', true);
          this.sound.playHit(true);
          this.bullets.splice(i, 1);
        }
      }
    }
  }

  private mapPointer(e: PointerEvent): void {
    const rect = this.canvas.getBoundingClientRect();
    this.pointerX = ((e.clientX - rect.left) / rect.width) * STAGE_W;
    this.pointerY = ((e.clientY - rect.top) / rect.height) * STAGE_H;
  }

  private preloadImages(): void {
    const manifest: Record<AssetKey, string> = {
      highway: './assets/highway_bg.webp',
      bg_frost: './assets/bg_frost.webp',
      bg_toxic: './assets/bg_toxic.webp',
      bg_void: './assets/bg_void.webp',
      bg_lava: './assets/bg_lava.webp',
      bg_cyber: './assets/bg_cyber.webp',
      bg_desert: './assets/bg_desert.webp',
      bg_cosmos: './assets/bg_cosmos.webp',
      wall: './assets/wall_tex.webp',
      hero: './assets/hero.webp',
      hero_pyro: './assets/hero_pyro.webp',
      hero_frost: './assets/hero_frost.webp',
      hero_void: './assets/hero_void.webp',
      hero_sakura: './assets/hero_sakura.webp',
      hero_stella: './assets/hero_stella.webp',
      hero_swordlord: './assets/hero_swordlord.webp',
      hero_feitian: './assets/hero_feitian.webp',
      hero_wukong: './assets/hero_wukong.webp',
      hero_change: './assets/hero_change.webp',
      hero_vanguard_back: './assets/hero_vanguard_back.webp',
      hero_pyro_back: './assets/hero_pyro_back.webp',
      hero_frost_back: './assets/hero_frost_back.webp',
      hero_void_back: './assets/hero_void_back.webp',
      hero_valkyrie_back: './assets/hero_valkyrie_back.webp',
      hero_alchemist_back: './assets/hero_alchemist_back.webp',
      hero_sakura_back: './assets/hero_sakura_back.webp',
      hero_stella_back: './assets/hero_stella_back.webp',
      hero_swordlord_back: './assets/hero_swordlord_back.webp',
      hero_feitian_back: './assets/hero_feitian_back.webp',
      hero_wukong_back: './assets/hero_wukong_back.webp',
      hero_change_back: './assets/hero_change_back.webp',
      skin_vanguard_knight_back: './assets/skin_vanguard_knight_back.webp',
      skin_phantom_back: './assets/skin_phantom_back.webp',
      skin_reaper_back: './assets/skin_reaper_back.webp',
      skin_pyro_demon_back: './assets/skin_pyro_demon_back.webp',
      skin_frostqueen_back: './assets/skin_frostqueen_back.webp',
      skin_frost_witch_back: './assets/skin_frost_witch_back.webp',
      skin_void_assassin_back: './assets/skin_void_assassin_back.webp',
      skin_voidemperor_back: './assets/skin_voidemperor_back.webp',
      skin_valkyrie_fallen_back: './assets/skin_valkyrie_fallen_back.webp',
      skin_valkyrie_seraph_back: './assets/skin_valkyrie_seraph_back.webp',
      skin_alchemist_plague_back: './assets/skin_alchemist_plague_back.webp',
      skin_alchemist_nuke_back: './assets/skin_alchemist_nuke_back.webp',
      skin_sakura_oni_back: './assets/skin_sakura_oni_back.webp',
      skin_sakura_shogun_back: './assets/skin_sakura_shogun_back.webp',
      skin_stella_dj_back: './assets/skin_stella_dj_back.webp',
      skin_stella_empress_back: './assets/skin_stella_empress_back.webp',
      skin_vanguard_mythic_back: './assets/skin_vanguard_mythic_back.webp',
      skin_pyro_mythic_back: './assets/skin_pyro_mythic_back.webp',
      skin_frost_mythic_back: './assets/skin_frost_mythic_back.webp',
      skin_void_mythic_back: './assets/skin_void_mythic_back.webp',
      skin_valkyrie_mythic_back: './assets/skin_valkyrie_mythic_back.webp',
      skin_alchemist_mythic_back: './assets/skin_alchemist_mythic_back.webp',
      skin_sakura_mythic_back: './assets/skin_sakura_mythic_back.webp',
      skin_stella_mythic_back: './assets/skin_stella_mythic_back.webp',
      skin_swordlord_epic_back: './assets/skin_swordlord_epic_back.webp',
      skin_swordlord_leg_back: './assets/skin_swordlord_leg_back.webp',
      skin_swordlord_mythic_back: './assets/skin_swordlord_mythic_back.webp',
      skin_feitian_epic_back: './assets/skin_feitian_epic_back.webp',
      skin_feitian_leg_back: './assets/skin_feitian_leg_back.webp',
      skin_feitian_mythic_back: './assets/skin_feitian_mythic_back.webp',
      skin_wukong_epic_back: './assets/skin_wukong_epic_back.webp',
      skin_wukong_leg_back: './assets/skin_wukong_leg_back.webp',
      skin_wukong_mythic_back: './assets/skin_wukong_mythic_back.webp',
      skin_change_epic_back: './assets/skin_change_epic_back.webp',
      skin_change_leg_back: './assets/skin_change_leg_back.webp',
      skin_change_mythic_back: './assets/skin_change_mythic_back.webp',
      skin_vanguard_classic_back: './assets/skin_vanguard_classic_back.webp',
      skin_pyro_classic_back: './assets/skin_pyro_classic_back.webp',
      skin_frost_classic_back: './assets/skin_frost_classic_back.webp',
      skin_void_classic_back: './assets/skin_void_classic_back.webp',
      skin_valkyrie_classic_back: './assets/skin_valkyrie_classic_back.webp',
      skin_alchemist_classic_back: './assets/skin_alchemist_classic_back.webp',
      skin_sakura_classic_back: './assets/skin_sakura_classic_back.webp',
      skin_stella_classic_back: './assets/skin_stella_classic_back.webp',
      skin_swordlord_classic_back: './assets/skin_swordlord_classic_back.webp',
      skin_feitian_classic_back: './assets/skin_feitian_classic_back.webp',
      skin_wukong_classic_back: './assets/skin_wukong_classic_back.webp',
      skin_change_classic_back: './assets/skin_change_classic_back.webp',
      skin_vanguard_mythic_red_back: './assets/skin_vanguard_mythic_red_back.webp',
      skin_pyro_mythic_red_back: './assets/skin_pyro_mythic_red_back.webp',
      skin_frost_mythic_red_back: './assets/skin_frost_mythic_red_back.webp',
      skin_void_mythic_red_back: './assets/skin_void_mythic_red_back.webp',
      skin_valkyrie_mythic_red_back: './assets/skin_valkyrie_mythic_red_back.webp',
      skin_alchemist_mythic_red_back: './assets/skin_alchemist_mythic_red_back.webp',
      skin_sakura_mythic_red_back: './assets/skin_sakura_mythic_red_back.webp',
      skin_stella_mythic_red_back: './assets/skin_stella_mythic_red_back.webp',
      skin_feitian_mythic_red_back: './assets/skin_feitian_mythic_red_back.webp',
      skin_change_mythic_red_back: './assets/skin_change_mythic_red_back.webp',
      skin_swordlord_mythic_red_back: './assets/skin_swordlord_mythic_red_back.webp',
      skin_wukong_mythic_red_back: './assets/skin_wukong_mythic_red_back.webp',
      drone_pulse: './assets/drone_pulse.webp',
      drone_missile: './assets/drone_missile.webp',
      drone_frost: './assets/drone_frost.webp',
      drone_rail: './assets/drone_rail.webp',
      drone_suzaku: './assets/drone_suzaku.webp',
      drone_taiji: './assets/drone_taiji.webp',
      drone_thunder: './assets/drone_thunder.webp',
      drone_aegis: './assets/drone_aegis.webp',
      skin_valkyrie: './assets/skin_valkyrie.webp',
      skin_reaper: './assets/skin_reaper.webp',
      skin_phantom: './assets/skin_phantom.webp',
      skin_voidemperor: './assets/skin_voidemperor.webp',
      skin_frostqueen: './assets/skin_frostqueen.webp',
      skin_viper: './assets/skin_viper.webp',
      pet_spark: './assets/pet_spark.webp',
      pet_phoenix: './assets/pet_phoenix.webp',
      pet_frostowl: './assets/pet_frostowl.webp',
      pet_mechadragon: './assets/pet_mechadragon.webp',
      pet_titanbot: './assets/pet_titanbot.webp',
      pet_celestial: './assets/pet_celestial.webp',
      pet_qinglong: './assets/pet_qinglong.webp',
      pet_xuanwu: './assets/pet_xuanwu.webp',
      pet_skin_whitetiger: './assets/pet_skin_whitetiger.webp',
      pet_skin_goldphoenix: './assets/pet_skin_goldphoenix.webp',
      pet_skin_icephoenix: './assets/pet_skin_icephoenix.webp',
      pet_skin_omegabot: './assets/pet_skin_omegabot.webp',
      pet_skin_abyssdragon: './assets/pet_skin_abyssdragon.webp',
      pet_skin_starfox: './assets/pet_skin_starfox.webp',
      pet_skin_qinglong: './assets/pet_skin_qinglong.webp',
      pet_skin_xuanwu: './assets/pet_skin_xuanwu.webp',
      pet_mythic_spark: './assets/pet_mythic_spark.webp',
      pet_mythic_phoenix: './assets/pet_mythic_phoenix.webp',
      pet_mythic_frostowl: './assets/pet_mythic_frostowl.webp',
      pet_mythic_titanbot: './assets/pet_mythic_titanbot.webp',
      pet_mythic_mechadragon: './assets/pet_mythic_mechadragon.webp',
      pet_mythic_celestial: './assets/pet_mythic_celestial.webp',
      pet_mythic_qinglong: './assets/pet_mythic_qinglong.webp',
      pet_mythic_xuanwu: './assets/pet_mythic_xuanwu.webp',
      pet_collector_spark: './assets/pet_collector_spark.webp',
      pet_collector_phoenix: './assets/pet_collector_phoenix.webp',
      pet_collector_frostowl: './assets/pet_collector_frostowl.webp',
      pet_collector_titanbot: './assets/pet_collector_titanbot.webp',
      pet_collector_mechadragon: './assets/pet_collector_mechadragon.webp',
      pet_collector_celestial: './assets/pet_collector_celestial.webp',
      pet_collector_qinglong: './assets/pet_collector_qinglong.webp',
      pet_collector_xuanwu: './assets/pet_collector_xuanwu.webp',
      vfx_tornado: './assets/vfx_tornado.webp',
      vfx_fire_tornado: './assets/vfx_fire_tornado.webp',
      vfx_blackhole: './assets/vfx_blackhole.webp',
      vfx_meteor: './assets/vfx_meteor.webp',
      vfx_fire_crater: './assets/vfx_fire_crater.webp',
      vfx_cryo_burst: './assets/vfx_cryo_burst.webp',
      vfx_blade_wave: './assets/vfx_blade_wave.webp',
      vfx_lightning_ring: './assets/vfx_lightning_ring.webp',
      vfx_striker_jet: './assets/vfx_striker_jet.webp',
      vfx_energy_shield: './assets/vfx_energy_shield.webp',
      vfx_rocket_thermo: './assets/vfx_rocket_thermo.webp',
      vfx_ice_spear: './assets/vfx_ice_spear.webp',
      vfx_xuanwu_bagua: './assets/vfx_xuanwu_bagua.webp',
      vfx_fox_starburst: './assets/vfx_fox_starburst.webp',
      vfx_fox_orb: './assets/vfx_fox_orb.webp',
      vfx_qinglong_breath: './assets/vfx_qinglong_breath.webp',
      walker: './assets/zombie_walker.webp',
      bucket: './assets/zombie_bucket.webp',
      boomer: './assets/zombie_boomer.webp',
      spitter: './assets/zombie_spitter.webp',
      boss: './assets/zombie_boss.webp',
      boss_frost_dragon: './assets/boss_frost_dragon.webp',
      boss_bio_queen: './assets/boss_bio_queen.webp',
      boss_mecha_overlord: './assets/boss_mecha_overlord.webp',
      boss_void_emperor: './assets/boss_void_emperor.webp',
      boss_star_titan: './assets/boss_star_titan.webp',
      boss_lava_behemoth: './assets/boss_lava_behemoth.webp',
      boss_omega_demon: './assets/boss_omega_demon.webp',
      truck: './assets/truck.webp',
      crate: './assets/crate.webp',
      mine: './assets/mine.webp',
      sawblade: './assets/sawblade.webp',
      enemy_splitter: './assets/enemy_splitter.webp',
      enemy_stalker: './assets/enemy_stalker.webp',
      enemy_acidbug: './assets/enemy_acidbug.webp',
      enemy_bannerman: './assets/enemy_bannerman.webp',
      enemy_reflector: './assets/enemy_reflector.webp',
      enemy_jammer: './assets/enemy_jammer.webp',
      enemy_runner: './assets/enemy_runner.webp',
      enemy_shieldbearer: './assets/enemy_shieldbearer.webp',
      enemy_healer: './assets/enemy_healer.webp',
      enemy_assassin: './assets/enemy_assassin.webp',
      enemy_juggernaut: './assets/enemy_juggernaut.webp',
      enemy_frostling: './assets/enemy_frostling.webp',
      enemy_necro: './assets/enemy_necro.webp',
      enemy_bat: './assets/enemy_bat.webp',
      enemy_drone_enemy: './assets/enemy_drone_enemy.webp',
      enemy_wyvern: './assets/enemy_wyvern.webp'
    };
    (Object.keys(manifest) as AssetKey[]).forEach((k) => {
      const img = createPlatformImage();
      img.src = resolveAssetUrl(manifest[k]);
      this.images[k] = img;
    });
  }

  public updateSaveRef(save: SaveData): void {
    this.save = save;
  }

  public setBloomEnabled(enabled: boolean): void {
    this.save.settings.bloom = enabled;
  }

  public toggleSpeed(): void {
    const isAdminTester = (this.save.redeemedCodes || []).includes('SWF9X7K2M8Q4V6R9Z8');
    const order: (1 | 2 | 10 | 20 | 50)[] = isAdminTester ? [1, 2, 10, 20, 50] : [1, 2];
    const nextIdx = (order.indexOf(this.speedMultiplier) + 1) % order.length;
    this.speedMultiplier = order[nextIdx];
    this.showBanner(`战斗速度：${this.speedMultiplier}x`, 1.0);
    this.emitHud();
  }

  private getCurrentHero(): HeroDef {
    return HEROES.find((h) => h.id === this.save.selectedHero) || HEROES[0];
  }

  private getCurrentStage(): StageDef {
    return STAGES.find((s) => s.id === this.save.selectedStage) || STAGES[0];
  }

  private getGemStatSum(stat: GemStatType): number {
    let total = 0;
    for (const id of this.save.equippedGemIds) {
      const g = this.save.gems.find((x) => x.uid === id);
      if (g && g.stat === stat) total += g.value;
    }
    return total;
  }

  private hasRelic(id: string): boolean {
    const r = RELICS.find((x) => x.id === id);
    return r ? r.isUnlocked(this.save) : false;
  }

  public tryEmpShield(): void {
    if (this.state !== 'playing' || this.empShieldCd > 0) return;
    if ((this.save.commanderLevel || 1) < 3) return;
    if ((this.save.commanderLevel || 1) < 3) return;
    const empLv = this.save.talents?.t_emp_fast || 0;
    this.empShieldMaxCd = Math.max(8, 22 - empLv * 0.4);
    this.empShieldCd = this.empShieldMaxCd * this.getCooldownFactor();
    this.wallInvulnTimer = 2.6 + empLv * 0.1;
    this.sound.playOverdrive();
    this.shake = Math.max(this.shake, 10);
    this.spawnRing(HERO_X, WALL_Y, '#38bdf8', 290, 0.5);

    // Vaporize all enemy fireballs/acid in mid-air!
    for (let i = this.bullets.length - 1; i >= 0; i--) {
      const b = this.bullets[i];
      if (b.kind === 'acid') {
        this.spawnSparks(b.x, b.y, '#38bdf8', 6);
        this.bullets.splice(i, 1);
      }
    }
    // Knock back & stun zombies near the wall!
    for (const z of this.zombies) {
      if (z.y > WALL_Y - 260) {
        z.y = Math.max(80, z.y - (z.isBoss ? 40 : 140));
        z.stunTimer = Math.max(z.stunTimer, 1.2);
      }
    }
    this.showBanner('🛡️ 城墙 EMP 护盾启动！清弹 + 震退 + 无敌！', 1.8);
    this.emitHud();
  }

  public startNewRun(buffs?: { fullAir?: boolean; dmgBoost?: boolean; wallBoost?: boolean }): void {
    this.clearEntities();
    this.sound.unlock();
    this.sound.startBgm();
    this.sound.setIntensity(0);

    const hero = this.getCurrentHero();
    const stage = this.getCurrentStage();
    const meta = this.save.meta;

    const armorBonus = (this.save.gear?.armor || 0) * 90;
    const cmdWallBonus = Math.max(0, (this.save.commanderLevel || 1) - 1) * 30;
    const petWingWall = this.hasActivePet() ? (this.save.petGear?.wing || 0) * 50 : 0;
    const codexWall = (this.save.defeatedBosses?.length || 0) * 40;
    const setTier = getGearSetTier(this.save.gear);
    const skin = this.getCurrentSkin();
    const setWallBonus =
      setTier >= 5 ? 1500 : setTier >= 4 ? 1000 : setTier >= 3 ? 650 : setTier >= 2 ? 350 : setTier >= 1 ? 150 : 0;
    const baseWallHp =
      1000 +
      meta.wallHp * 120 +
      armorBonus +
      cmdWallBonus +
      petWingWall +
      codexWall +
      (this.hasRelic('void_singularity_core') ? 600 : 0) +
      skin.wallBonus +
      setWallBonus +
      (hero.id === 'vanguard' ? 150 : 0);
    const lifeGemWallMult = 1 + Math.min(0.45, this.getGemStatSum('wallKillHeal') * 0.01);
    this.wallMaxHp = Math.round(baseWallHp * lifeGemWallMult * (buffs?.wallBoost ? 1.3 : 1));
    this.wallHp = this.wallMaxHp;
    this.wallHitFlash = 0;
    this.wallInvulnTimer = 0;
    this.empShieldCd = 0;
    this.aegisTriggered = false;
    this.reviveUsed = false;

    this.aimAngle = -Math.PI / 2;
    this.xp = 0;
    this.xpToNext = 135;
    this.level = 1;
    this.wave = 1;
    this.waveTimer = 19;
    this.spawnTimer = 0.4;
    this.score = 0;
    this.goldEarned = 0;
    this.creditsEarned = 0;
    this.kills = 0;
    this.combo = 0;
    this.comboTimer = 0;
    this.comboGoldMilestones = 0;
    this.fallingMeteors = [];
    this.bladeSlashes = [];
    this.airstrikeJets = [];
    this.petProjectiles = [];
    this.petBeams = [];
    this.petCastTimer = 0;
    this.airstrikeFreeLeft = 1;
    this.airstrikePaidCount = 0;
    this.airstrikeCd = 0;
    this.inAirstrikeBlast = false;
    this.airstrikeCharge = (this.save.commanderLevel || 1) < 5
      ? 0
      : buffs?.fullAir
        ? 100
        : this.hasRelic('overcharge_cell')
          ? 50
          : 0;
    this.runBuffDmgMult = buffs?.dmgBoost ? 1.2 : 1;

    this.upgrades = { [hero.startSkill]: 1 };

    // Daily Challenge & Boss Rush start bonus skills!
    if (this.save.selectedMode === 'daily' || this.save.selectedMode === 'bossrush') {
      const count =
        this.save.selectedMode === 'bossrush' ? 3 : getTodayDailyModifier().startBonusSkills;
      const skillPool = UPGRADE_POOL.filter((u) => u.category === 'skill' && u.id !== hero.startSkill);
      for (let i = 0; i < count && skillPool.length > 0; i++) {
        const picked = skillPool.splice(Math.floor(Math.random() * skillPool.length), 1)[0];
        this.upgrades[picked.id] = 1;
      }
    }
    this.bossRushTotalDmg = 0;
    this.regenAccum = 0;
    startDouyinBattleRecord();
    if (this.save.selectedMode === 'bossrush') {
      this.waveTimer = 60;
      this.spawnWorldTitan();
    }

    this.fireTimer = 0;
    this.thermoTimer = 1.6;
    this.cryoTimer = 1.8;
    this.lightningTimer = 2.0;
    this.truckTimer = 4.2;
    this.tornadoTimer = 3.5;
    this.beamTimer = 3.0;
    this.orbitalTimer = 4.2;
    this.mineTimer = 2.8;
    this.sawTimer = 2.4;
    this.bhTimer = 4.2;
    this.meteorTimer = 3.6;
    this.chainTimer = 2.2;
    this.crateTimer = this.hasRelic('golden_compass') ? 38 : 52;
    this.airdropsSpawned = 0;
    this.eliteChestsDropped = 0;
    this.eliteTimer = 16;
    this.droneTimer = 1.2;
    this.petTimer = 1.6;
    this.droneGuardCd = 0;
    this.allyFireTimer = 0.6;
    this.allySkillTimer = 5.0;
    this.lastOfferedIds = [];
    this.bossSummonTimer = 8;
    this.rerollsLeft = 2 + (this.hasRelic('lucky_dice') ? 2 : 0);
    this.endlessBonusMult = 1;
    this.frenzyTimer = 0;
    this.weatherEvent = 'none';
    this.weatherTimer = 0;
    this.weatherTick = 0;
    this.damageLog = {};

    this.state = 'playing';
    const modeLabel =
      this.save.selectedMode === 'bossrush'
        ? '👹 尸王讨伐(60s极限冲伤)'
        : this.save.selectedMode === 'daily'
          ? `每日挑战：${getTodayDailyModifier().name}`
          : this.save.selectedMode === 'campaign'
            ? `闯关·${DIFFICULTIES[this.save.selectedDifficulty].name}(20波)`
            : '无尽挑战';
    this.showBanner(`${stage.icon} ${stage.name} · ${modeLabel}`, 2.6);
    this.emitHud();
  }

  public returnToMenu(): void {
    this.clearEntities();
    this.state = 'menu';
    this.sound.setIntensity(0);
    this.sound.stopBgm();
    this.emitHud();
  }

  public togglePause(): void {
    if (this.state === 'playing') {
      this.state = 'paused';
      this.emitHud();
    } else if (this.state === 'paused') {
      this.state = 'playing';
      this.lastTime = typeof performance !== 'undefined' ? performance.now() : Date.now();
      this.emitHud();
    }
  }

  public applyUpgrade(upgradeId: string): void {
    if (this.state !== 'levelup') return;
    const beforeSyn = new Set(this.getActiveSynergies().map((s) => s.name));
    const nextLv = (this.upgrades[upgradeId] || 0) + 1;
    this.upgrades[upgradeId] = nextLv;
    const newlyUnlockedSyn = this.getActiveSynergies().find((s) => !beforeSyn.has(s.name));

    const def = UPGRADE_POOL.find((u) => u.id === upgradeId);
    if (def && nextLv >= def.maxLevel && def.category === 'skill') {
      this.showBanner(`🌟 超武觉醒！${def.icon} ${def.name} MAX！`, 2.6);
      this.spawnRing(HERO_X, HERO_Y, '#ffd43b', 175, 0.55);
      this.sound.playSynergyChime();
      this.screenFlash = 0.35;
    } else if (newlyUnlockedSyn) {
      this.showBanner(`✨ 羁绊激活！【${newlyUnlockedSyn.icon} ${newlyUnlockedSyn.name}】全面生效！`, 2.4);
      this.spawnRing(HERO_X, HERO_Y, '#ffd43b', 155, 0.5);
      this.sound.playSynergyChime();
    } else if (def && nextLv === 3 && def.category === 'skill') {
      this.showBanner(`⚡ 中阶质变！${def.icon} ${def.name} Lv.3 威力暴涨！`, 2.2);
      this.spawnRing(HERO_X, HERO_Y, '#38bdf8', 135, 0.45);
      this.sound.playLevelUp();
    }

    if (upgradeId === 'wall_repair') {
      this.wallMaxHp += 150;
      this.wallHp = Math.min(this.wallMaxHp, this.wallHp + Math.round(this.wallMaxHp * 0.35));
      this.spawnRing(HERO_X, WALL_Y, '#2ed573', 140, 0.45);
    }
    this.sound.playPickup(1.3);
    this.state = 'playing';
    this.lastTime = typeof performance !== 'undefined' ? performance.now() : Date.now();
    this.emitHud();
  }

  public rerollLevelUp(): boolean {
    if (this.state !== 'levelup' || this.rerollsLeft <= 0) return false;
    this.rerollsLeft--;
    this.sound.playPickup(1.2);
    this.triggerLevelUp(true);
    return true;
  }

  public getUpgradeLevel(id: string): number {
    return this.upgrades[id] || 0;
  }

  public getActiveSkillSlotInfo(): { cur: number; max: number } {
    const max = this.save.selectedMode === 'endless' ? 6 : 4;
    const cur = UPGRADE_POOL.filter((u) => u.category === 'skill' && (this.upgrades[u.id] || 0) > 0).length;
    return { cur, max };
  }

  private getRunDiamondCap(): number {
    return this.save.selectedMode === 'endless' ? 40 : 15;
  }

  private addRunDiamonds(amount: number): number {
    const cap = this.getRunDiamondCap();
    const room = Math.max(0, cap - this.creditsEarned);
    const added = Math.min(room, Math.max(0, Math.round(amount)));
    this.creditsEarned += added;
    return added;
  }

  private getNextAirstrikeCost(): number {
    const tiers = [150, 300, 500, 800, 1200, 1500];
    return tiers[Math.min(tiers.length - 1, this.airstrikePaidCount)];
  }

  public tryAirstrike(fromAuto = false): void {
    if (this.state !== 'playing' || this.airstrikeCharge < 100) return;
    if ((this.save.commanderLevel || 1) < 5) return;
    if (this.airstrikeCd > 0) {
      if (!fromAuto) this.showBanner(`✈️ 轰炸整备中，还需 ${Math.ceil(this.airstrikeCd)} 秒`, 1.2);
      return;
    }
    let spentGold = 0;
    if (this.airstrikeFreeLeft > 0) {
      this.airstrikeFreeLeft -= 1;
    } else {
      if (fromAuto) return; // Auto-airstrike only fires free charges so it never silently drains player gold!
      const cost = this.getNextAirstrikeCost();
      if (this.save.gold < cost) {
        this.showBanner(`💰 金币不足 ${cost}，无法呼叫付费战术轰炸！`, 1.5);
        return;
      }
      this.save.gold -= cost;
      spentGold = cost;
      this.airstrikePaidCount++;
    }
    this.airstrikeCharge = 0;
    this.airstrikeCd = 12; // 12s independent cooldown prevents rapid spam!
    this.sound.playOverdrive();
    this.sound.playExplosion(true);
    this.shake = 18;
    this.screenFlash = 0.55;
    this.showBanner(
      spentGold > 0 ? `✈️ 战术地毯式轰炸！！（消耗 💰${spentGold}）` : '✈️ 战术地毯式轰炸！！（本局免费）',
      2.0
    );

    // Silverwing Fighter Squadron Flyover VFX (3 sleek delta-wing jets sweeping bottom-to-top!)
    this.airstrikeJets.push(
      { x: HERO_X, y: STAGE_H + 55, vy: -1180, life: 1.05, maxLife: 1.05 },
      { x: HERO_X - 110, y: STAGE_H + 125, vy: -1180, life: 1.15, maxLife: 1.15 },
      { x: HERO_X + 110, y: STAGE_H + 125, vy: -1180, life: 1.15, maxLife: 1.15 }
    );

    // Pure player-stat tactical blast (NO %MaxHP scaling -> never 1-shots Wave 86+ Bosses!)
    const baseDmg = 320 * this.getDamageMultiplier();
    const spots: [number, number][] = [
      [150, 220],
      [390, 220],
      [270, 380],
      [140, 540],
      [400, 540],
      [270, 660]
    ];
    for (const [sx, sy] of spots) {
      this.spawnExplosionVfx(sx, sy, 115, '#ff7b00');
      this.fireZones.push({
        x: sx,
        y: sy,
        radius: 82,
        dps: 42 * this.getDamageMultiplier(),
        life: 4.5,
        maxLife: 4.5,
        tickTimer: 0.25,
        crater: true,
        craterColor: '#ff7b00'
      });
    }

    const isBossRush = this.save.selectedMode === 'bossrush';
    this.inAirstrikeBlast = true;
    try {
      for (let i = this.zombies.length - 1; i >= 0; i--) {
        const z = this.zombies[i];
        z.y = Math.max(40, z.y - (z.isBoss ? 28 : 95));
        const hitDmg = isBossRush && z.isBoss ? baseDmg * 1.4 : baseDmg;
        // Post-multiplier final damage cap is enforced inside damageZombie() (Boss <= 8%, Elite <= 28%)!
        this.damageZombie(z, hitDmg, true, '#ff9f1c', '✈️ 战术轰炸');
      }
    } finally {
      this.inAirstrikeBlast = false;
    }
    this.emitHud();
  }

  public getDamageStats(): { label: string; damage: number }[] {
    return Object.entries(this.damageLog)
      .map(([label, damage]) => ({ label, damage: Math.round(damage) }))
      .sort((a, b) => b.damage - a.damage)
      .slice(0, 7);
  }

  private getEnchantSum(kind: EnchantKind): number {
    let sum = 0;
    const ench = this.save.gearEnchants || {};
    for (const e of Object.values(ench)) {
      if (e && e.kind === kind) sum += e.value;
    }
    const petEnch = this.save.petGearEnchants || {};
    for (const e of Object.values(petEnch)) {
      if (e && e.kind === kind) sum += e.value;
    }
    return sum;
  }

  private getCurrentWeapon(): WeaponDef {
    return WEAPONS.find((w) => w.id === this.save.equippedWeapon) || WEAPONS[0];
  }

  private getCurrentSkin(): HeroSkinDef {
    return getEquippedSkinForHero(this.save.selectedHero, this.save.equippedSkinsByHero);
  }

  private hasActivePet(): boolean {
    return (this.save.commanderLevel || 1) >= 5 && this.save.equippedPet !== 'none';
  }

  private hasActiveDrone(): boolean {
    return (this.save.commanderLevel || 1) >= 8 && this.save.equippedDrone !== 'none';
  }

  private getCurrentPet(): PetDef {
    return PETS.find((p) => p.id === this.save.equippedPet) || PETS[0];
  }

  private getCurrentDrone(): DroneDef {
    return DRONES.find((d) => d.id === this.save.equippedDrone) || DRONES[0];
  }

  private getDamageMultiplier(): number {
    // Balanced 4-bucket multiplicative structure (prevents late-game 500x runaway inflation!)
    // Bucket 1: Base Growth (Tech + Talents + Gear + Pet Gear)
    const baseGrowth =
      1 +
      this.save.meta.gunDmg * 0.12 +
      (this.save.talents?.t_overkill || 0) * 0.04 +
      (this.save.gear?.weapon || 0) * 0.06 +
      (this.hasActivePet() ? (this.save.petGear?.wing || 0) * 0.05 : 0);

    // Bucket 2: Loadout & Collection (Skin + Pet + Drone + Enchants + Codex + Wardrobe Collection Bonus)
    const codexBonus =
      (this.save.defeatedBosses?.length || 0) * 0.02 +
      Math.max(0, (this.save.unlockedWeapons?.length || 1) - 1) * 0.04;
    const paidSkinsOwned = HERO_SKINS.filter((s) => s.cost > 0 && (this.save.unlockedSkins || []).includes(s.id)).length;
    const wardrobeCount =
      paidSkinsOwned +
      (this.save.unlockedPetSkins?.length || 0) +
      Math.max(0, (this.save.unlockedPets?.length || 1) - 1) +
      Math.max(0, (this.save.unlockedDrones?.length || 1) - 1);
    const wardrobeBonus = Math.min(0.36, wardrobeCount * 0.006);
    const enchantBonus = (this.getEnchantSum('fire') + this.getEnchantSum('frost') * 0.5) / 100;
    const petSkin = this.hasActivePet() ? getEquippedPetSkin(this.save.equippedPet, this.save.equippedPetSkins) : null;
    const loadoutMult =
      (1 +
        this.getCurrentSkin().dmgBonus +
        (this.hasActivePet() ? this.getCurrentPet().dmgBonus : 0) +
        (petSkin?.dmgBonus || 0) +
        (this.hasActiveDrone() ? this.getCurrentDrone().dmgBonus : 0) +
        enchantBonus +
        codexBonus +
        wardrobeBonus) *
      (this.hasRelic('void_singularity_core') ? 1.3 : 1);

    // Bucket 3: Core Gems + Gear Set Resonance
    const setTier = getGearSetTier(this.save.gear);
    const setDmg =
      setTier === 5 ? 2.3 : setTier === 4 ? 1.9 : setTier === 3 ? 1.6 : setTier === 2 ? 1.35 : setTier === 1 ? 1.15 : 1;
    const gemMult = 1 + this.getGemStatSum('gunDmg') / 100;

    return baseGrowth * loadoutMult * setDmg * gemMult * this.endlessBonusMult * this.runBuffDmgMult;
  }

  private getCooldownFactor(): number {
    const gemCd = this.getGemStatSum('cooldown') / 100;
    const bootsCd = Math.min(0.25, (this.save.gear?.boots || 0) * 0.005);
    const enchantCd = Math.min(0.25, this.getEnchantSum('thunder') / 100);
    const talentCd = (this.save.talents?.t_overload || 0) * 0.01;
    const skinCd = this.getCurrentSkin().cdBonus;
    const droneCd = this.hasActiveDrone() ? this.getCurrentDrone().cdBonus : 0;
    const heroCd =
      this.save.selectedHero === 'change'
        ? 0.14
        : this.save.selectedHero === 'void'
          ? 0.12
          : this.save.selectedHero === 'stella'
            ? 0.1
            : 0;
    const dailyCd = this.save.selectedMode === 'daily' ? getTodayDailyModifier().cdMult : 1;
    // Hyperbolic Haste formula: prevents late-game CDR gems from hitting 0-benefit flat floor while guaranteeing >=0.28 cap!
    const totalHaste =
      this.save.meta.cooldown * 0.015 + gemCd + bootsCd + enchantCd + talentCd + skinCd + droneCd + heroCd;
    return Math.max(0.28, (1 / (1 + totalHaste * 1.35)) * dailyCd);
  }

  private showBanner(text: string, duration = 2.0): void {
    this.bannerText = text;
    this.bannerTimer = duration;
  }

  private loop(now: number): void {
    this.rafId = requestAnimationFrame((t) => this.loop(t));
    const rawDt = Math.min(0.05, Math.max(0.001, (now - this.lastTime) / 1000));
    this.lastTime = now;
    this.elapsed += rawDt;

    if (this.state === 'playing') {
      // Sub-step simulation so 10x / 50x speed runs smoothly without bullet tunneling!
      const baseDt = Math.min(0.025, rawDt);
      const subSteps = this.speedMultiplier >= 50 ? 25 : this.speedMultiplier;
      const stepDt = (baseDt * this.speedMultiplier) / subSteps;
      for (let s = 0; s < subSteps; s++) {
        if (this.state !== 'playing') break;
        this.update(stepDt);
      }
    }
    this.render();
  }

  private update(dt: number): void {
    if (this.bannerTimer > 0) {
      this.bannerTimer -= dt;
      if (this.bannerTimer <= 0) this.bannerText = null;
    }
    if (this.comboTimer > 0) {
      this.comboTimer -= dt;
      if (this.comboTimer <= 0) this.combo = 0;
    }
    if (this.wallHitFlash > 0) this.wallHitFlash = Math.max(0, this.wallHitFlash - dt * 3.5);
    if (this.wallInvulnTimer > 0) this.wallInvulnTimer = Math.max(0, this.wallInvulnTimer - dt);
    if (this.empShieldCd > 0) this.empShieldCd = Math.max(0, this.empShieldCd - dt);
    if (this.screenFlash > 0) this.screenFlash = Math.max(0, this.screenFlash - dt * 2.5);
    if (this.shake > 0) this.shake = Math.max(0, this.shake - dt * 36);
    if (this.heroRecoil > 0) this.heroRecoil = Math.max(0, this.heroRecoil - dt * 8);
    if (this.muzzleFlashTimer > 0) this.muzzleFlashTimer = Math.max(0, this.muzzleFlashTimer - dt);
    if (this.frenzyTimer > 0) this.frenzyTimer = Math.max(0, this.frenzyTimer - dt);

    // Talent: Nano Wall Regen (+4 HP/s per level)
    const regenLv = this.save.talents?.t_regen || 0;
    if (regenLv > 0 && this.wallHp > 0 && this.wallHp < this.wallMaxHp) {
      this.regenAccum += regenLv * 4 * dt;
      if (this.regenAccum >= 1) {
        const heal = Math.floor(this.regenAccum);
        this.regenAccum -= heal;
        this.wallHp = Math.min(this.wallMaxHp, this.wallHp + heal);
      }
    }

    // Boss Rush 60s DPS Trial Countdown!
    if (this.save.selectedMode === 'bossrush') {
      this.waveTimer -= dt;
      if (this.waveTimer <= 0) {
        this.triggerBossRushFinish();
        return;
      }
    }

    // Dynamic Battlefield Weather Events
    if (this.weatherTimer > 0) {
      this.weatherTimer -= dt;
      if (this.weatherEvent === 'storm') {
        this.weatherTick -= dt;
        if (this.weatherTick <= 0 && this.zombies.length > 0) {
          this.weatherTick = 1.1;
          const z = this.zombies[Math.floor(Math.random() * this.zombies.length)];
          this.spawnLightningBolt(z.x, 0, z.x, z.y, '#fef08a');
          this.damageZombie(z, 95 * this.getDamageMultiplier(), true, '#fef08a', '⚡ 天气雷暴');
        }
      } else if (this.weatherEvent === 'blizzard' && Math.random() < dt * 20) {
        this.particles.push({
          x: Math.random() * STAGE_W,
          y: -10,
          vx: -40 + Math.random() * 20,
          vy: 190 + Math.random() * 90,
          size: 4,
          color: '#e0f2fe',
          alpha: 0.75,
          life: 2.5,
          maxLife: 2.5,
          kind: 'frost'
        });
      }
      if (this.weatherTimer <= 0) {
        this.weatherEvent = 'none';
      }
    }

    this.updateAimAndSkills(dt);
    this.updateWaves(dt);
    this.updateZombies(dt);
    this.updateBullets(dt);
    this.updateFireZones(dt);
    this.updateTrucks(dt);
    this.updateTornados(dt);
    this.updateMines(dt);
    this.updateSawblades(dt);
    this.updateBlackholes(dt);
    this.updateFallingMeteors(dt);
    this.updateCrates(dt);
    if (this.hasActivePet()) this.updatePet(dt);
    this.updatePetProjectilesAndBeams(dt);
    this.updateVfx(dt);

    if (this.airstrikeCd > 0) this.airstrikeCd = Math.max(0, this.airstrikeCd - dt);

    // Auto-Airstrike when enabled (requires Commander Lv.5 unlock, NEVER spends gold)!
    if (
      (this.save.commanderLevel || 1) >= 5 &&
      this.save.settings.autoAirstrike &&
      this.airstrikeCharge >= 100 &&
      this.airstrikeCd <= 0 &&
      this.zombies.length > 0
    ) {
      this.tryAirstrike(true);
    }

    this.hudSyncTimer += dt;
    if (this.hudSyncTimer >= 0.06) {
      this.hudSyncTimer = 0;
      this.emitHud();
    }
  }

  private getPriorityZombie(minY = 48): Zombie | null {
    let best: Zombie | null = null;
    for (const z of this.zombies) {
      if (z.hp <= 0 || z.y < minY) continue;
      if (!best || z.y > best.y) best = z;
    }
    return best;
  }

  private updateAimAndSkills(dt: number): void {
    let tx = HERO_X;
    let ty = 220;
    let hasTarget = false;
    const wep = this.getCurrentWeapon();
    // Authentic 4-tier primary weapon engagement ranges (High-burst close-range vs long-range sniper!):
    // Shotgun (short 340) < Gatling (mid 245) < Rifle (mid-long 175) < Sniper (full-screen 55)
    const wepMinY =
      wep.id === 'sniper' ? 55 : wep.id === 'shotgun' ? 340 : wep.id === 'gatling' ? 245 : 175;

    if (this.pointerDown) {
      tx = Math.max(ROAD_LEFT, Math.min(ROAD_RIGHT, this.pointerX));
      ty = Math.min(WALL_Y - 24, this.pointerY);
      hasTarget = true;
    } else {
      const target = this.getPriorityZombie(wepMinY);
      if (target) {
        tx = target.x;
        ty = target.y;
        hasTarget = true;
      }
    }

    if (hasTarget) {
      const targetAngle = Math.atan2(ty - HERO_Y, tx - HERO_X);
      this.aimAngle = Math.max(-Math.PI + 0.28, Math.min(-0.28, targetAngle));
    } else {
      this.aimAngle = -Math.PI / 2;
    }

    const muzzleDist = 52;
    this.muzzleX = HERO_X + Math.cos(this.aimAngle) * muzzleDist;
    this.muzzleY = HERO_Y - 12 + Math.sin(this.aimAngle) * muzzleDist;

    const cdFactor = this.getCooldownFactor();

    // 1. Primary Weapon (Rifle / Shotgun / Gatling / Rail Sniper + Supply Frenzy + Jammer Debuff!)
    this.fireTimer -= dt;
    if (hasTarget && this.fireTimer <= 0) {
      const rapidLv = this.upgrades.gun_rapid || 0;
      const frenzyMult = this.frenzyTimer > 0 ? 1.55 : 1;
      const jammed = this.zombies.some((z) => z.hp > 0 && z.kind === 'jammer' && z.y > 80);
      const jamMult = jammed ? 0.78 : 1;
      const sakuraSpd = this.save.selectedHero === 'sakura' ? 1.18 : 1;
      const focusFireBoost = this.pointerDown ? 1.1 : 1;
      this.fireTimer = Math.max(0.045, 0.25 / ((1 + rapidLv * 0.2) * frenzyMult * wep.fireRateMult * jamMult * sakuraSpd * focusFireBoost));
      this.firePrimaryGun();
    }

    // 1b. Symmetrical Left-Side Tactical Mecha Drone Attack + 3-in-1 Tactical Chip AI (Unlocks at Commander Lv.8!)
    const droneChip = this.save.droneChip || 'hunter';
    if (this.hasActiveDrone() && droneChip === 'guardian') {
      this.droneGuardCd -= dt;
      if (this.droneGuardCd <= 0) {
        const enemyOrbIdx = this.bullets.findIndex((b) => b.kind === 'acid' && b.y > 120);
        if (enemyOrbIdx !== -1) {
          const orb = this.bullets[enemyOrbIdx];
          this.droneGuardCd = 6.0;
          const dx = HERO_X - 96;
          const dy = HERO_Y - 12;
          this.lasers.push({ x1: dx, y1: dy, x2: orb.x, y2: orb.y, width: 8, life: 0.22, maxLife: 0.22 });
          this.spawnExplosionVfx(orb.x, orb.y, 44, '#38bdf8');
          this.bullets.splice(enemyOrbIdx, 1);
          const heal = Math.max(12, Math.round(this.wallMaxHp * 0.015));
          this.wallHp = Math.min(this.wallMaxHp, this.wallHp + heal);
          this.spawnDamageText(orb.x, orb.y, `🛡️ 无人机拦截 +${heal}`, '#38bdf8', true);
          this.sound.playHit(true);
        }
      }
    }
    this.droneTimer -= dt;
    if (this.hasActiveDrone() && this.zombies.length > 0 && this.droneTimer <= 0) {
      const drone = this.getCurrentDrone();
      const droneLv = this.save.droneLevels?.[drone.id] || 1;
      const chipCdMult = droneChip === 'swarm' ? 0.83 : 1;
      let target: Zombie | null = null;
      if (droneChip === 'hunter') {
        target =
          this.zombies.find(
            (z) =>
              z.hp > 0 &&
              z.y > 48 &&
              (z.isBoss || z.isElite || z.kind === 'jammer' || z.kind === 'healer' || z.kind === 'necro')
          ) || this.getPriorityZombie();
      } else {
        target = this.getPriorityZombie();
      }
      if (target) {
        const droneX = HERO_X - 74;
        const droneY = HERO_Y - 18;
        const hunterMult = droneChip === 'hunter' && (target.isBoss || target.isElite) ? 1.3 : 1;
        const baseDmg = (24 + droneLv * 12) * this.getDamageMultiplier() * hunterMult;
        const label = `🛸 ${drone.name}`;
        if (drone.id === 'drone_pulse') {
          this.droneTimer = Math.max(0.4, 1.05 * cdFactor * chipCdMult);
          const a = Math.atan2(target.y - droneY, target.x - droneX);
          for (const off of [-0.06, 0.06]) {
            this.bullets.push({
              x: droneX,
              y: droneY,
              vx: Math.cos(a + off) * 760,
              vy: Math.sin(a + off) * 760,
              damage: baseDmg * 0.85,
              radius: 8,
              life: 1.4,
              pierce: 1,
              hitIds: new Set(),
              kind: 'normal',
              weaponColor: '#38bdf8',
              sourceLabel: label,
              angle: a + off
            });
          }
        } else if (drone.id === 'drone_missile') {
          this.droneTimer = Math.max(0.8, 2.0 * cdFactor * chipCdMult);
          this.spawnExplosionVfx(target.x, target.y, 72, '#fb923c');
          for (let i = this.zombies.length - 1; i >= 0; i--) {
            const z = this.zombies[i];
            if (Math.hypot(z.x - target.x, z.y - target.y) <= 72 + z.radius) {
              z.burnTimer = Math.max(z.burnTimer, 2.5);
              z.burnDps = Math.max(z.burnDps, 16 * this.getDamageMultiplier());
              this.damageZombie(z, baseDmg * 1.45, false, '#fb923c', label);
            }
          }
        } else if (drone.id === 'drone_frost') {
          this.droneTimer = Math.max(0.85, 2.1 * cdFactor * chipCdMult);
          this.spawnFrostBurst(target.x, target.y, 78);
          for (let i = this.zombies.length - 1; i >= 0; i--) {
            const z = this.zombies[i];
            if (Math.hypot(z.x - target.x, z.y - target.y) <= 78 + z.radius) {
              z.freezeTimer = Math.max(z.freezeTimer, z.isBoss ? 0.55 : 1.75);
              this.damageZombie(z, baseDmg * 1.25, false, '#7dd3fc', label);
            }
          }
        } else if (drone.id === 'drone_suzaku') {
          this.droneTimer = Math.max(0.7, 1.85 * cdFactor * chipCdMult);
          this.spawnExplosionVfx(target.x, target.y, 88, '#f97316');
          this.spawnRing(target.x, target.y, '#facc15', 94, 0.34);
          this.spawnRing(target.x, target.y, '#ef4444', 60, 0.26);
          for (let i = this.zombies.length - 1; i >= 0; i--) {
            const z = this.zombies[i];
            if (Math.hypot(z.x - target.x, z.y - target.y) <= 88 + z.radius) {
              z.burnTimer = Math.max(z.burnTimer, 3.2);
              z.burnDps = Math.max(z.burnDps, 20 * this.getDamageMultiplier());
              this.damageZombie(z, baseDmg * 1.6, false, '#f97316', label);
            }
          }
        } else if (drone.id === 'drone_taiji') {
          this.droneTimer = Math.max(0.7, 1.8 * cdFactor * chipCdMult);
          this.spawnRing(target.x, target.y, '#fde047', 90, 0.36);
          this.spawnRing(target.x, target.y, '#38bdf8', 56, 0.28);
          this.spawnFrostBurst(target.x, target.y, 74);
          for (let i = this.zombies.length - 1; i >= 0; i--) {
            const z = this.zombies[i];
            if (Math.hypot(z.x - target.x, z.y - target.y) <= 86 + z.radius) {
              z.freezeTimer = Math.max(z.freezeTimer, z.isBoss ? 0.5 : 1.5);
              z.poisonTimer = Math.max(z.poisonTimer || 0, 3.5);
              z.poisonDps = Math.max(z.poisonDps || 0, 16 * this.getDamageMultiplier());
              this.damageZombie(z, baseDmg * 1.4, false, '#38bdf8', label);
            }
          }
        } else if (drone.id === 'drone_thunder') {
          this.droneTimer = Math.max(0.55, 1.5 * cdFactor * chipCdMult);
          const sorted = [...this.zombies].sort((a, b) => b.y - a.y);
          for (const t of sorted.slice(0, 3)) {
            this.spawnLightningBolt(droneX, droneY, t.x, t.y, '#a855f7');
            this.spawnRing(t.x, t.y, '#fde047', 34, 0.2);
            t.stunTimer = Math.max(t.stunTimer, t.isBoss ? 0.25 : 0.65);
            this.damageZombie(t, baseDmg * 1.55, true, '#c084fc', '🛸 九霄雷梭·电磁');
          }
        } else if (drone.id === 'drone_aegis') {
          this.droneTimer = Math.max(0.65, 1.6 * cdFactor * chipCdMult);
          const sorted = [...this.zombies].sort((a, b) => ((b.shieldHp || 0) > 0 ? 1 : 0) - ((a.shieldHp || 0) > 0 ? 1 : 0) || b.y - a.y);
          for (const t of sorted.slice(0, 2)) {
            this.lasers.push({ x1: droneX, y1: droneY, x2: t.x, y2: t.y, width: 7, life: 0.2, maxLife: 0.2 });
            this.spawnRing(t.x, t.y, '#ffd43b', 40, 0.24);
            this.damageZombie(t, baseDmg * 1.65, true, '#fef08a', '🛸 苍穹圣盾·离子');
          }
          const heal = Math.max(15, Math.round(this.wallMaxHp * 0.015));
          const healed = Math.min(this.wallMaxHp - this.wallHp, heal);
          this.wallHp = Math.min(this.wallMaxHp, this.wallHp + heal);
          if (healed > 0) {
            this.spawnRing(droneX, droneY, '#4ade80', 46, 0.3);
          }
        } else {
          // drone_rail: Twin Shield-Breaker Electromagnetic Beams!
          this.droneTimer = Math.max(0.7, 1.7 * cdFactor * chipCdMult);
          const sorted = [...this.zombies].sort((a, b) => ((b.shieldHp || 0) > 0 ? 1 : 0) - ((a.shieldHp || 0) > 0 ? 1 : 0) || b.y - a.y);
          for (const t of sorted.slice(0, 2)) {
            this.lasers.push({ x1: droneX, y1: droneY, x2: t.x, y2: t.y, width: 6, life: 0.18, maxLife: 0.18 });
            this.spawnLightningBolt(droneX, droneY, t.x, t.y, '#c084fc');
            this.damageZombie(t, baseDmg * 1.55, true, '#e879f9', '🛸 磁暴浮游炮·电磁');
          }
        }
      }
    }

    const hasEnemyIn = (minY: number) => this.zombies.some((z) => z.hp > 0 && z.y >= minY);

    // 2. 温压燃烧弹 (中远距 y>=130)
    const thermoLv = this.upgrades.skill_thermobaric || 0;
    if (thermoLv > 0 && this.zombies.length > 0) {
      this.thermoMaxCd = Math.max(2.0, (4.2 - thermoLv * 0.35) * cdFactor);
      this.thermoTimer -= dt;
      if (this.thermoTimer <= 0 && hasEnemyIn(130)) {
        this.thermoTimer = this.thermoMaxCd;
        this.castThermobaric(thermoLv);
      }
    }

    // 3. 干冰急冻弹 (中远距 y>=130)
    const cryoLv = this.upgrades.skill_cryo || 0;
    if (cryoLv > 0 && this.zombies.length > 0) {
      this.cryoMaxCd = Math.max(2.0, (4.0 - cryoLv * 0.3) * cdFactor);
      this.cryoTimer -= dt;
      if (this.cryoTimer <= 0 && hasEnemyIn(130)) {
        this.cryoTimer = this.cryoMaxCd;
        this.castCryo(cryoLv);
      }
    }

    // 4. 电磁雷击 (全屏入场 y>=75)
    const lightLv = this.upgrades.skill_lightning || 0;
    if (lightLv > 0 && this.zombies.length > 0) {
      this.lightningMaxCd = Math.max(1.8, (3.6 - lightLv * 0.28) * cdFactor);
      this.lightningTimer -= dt;
      if (this.lightningTimer <= 0 && hasEnemyIn(75)) {
        this.lightningTimer = this.lightningMaxCd;
        this.castLightning(lightLv);
      }
    }

    // 5. 装甲车碾压 (中远距 y>=140)
    const truckLv = this.upgrades.skill_truck || 0;
    if (truckLv > 0 && this.zombies.length > 0) {
      this.truckMaxCd = Math.max(3.6, (7.6 - truckLv * 0.65) * cdFactor);
      this.truckTimer -= dt;
      if (this.truckTimer <= 0 && hasEnemyIn(140)) {
        this.truckTimer = this.truckMaxCd;
        this.castTruck(truckLv);
      }
    }

    // 6. 旋风加农 (中近距 y>=220)
    const tornadoLv = this.upgrades.skill_tornado || 0;
    if (tornadoLv > 0 && this.zombies.length > 0) {
      this.tornadoMaxCd = Math.max(3.8, (7.2 - tornadoLv * 0.55) * cdFactor);
      this.tornadoTimer -= dt;
      if (this.tornadoTimer <= 0 && hasEnemyIn(220)) {
        this.tornadoTimer = this.tornadoMaxCd;
        this.castTornado(tornadoLv);
      }
    }

    // 7. 高能射线 (全屏入场 y>=75)
    const beamLv = this.upgrades.skill_beam || 0;
    if (beamLv > 0 && this.zombies.length > 0) {
      this.beamMaxCd = Math.max(2.6, (5.5 - beamLv * 0.5) * cdFactor);
      this.beamTimer -= dt;
      if (this.beamTimer <= 0 && hasEnemyIn(75)) {
        this.beamTimer = this.beamMaxCd;
        this.castBeam(beamLv);
      }
    }

    // 8. 卫星离子炮 (全屏入场 y>=75)
    const orbLv = this.upgrades.skill_orbital || 0;
    if (orbLv > 0 && this.zombies.length > 0) {
      this.orbitalMaxCd = Math.max(2.8, (6.2 - orbLv * 0.55) * cdFactor);
      this.orbitalTimer -= dt;
      if (this.orbitalTimer <= 0 && hasEnemyIn(75)) {
        this.orbitalTimer = this.orbitalMaxCd;
        this.castOrbitalCannon(orbLv);
      }
    }

    // 9. 集束地雷阵 (近防区域 y=460~670)
    const mineLv = this.upgrades.skill_mines || 0;
    if (mineLv > 0) {
      this.mineMaxCd = Math.max(2.6, (5.4 - mineLv * 0.45) * cdFactor);
      this.mineTimer -= dt;
      if (this.mineTimer <= 0 && this.mines.length < 14) {
        this.mineTimer = this.mineMaxCd;
        this.castMines(mineLv);
      }
    }

    // 10. 回旋锯刃 (中近距 y>=240，最远飞至 y=190 回旋)
    const sawLv = this.upgrades.skill_sawblade || 0;
    if (sawLv > 0 && this.zombies.length > 0) {
      this.sawTimer -= dt;
      if (this.sawTimer <= 0 && hasEnemyIn(240)) {
        this.sawMaxCd = Math.max(2.1, (4.8 - sawLv * 0.42) * this.getCooldownFactor());
        this.sawTimer = this.sawMaxCd;
        this.castSawblade(sawLv);
      }
    }

    // 11. 黑洞奇点 (中远距 y>=110)
    const bhLv = this.upgrades.skill_blackhole || 0;
    if (bhLv > 0 && this.zombies.length > 0) {
      this.bhTimer -= dt;
      if (this.bhTimer <= 0 && hasEnemyIn(110)) {
        this.bhMaxCd = Math.max(3.6, (8.0 - bhLv * 0.65) * this.getCooldownFactor());
        this.bhTimer = this.bhMaxCd;
        this.castBlackhole(bhLv);
      }
    }

    // 12. 天火陨石雨 (全屏入场 y>=75)
    const meteorLv = this.upgrades.skill_meteor || 0;
    if (meteorLv > 0 && this.zombies.length > 0) {
      this.meteorTimer -= dt;
      if (this.meteorTimer <= 0 && hasEnemyIn(75)) {
        this.meteorMaxCd = Math.max(3.0, (6.8 - meteorLv * 0.55) * this.getCooldownFactor());
        this.meteorTimer = this.meteorMaxCd;
        this.castMeteor(meteorLv);
      }
    }

    // 13. 链式光刃 (中远距 y>=145，单次弹射上限 245px)
    const chainLv = this.upgrades.skill_chainblade || 0;
    if (chainLv > 0 && this.zombies.length > 0) {
      this.chainTimer -= dt;
      if (this.chainTimer <= 0 && hasEnemyIn(145)) {
        this.chainMaxCd = Math.max(1.6, (3.8 - chainLv * 0.32) * this.getCooldownFactor());
        this.chainTimer = this.chainMaxCd;
        this.castChainBlade(chainLv);
      }
    }
  }

  private castMeteor(lv: number): void {
    const valid = this.zombies.filter((z) => z.hp > 0 && z.y >= 75);
    if (valid.length === 0) return;
    const count = 2 + lv;
    const hasBlackhole = (this.upgrades.skill_blackhole || 0) > 0;
    const dmg = (105 + lv * 42) * this.getDamageMultiplier() * (hasBlackhole ? 1.35 : 1);
    const radius = 64 + lv * 12;
    const sorted = [...valid].sort((a, b) => b.y - a.y);
    const isWukong = this.save.selectedHero === 'wukong';
    const mColor = hasBlackhole ? '#a855f7' : isWukong ? '#facc15' : '#ff5500';
    const mBeam = hasBlackhole ? '#e879f9' : isWukong ? '#fef08a' : '#ff9f1c';
    const mLabel = hasBlackhole ? '☄️🌌 灭世陨星' : isWukong ? '🔥 凤鸣焚天陨石' : '☄️ 天火陨石雨';
    for (let i = 0; i < count; i++) {
      const target = sorted[i % sorted.length];
      const tx = target
        ? Math.max(ROAD_LEFT + 34, Math.min(ROAD_RIGHT - 34, target.x + (Math.random() - 0.5) * 44))
        : ROAD_LEFT + 60 + Math.random() * (ROAD_RIGHT - ROAD_LEFT - 120);
      const ty = target
        ? Math.max(120, Math.min(WALL_Y - 45, target.y + (Math.random() - 0.5) * 34))
        : 220 + Math.random() * 380;
      // Spawn staggered physical falling meteor boulder streaking diagonally from upper-right sky!
      this.fallingMeteors.push({
        sx: tx + 150 + Math.random() * 55,
        sy: -70 - Math.random() * 40,
        tx,
        ty,
        delay: i * 0.13,
        t: 0,
        dur: 0.4,
        radius,
        dmg,
        lv,
        hasBlackhole,
        isWukong,
        color: mColor,
        beamColor: mBeam,
        label: mLabel,
        isFirst: i === 0
      });
    }
    this.sound.playMissile();
  }

  private updateFallingMeteors(dt: number): void {
    for (let i = this.fallingMeteors.length - 1; i >= 0; i--) {
      const m = this.fallingMeteors[i];
      if (m.delay > 0) {
        m.delay -= dt;
        continue;
      }
      m.t += dt;
      const prog = Math.min(1, m.t / m.dur);
      const cx = m.sx + (m.tx - m.sx) * prog;
      const cy = m.sy + (m.ty - m.sy) * prog;
      if (Math.random() < 0.85) {
        this.particles.push({
          x: cx + (Math.random() - 0.5) * 14,
          y: cy + (Math.random() - 0.5) * 14,
          vx: (m.sx - m.tx) * 0.18 + (Math.random() - 0.5) * 45,
          vy: (m.sy - m.ty) * 0.18 + (Math.random() - 0.5) * 45,
          size: 7 + Math.random() * 8,
          color: Math.random() > 0.35 ? m.color : m.beamColor,
          alpha: 0.92,
          life: 0.24,
          maxLife: 0.24,
          additive: true,
          kind: 'spark'
        });
      }
      if (prog >= 1) {
        this.fallingMeteors.splice(i, 1);
        this.spawnExplosionVfx(m.tx, m.ty, m.radius, m.color);
        this.spawnRing(m.tx, m.ty, m.beamColor, m.radius * 1.15, 0.36);
        // Molten rock debris chunks flying outward!
        for (let k = 0; k < 10; k++) {
          const ang = (Math.PI * 2 * k) / 10 + Math.random() * 0.4;
          const spd = 85 + Math.random() * 140;
          this.particles.push({
            x: m.tx,
            y: m.ty,
            vx: Math.cos(ang) * spd,
            vy: Math.sin(ang) * spd - 35,
            size: 4 + Math.random() * 4,
            color: k % 2 === 0 ? '#1f2937' : m.beamColor,
            alpha: 0.95,
            life: 0.42,
            maxLife: 0.42,
            kind: 'spark'
          });
        }
        this.fireZones.push({
          x: m.tx,
          y: m.ty,
          radius: m.radius * 0.72,
          dps: (24 + m.lv * 12) * this.getDamageMultiplier(),
          life: 3.4,
          maxLife: 3.4,
          tickTimer: 0.3,
          crater: true,
          craterColor: m.hasBlackhole ? '#a855f7' : '#ff5500'
        });
        for (let j = this.zombies.length - 1; j >= 0; j--) {
          const z = this.zombies[j];
          if (Math.hypot(z.x - m.tx, z.y - m.ty) <= m.radius + z.radius) {
            if (m.hasBlackhole && !z.isBoss && z.kind !== 'juggernaut') {
              z.x += (m.tx - z.x) * 0.25;
              z.y += (m.ty - z.y) * 0.25;
            }
            z.burnTimer = Math.max(z.burnTimer, 2.5);
            z.burnDps = Math.max(z.burnDps, 20 * this.getDamageMultiplier());
            this.damageZombie(z, m.dmg, m.isFirst, m.beamColor, m.label);
          }
        }
        this.shake = Math.max(this.shake, 9);
        this.sound.playExplosion(true);
      }
    }
    for (let i = this.bladeSlashes.length - 1; i >= 0; i--) {
      this.bladeSlashes[i].life -= dt;
      if (this.bladeSlashes[i].life <= 0) this.bladeSlashes.splice(i, 1);
    }
    for (let i = this.airstrikeJets.length - 1; i >= 0; i--) {
      const jet = this.airstrikeJets[i];
      jet.life -= dt;
      jet.y += jet.vy * dt;
      if (Math.random() < 0.9) {
        this.particles.push({
          x: jet.x + (Math.random() > 0.5 ? -10 : 10),
          y: jet.y + 28,
          vx: (Math.random() - 0.5) * 20,
          vy: 140,
          size: 8,
          color: '#38bdf8',
          alpha: 0.78,
          life: 0.22,
          maxLife: 0.22,
          additive: true,
          kind: 'spark'
        });
      }
      if (jet.life <= 0 || jet.y < -120) this.airstrikeJets.splice(i, 1);
    }
  }

  private castChainBlade(lv: number): void {
    const inRange = this.zombies.filter((z) => z.hp > 0 && z.y >= 145);
    if (inRange.length === 0) return;
    const bounces = 3 + lv;
    const hasCryo = (this.upgrades.skill_cryo || 0) > 0;
    const dmg = (68 + lv * 28) * this.getDamageMultiplier() * (hasCryo ? 1.4 : 1);
    const hitSet = new Set<number>();
    let curX = this.muzzleX;
    let curY = this.muzzleY;
    for (let step = 0; step < bounces; step++) {
      let best: Zombie | null = null;
      let bestDist = Infinity;
      const maxJump = step === 0 ? 720 : 245;
      for (const z of this.zombies) {
        if (z.hp <= 0 || z.y < 85 || hitSet.has(z.id)) continue;
        const d = Math.hypot(z.x - curX, z.y - curY);
        if (d <= maxJump && d < bestDist) {
          bestDist = d;
          best = z;
        }
      }
      if (!best) break;
      hitSet.add(best.id);
      const isSwordlord = this.save.selectedHero === 'swordlord';
      const bladeCol = isSwordlord ? '#38bdf8' : hasCryo ? '#7dd3fc' : '#e879f9';
      const ringCol = isSwordlord ? '#fde047' : hasCryo ? '#bae6fd' : '#c084fc';
      // Dedicated Crescent Energy Blade Slash Arc VFX (no longer borrows lightning!)
      this.bladeSlashes.push({
        x1: curX,
        y1: curY,
        x2: best.x,
        y2: best.y,
        color: bladeCol,
        accent: ringCol,
        life: 0.28,
        maxLife: 0.28
      });
      this.spawnRing(best.x, best.y, ringCol, isSwordlord ? 44 : 36, 0.22);
      best.stunTimer = Math.max(best.stunTimer, 0.4);
      if (hasCryo) best.freezeTimer = Math.max(best.freezeTimer, best.isBoss ? 0.35 : 1.2);
      const cLabel = hasCryo ? '⚡❄️ 极光瞬刃' : isSwordlord ? '⚔️ 青莲飞剑光刃' : '⚡ 链式光刃';
      this.damageZombie(best, dmg, step === 0, ringCol, cLabel);
      curX = best.x;
      curY = best.y;
    }
    if (hitSet.size > 0) this.sound.playDash();
  }

  private firePrimaryGun(): void {
    const wep = this.getCurrentWeapon();
    const volleyLv = this.upgrades.gun_volley || 0;
    const heroPierce =
      this.save.selectedHero === 'swordlord' ? 2 : this.save.selectedHero === 'valkyrie' ? 1 : 0;
    const pierceLv = (this.upgrades.gun_pierce || 0) + this.getGemStatSum('startPierce') + wep.pierceBonus + heroPierce;
    const incendiary = (this.upgrades.skill_thermobaric || 0) > 0 && volleyLv > 0;
    const totalCount = wep.pellets + volleyLv;
    const speed = wep.id === 'sniper' ? 1120 : wep.id === 'gatling' ? 880 : wep.id === 'shotgun' ? 680 : 780;
    const gunPierceBonus = 1 + (this.upgrades.gun_pierce || 0) * 0.18;
    const dmg = 24 * wep.dmgMult * gunPierceBonus * this.getDamageMultiplier() * (incendiary ? 1.15 : 1);

    this.heroRecoil = wep.id === 'shotgun' || wep.id === 'sniper' ? 1.35 : 0.85;
    this.muzzleFlashTimer = wep.id === 'gatling' ? 0.05 : 0.09;

    // Eject brass shell casing!
    this.particles.push({
      x: HERO_X + 18,
      y: HERO_Y - 10,
      vx: 70 + Math.random() * 60,
      vy: -80 - Math.random() * 40,
      size: 4,
      color: '#ffd43b',
      alpha: 1,
      life: 0.45,
      maxLife: 0.45,
      kind: 'shell',
      rot: Math.random() * 6,
      vrot: 15
    });

    const perpX = -Math.sin(this.aimAngle);
    const perpY = Math.cos(this.aimAngle);

    for (let i = 0; i < totalCount; i++) {
      const ratio = totalCount === 1 ? 0 : i - (totalCount - 1) / 2;
      const off = wep.id === 'shotgun' ? ratio * 5 : ratio * 12;
      const jitter = wep.id === 'gatling' ? (Math.random() - 0.5) * 0.14 : 0;
      const a = this.aimAngle + ratio * (wep.id === 'shotgun' ? 0.095 : 0.035) + jitter;
      this.bullets.push({
        x: this.muzzleX + perpX * off,
        y: this.muzzleY + perpY * off,
        vx: Math.cos(a) * speed,
        vy: Math.sin(a) * speed,
        damage: dmg,
        radius: wep.id === 'sniper' ? 13 : wep.id === 'shotgun' ? 8 : 10,
        life: wep.id === 'shotgun' ? 0.62 : wep.id === 'gatling' ? 0.72 : wep.id === 'rifle' ? 0.92 : 1.35,
        pierce: pierceLv,
        hitIds: new Set(),
        kind: 'normal',
        incendiary,
        knockback: wep.knockback,
        weaponColor: wep.color,
        angle: a
      });
    }
    const pitch = wep.id === 'sniper' ? 0.65 : wep.id === 'shotgun' ? 0.78 : wep.id === 'gatling' ? 1.25 : 0.95;
    this.sound.playShoot(pitch + Math.random() * 0.1);
  }

  private castThermobaric(lv: number): void {
    const target = this.getPriorityZombie(130);
    if (!target) return;
    const baseA = Math.atan2(target.y - this.muzzleY, target.x - this.muzzleX);
    const spd = 500;
    // Lv.5 Awakening: Dual Apocalypse Thermobaric Bombs!
    const offsets = lv >= 5 ? [-0.14, 0.14] : [0];
    for (const off of offsets) {
      const a = baseA + off;
      this.bullets.push({
        x: this.muzzleX,
        y: this.muzzleY,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        damage: (68 + lv * 28) * this.getDamageMultiplier(),
        radius: 16,
        life: 2.2,
        pierce: 0,
        hitIds: new Set(),
        kind: 'thermo',
        aoeRadius: (60 + lv * 15) * (lv >= 5 ? 1.24 : 1),
        angle: a
      });
    }
    this.sound.playMissile();
  }

  private castCryo(lv: number): void {
    const target = this.getPriorityZombie(130);
    if (!target) return;
    const baseA = Math.atan2(target.y - this.muzzleY, target.x - this.muzzleX);
    // Lv.5 Awakening: 5-Spear Absolute Zero Fan!
    const count = lv >= 5 ? 5 : Math.min(4, 1 + Math.floor(lv / 2));
    const spd = 620;
    for (let i = 0; i < count; i++) {
      const a = baseA + (i - (count - 1) / 2) * 0.14;
      this.bullets.push({
        x: this.muzzleX,
        y: this.muzzleY,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        damage: (44 + lv * 20) * this.getDamageMultiplier(),
        radius: 14,
        life: 2.0,
        pierce: 2 + lv,
        hitIds: new Set(),
        kind: 'cryo',
        freezeDuration: (1.9 + lv * 0.35) * (this.getCurrentHero().id === 'frost' ? 1.35 : 1),
        angle: a
      });
    }
    this.sound.playShoot(1.35);
  }

  private castLightning(lv: number): void {
    const strikes = lv >= 5 ? 8 : 2 + lv;
    const dmg = (62 + lv * 28) * this.getDamageMultiplier();
    const candidates = this.zombies.filter((z) => z.hp > 0 && z.y >= 75).sort((a, b) => b.y - a.y);
    if (candidates.length === 0) return;
    const hasCryo = (this.upgrades.skill_cryo || 0) > 0;

    let hitAny = false;
    for (let i = 0; i < Math.min(strikes, candidates.length); i++) {
      const z = candidates[i];
      hitAny = true;
      this.spawnLightningBolt(z.x, 0, z.x, z.y, '#7dd3fc');
      this.spawnRing(z.x, z.y, '#38bdf8', 68, 0.3);

      for (let j = this.zombies.length - 1; j >= 0; j--) {
        const other = this.zombies[j];
        if (Math.hypot(other.x - z.x, other.y - z.y) <= 64 + other.radius) {
          other.stunTimer = Math.max(other.stunTimer, 0.65);
          const superconduct = hasCryo && other.freezeTimer > 0;
          if (superconduct) this.spawnFrostBurst(other.x, other.y, 75);
          this.damageZombie(
            other,
            superconduct ? dmg * 1.85 : dmg,
            superconduct,
            superconduct ? '#bae6fd' : '#38bdf8',
            '🌩️ 电磁雷击'
          );
        }
      }
    }
    if (hitAny) {
      this.sound.playLightning();
      this.screenFlash = Math.max(this.screenFlash, 0.16);
    }
  }

  private castTruck(lv: number): void {
    const target = this.getPriorityZombie(140);
    if (!target) return;
    const baseX = target ? Math.max(ROAD_LEFT + 50, Math.min(ROAD_RIGHT - 50, target.x)) : HERO_X;
    // Lv.5 Awakening: 3-Lane Steel Convoy! Lv.3+: Twin Trucks!
    const lanes =
      lv >= 5
        ? [ROAD_LEFT + 70, HERO_X, ROAD_RIGHT - 70]
        : lv >= 3
          ? [Math.max(ROAD_LEFT + 50, baseX - 72), Math.min(ROAD_RIGHT - 50, baseX + 72)]
          : [baseX];
    for (const lx of lanes) {
      this.trucks.push({
        x: lx,
        y: WALL_Y + 40,
        damage: (105 + lv * 45) * this.getDamageMultiplier(),
        hitIds: new Set()
      });
    }
    this.sound.playDash();
    this.shake = Math.max(this.shake, 7);
  }

  private castTornado(lv: number): void {
    const target = this.getPriorityZombie(220);
    if (!target) return;
    const count = lv >= 5 ? 2 : 1;
    for (let i = 0; i < count; i++) {
      this.tornados.push({
        x: target ? target.x + (i === 1 ? (target.x > HERO_X ? -120 : 120) : 0) : HERO_X,
        y: target ? Math.min(WALL_Y - 120, target.y) : 420,
        vx: (Math.random() - 0.5) * 65,
        vy: -55,
        radius: 62 + lv * 13,
        dps: (48 + lv * 24) * this.getDamageMultiplier(),
        life: 4.5 + lv * 0.6,
        tickTimer: 0
      });
    }
    this.sound.playDash();
  }

  private castBeam(lv: number): void {
    let target: Zombie | null = null;
    for (const z of this.zombies) {
      if (z.hp <= 0 || z.y < 75) continue;
      if (!target || z.hp > target.hp) target = z;
    }
    if (!target) return;

    const a = Math.atan2(target.y - this.muzzleY, target.x - this.muzzleX);
    const len = 1050;
    const x2 = this.muzzleX + Math.cos(a) * len;
    const y2 = this.muzzleY + Math.sin(a) * len;
    const hasOrbitalBeam = (this.upgrades.skill_orbital || 0) > 0;
    const width = (26 + lv * 8) * (hasOrbitalBeam ? 1.4 : 1);
    const dmg = (145 + lv * 65) * this.getDamageMultiplier() * (hasOrbitalBeam ? 1.35 : 1);

    this.lasers.push({ x1: this.muzzleX, y1: this.muzzleY, x2, y2, width, life: 0.42, maxLife: 0.42 });
    if (hasOrbitalBeam) {
      this.spawnExplosionVfx(target.x, target.y, 85, '#facc15');
    }
    this.sound.playRailgun();
    this.shake = Math.max(this.shake, hasOrbitalBeam ? 13 : 10);

    const dx = Math.cos(a);
    const dy = Math.sin(a);
    const hasFrostBeam = (this.upgrades.skill_cryo || 0) > 0;
    const beamLabel = hasOrbitalBeam ? '☄️🛰️ 歼星轨道射线' : hasFrostBeam ? '☄️❄️ 极寒射线' : '☄️ 高能射线';
    const beamCol = hasOrbitalBeam ? '#fde047' : hasFrostBeam ? '#bae6fd' : '#38bdf8';
    for (let i = this.zombies.length - 1; i >= 0; i--) {
      const z = this.zombies[i];
      const zx = z.x - this.muzzleX;
      const zy = z.y - this.muzzleY;
      const proj = zx * dx + zy * dy;
      if (proj < 0 || proj > len) continue;
      const perp = Math.abs(zx * -dy + zy * dx);
      if (perp <= width * 0.65 + z.radius) {
        if (hasFrostBeam) {
          z.freezeTimer = Math.max(z.freezeTimer, z.isBoss ? 0.6 : 1.4);
        }
        this.spawnSparks(z.x, z.y, beamCol, 6);
        this.spawnRing(z.x, z.y, beamCol, 28, 0.18);
        this.damageZombie(z, dmg, true, beamCol, beamLabel);
      }
    }
  }

  private castOrbitalCannon(lv: number): void {
    const targets = this.zombies.filter((z) => z.hp > 0 && z.y >= 75).sort((a, b) => b.hp - a.hp);
    if (targets.length === 0) return;
    const count = lv >= 5 ? 2 : 1;
    const radius = 66 + lv * 16;
    const dmg = (180 + lv * 75) * this.getDamageMultiplier();

    for (let i = 0; i < Math.min(count, targets.length); i++) {
      const t = targets[i];
      this.orbitalPillars.push({ x: t.x, y: t.y, radius, life: 0.65, maxLife: 0.65 });
      this.spawnExplosionVfx(t.x, t.y, radius * 1.15, '#a855f7');
      for (let j = this.zombies.length - 1; j >= 0; j--) {
        const z = this.zombies[j];
        if (Math.hypot(z.x - t.x, z.y - t.y) <= radius + z.radius) {
          this.damageZombie(z, dmg, true, '#c084fc', '🛰️ 卫星离子炮');
        }
      }
      // Synergy: 🛰️⚡ 天基雷暴 (Orbital + Lightning -> chains 4 bolts to nearby foes!)
      if ((this.upgrades.skill_lightning || 0) > 0) {
        let chained = 0;
        for (let j = this.zombies.length - 1; j >= 0 && chained < 4; j--) {
          const z = this.zombies[j];
          if (Math.hypot(z.x - t.x, z.y - t.y) <= radius + 120) {
            this.spawnLightningBolt(t.x, t.y, z.x, z.y, '#c084fc');
            z.stunTimer = Math.max(z.stunTimer, 0.7);
            this.damageZombie(z, dmg * 0.45, false, '#c084fc', '🛰️ 卫星离子炮');
            chained++;
          }
        }
      }
    }
    this.sound.playRailgun();
    this.shake = Math.max(this.shake, 12);
  }

  private castMines(lv: number): void {
    const count = 2 + lv;
    const dmg = (95 + lv * 42) * this.getDamageMultiplier();
    const radius = 64 + lv * 10;
    for (let i = 0; i < count; i++) {
      const mx = ROAD_LEFT + 44 + Math.random() * (ROAD_RIGHT - ROAD_LEFT - 88);
      const my = WALL_Y - 70 - Math.random() * 210;
      this.mines.push({ x: mx, y: my, radius, damage: dmg, life: 22 });
    }
    this.sound.playPickup(0.85);
  }

  private castSawblade(lv: number): void {
    const target = this.getPriorityZombie(240);
    if (!target) return;
    const count = lv >= 5 ? 2 : 1;
    const fiery = (this.upgrades.skill_thermobaric || 0) > 0;
    const dmg = (68 + lv * 32) * (fiery ? 1.45 : 1) * this.getDamageMultiplier();
    const baseAngle = Math.atan2(target.y - HERO_Y, target.x - HERO_X);
    for (let i = 0; i < count; i++) {
      const a = baseAngle + (count === 2 ? (i === 0 ? -0.18 : 0.18) : 0);
      this.sawblades.push({
        x: HERO_X,
        y: WALL_Y - 12,
        vx: Math.cos(a) * 430,
        vy: Math.sin(a) * 430,
        returning: false,
        damage: dmg,
        radius: 26 + lv * 3,
        rot: 0,
        tickTimer: 0,
        fiery
      });
    }
    this.sound.playDash();
  }

  private updateSawblades(dt: number): void {
    for (let i = this.sawblades.length - 1; i >= 0; i--) {
      const s = this.sawblades[i];
      s.rot += dt * 18;
      if (!s.returning) {
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        if (s.x < ROAD_LEFT + 22 || s.x > ROAD_RIGHT - 22) s.vx *= -1;
        if (s.y <= 190) s.returning = true;
      } else {
        const dx = HERO_X - s.x;
        const dy = WALL_Y - s.y;
        const d = Math.hypot(dx, dy) || 1;
        s.x += (dx / d) * 470 * dt;
        s.y += (dy / d) * 470 * dt;
        if (d < 28) {
          this.sawblades.splice(i, 1);
          continue;
        }
      }
      s.tickTimer -= dt;
      if (s.tickTimer <= 0) {
        s.tickTimer = 0.16;
        let slicedAny = false;
        for (let j = this.zombies.length - 1; j >= 0; j--) {
          const z = this.zombies[j];
          // Ground-only spinning sawblade cannot slice flying units unless fused into Fiery Saw!
          if (z.isFlying && !s.fiery) continue;
          if (Math.hypot(z.x - s.x, z.y - s.y) <= s.radius + z.radius) {
            slicedAny = true;
            if (s.fiery) {
              z.burnTimer = Math.max(z.burnTimer, 2.8);
              z.burnDps = 22 * this.getDamageMultiplier();
            }
            // Tangential metallic / fiery spark shower + crisp slash ring on hit!
            const hitCol = s.fiery ? '#ff9f1c' : '#fef08a';
            const tang = Math.atan2(z.y - s.y, z.x - s.x) + Math.PI * 0.5;
            for (let sp = 0; sp < 5; sp++) {
              const spread = tang + (Math.random() - 0.5) * 0.9;
              const spd = 110 + Math.random() * 140;
              this.particles.push({
                x: z.x,
                y: z.y,
                vx: Math.cos(spread) * spd,
                vy: Math.sin(spread) * spd,
                size: 3.2 + Math.random() * 2.4,
                color: sp % 2 === 0 ? hitCol : '#ffffff',
                alpha: 0.95,
                life: 0.18 + Math.random() * 0.1,
                maxLife: 0.28,
                additive: true,
                kind: 'spark'
              });
            }
            this.spawnRing(z.x, z.y, hitCol, 26, 0.15);
            this.damageZombie(
              z,
              s.damage,
              false,
              s.fiery ? '#ff7b00' : '#e2e8f0',
              s.fiery ? '🌀🔥 烈焰电锯' : '🌀 回旋锯刃'
            );
          }
        }
        if (slicedAny) {
          this.shake = Math.max(this.shake, 1.6);
        }
      }
    }
  }

  private castBlackhole(lv: number): void {
    const valid = this.zombies.filter((z) => z.hp > 0 && z.y >= 110);
    if (valid.length === 0) return;
    const target = valid.reduce((best, z) => (!best || z.hp > best.hp ? z : best), null as Zombie | null);
    const x = target ? Math.max(ROAD_LEFT + 70, Math.min(ROAD_RIGHT - 70, target.x)) : HERO_X;
    const y = target ? Math.max(150, Math.min(WALL_Y - 140, target.y)) : 360;
    const dur = 2.6 + lv * 0.38;
    this.blackholes.push({
      x,
      y,
      radius: 72 + lv * 9,
      dps: (48 + lv * 24) * this.getDamageMultiplier(),
      boomDmg: (175 + lv * 75) * this.getDamageMultiplier(),
      life: dur,
      maxLife: dur,
      tickTimer: 0.2
    });
    this.spawnRing(x, y, '#a855f7', 92, 0.42);
    this.sound.playMissile();
  }

  private updateBlackholes(dt: number): void {
    for (let i = this.blackholes.length - 1; i >= 0; i--) {
      const bh = this.blackholes[i];
      bh.life -= dt;
      // Swirling accretion sparks drawn inward
      if (Math.random() < dt * 24) {
        const ang = Math.random() * Math.PI * 2;
        const rr = bh.radius * (0.85 + Math.random() * 0.4);
        this.particles.push({
          x: bh.x + Math.cos(ang) * rr,
          y: bh.y + Math.sin(ang) * rr,
          vx: -Math.cos(ang) * 95 - Math.sin(ang) * 45,
          vy: -Math.sin(ang) * 95 + Math.cos(ang) * 45,
          size: 3.5,
          color: Math.random() > 0.4 ? '#c084fc' : '#e879f9',
          alpha: 0.85,
          life: 0.32,
          maxLife: 0.32,
          additive: true,
          kind: 'spark'
        });
      }
      // Balanced distance-attenuated gravity pull (groups mobs without permanent top-of-road stunlock!)
      const outerPullR = bh.radius + 36;
      for (const z of this.zombies) {
        if (z.isBoss || z.kind === 'juggernaut') continue;
        const dx = bh.x - z.x;
        const dy = bh.y - z.y;
        const d = Math.hypot(dx, dy);
        if (d > 10 && d < outerPullR) {
          const isHeavyOrElite =
            z.isElite ||
            z.kind === 'shieldbearer' ||
            z.kind === 'bucket' ||
            z.kind === 'reflector' ||
            z.kind === 'bannerman';
          const falloff = 1 - (d / outerPullR) * 0.62;
          const pullSpd = 84 * falloff * (isHeavyOrElite ? 0.35 : 1);
          z.x += (dx / d) * pullSpd * dt;
          z.y += (dy / d) * pullSpd * 0.85 * dt;
        }
      }
      bh.tickTimer -= dt;
      if (bh.tickTimer <= 0) {
        bh.tickTimer = 0.28;
        for (let j = this.zombies.length - 1; j >= 0; j--) {
          const z = this.zombies[j];
          if (Math.hypot(z.x - bh.x, z.y - bh.y) <= bh.radius + z.radius) {
            this.spawnSparks(z.x, z.y, '#d8b4fe', 3);
            this.damageZombie(z, bh.dps * 0.28, false, '#c084fc', '🌌 黑洞奇点');
          }
        }
      }
      if (bh.life <= 0) {
        this.spawnExplosionVfx(bh.x, bh.y, bh.radius * 1.15, '#a855f7');
        this.sound.playExplosion(true);
        const hasVoidStorm = (this.upgrades.skill_lightning || 0) > 0;
        let bolts = 0;
        for (let j = this.zombies.length - 1; j >= 0; j--) {
          const z = this.zombies[j];
          const dist = Math.hypot(z.x - bh.x, z.y - bh.y);
          if (dist <= bh.radius * 1.1 + z.radius) {
            this.damageZombie(z, bh.boomDmg, true, '#e879f9', hasVoidStorm ? '🌌⚡ 虚空雷暴' : '🌌 黑洞奇点');
          } else if (hasVoidStorm && bolts < 5 && dist <= bh.radius * 2.1) {
            bolts++;
            this.spawnLightningBolt(bh.x, bh.y, z.x, z.y, '#c084fc');
            this.damageZombie(z, bh.boomDmg * 0.75, true, '#c084fc', '🌌⚡ 虚空雷暴');
          }
        }
        this.blackholes.splice(i, 1);
      }
    }
  }

  private updateMines(dt: number): void {
    for (let i = this.mines.length - 1; i >= 0; i--) {
      const m = this.mines[i];
      m.life -= dt;
      if (m.life <= 0) {
        this.mines.splice(i, 1);
        continue;
      }
      let triggered = false;
      for (const z of this.zombies) {
        if (z.isFlying) continue; // Flying units glide cleanly above ground landmines!
        if (Math.hypot(z.x - m.x, z.y - m.y) <= 28 + z.radius) {
          triggered = true;
          break;
        }
      }
      if (triggered) {
        this.mines.splice(i, 1);
        this.spawnExplosionVfx(m.x, m.y, m.radius, '#ff4757');
        this.sound.playExplosion(true);
        this.shake = Math.max(this.shake, 6);
        for (let j = this.zombies.length - 1; j >= 0; j--) {
          const z = this.zombies[j];
          if (z.isFlying) continue; // Ground blast does not hit flying enemies!
          if (Math.hypot(z.x - m.x, z.y - m.y) <= m.radius + z.radius) {
            this.damageZombie(z, m.damage, false, '#ff6b81', '💣 集束地雷阵');
          }
        }
        // Synergy: 💣🔥 烈焰雷区 (Mines + Thermobaric -> leaves burning fire sea!)
        if ((this.upgrades.skill_thermobaric || 0) > 0) {
          this.fireZones.push({
            x: m.x,
            y: m.y,
            radius: m.radius * 0.9,
            dps: 26 * this.getDamageMultiplier(),
            life: 3.0,
            maxLife: 3.0,
            tickTimer: 0.25
          });
        }
      }
    }
  }

  private updateWaves(dt: number): void {
    const hasBoss = this.zombies.some((z) => z.isBoss);
    if (!hasBoss) {
      this.waveTimer -= dt;
      if (this.waveTimer <= 0) {
        this.wave++;
        this.waveTimer = 18;
        const isCampaign = this.save.selectedMode === 'campaign';
        if (isCampaign && (this.wave === 7 || this.wave === 14 || this.wave === 20)) {
          this.spawnBoss();
        } else if (!isCampaign && this.wave % 4 === 0) {
          this.spawnBoss();
        } else if (this.wave % 5 === 0) {
          this.triggerWeatherEvent();
        } else {
          this.showBanner(
            isCampaign ? `第 ${this.wave}/20 波 · 尸潮来袭！` : `第 ${this.wave} 波 · 无尽尸潮升级！`,
            2.2
          );
          this.sound.playLevelUp();
        }
      }
    } else {
      this.bossSummonTimer -= dt;
      if (this.bossSummonTimer <= 0) {
        this.bossSummonTimer = 7.2;
        const boss = this.zombies.find((z) => z.isBoss)!;
        const bossSkillPool: ('laser_beam' | 'rage_dash' | 'portal_summon' | 'hazard_zone')[] = [
          'laser_beam',
          'rage_dash',
          'portal_summon',
          'hazard_zone'
        ];
        const skill =
          this.save.selectedMode === 'bossrush'
            ? bossSkillPool[Math.floor(Math.random() * bossSkillPool.length)]
            : boss.bossSkill || 'portal_summon';
        if (skill === 'laser_beam' && !boss.laserTelegraphTimer) {
          boss.laserTelegraphTimer = 1.45;
          boss.laserTargetX = HERO_X + (Math.random() - 0.5) * 180;
          this.spawnRing(boss.x, boss.y, '#ff2e4c', 110, 0.45);
          this.showBanner('⚠️ 尸王蓄力红线激光扫射！准备开启护盾！', 2.0);
        } else if (skill === 'portal_summon') {
          const px = ROAD_LEFT + 70 + Math.random() * (ROAD_RIGHT - ROAD_LEFT - 140);
          const py = 290 + Math.random() * 110;
          this.spawnRing(px, py, '#a855f7', 95, 0.65);
          this.spawnSparks(px, py, '#c084fc', 14);
          const effStage = this.save.selectedMode === 'campaign' ? this.getCurrentStage().index : 99;
          const portalUnlocked = STAGE_ENEMY_ROSTER.filter(
            (e) =>
              e.unlockStage <= effStage &&
              (e.kind === 'runner' || e.kind === 'bat' || e.kind === 'splitter' || e.kind === 'stalker' || e.kind === 'acidbug')
          ).map((e) => e.kind as ZombieKind);
          const picks: ZombieKind[] = portalUnlocked.length > 0 ? portalUnlocked : ['walker', 'runner'];
          for (let k = 0; k < 3; k++) {
            if (this.zombies.length < 56) {
              this.spawnZombie(picks[k % picks.length]);
              const spawned = this.zombies[this.zombies.length - 1];
              spawned.x = Math.max(ROAD_LEFT + 40, Math.min(ROAD_RIGHT - 40, px + (k - 1) * 32));
              spawned.y = py;
            }
          }
          this.showBanner('🌀 尸王开启虚空传送门！突击尸潮降临！', 2.0);
        } else if (skill === 'hazard_zone') {
          const hx = ROAD_LEFT + 75 + Math.random() * (ROAD_RIGHT - ROAD_LEFT - 150);
          const isFrost = !!boss.bossName?.includes('霜') || !!boss.bossName?.includes('冰') || !!boss.bossName?.includes('零度');
          this.enemyHazards.push({
            x: hx,
            y: WALL_Y - 26,
            radius: 78,
            dps: Math.max(12, Math.round(boss.wallDamage * 0.28)),
            life: 5.0,
            maxLife: 5.0,
            tickTimer: 0.5,
            kind: isFrost ? 'frost' : 'acid'
          });
          this.spawnRing(hx, WALL_Y - 26, isFrost ? '#38bdf8' : '#84cc16', 90, 0.45);
          this.showBanner(isFrost ? '❄️ 尸王释放极寒污染领域！' : '☣️ 尸王释放剧毒腐蚀领域！', 2.0);
        } else {
          // Classic Mortar Fireballs + Rage Dash burst
          this.spawnRing(boss.x, boss.y, '#ff3b5c', 120, 0.45);
          this.spawnZombie('runner');
          this.spawnZombie('runner');
          const isOverlord = !!boss.bossName?.includes('雷霆机甲');
          const isEnraged = boss.hp < boss.maxHp * 0.5;
          const offsets = isEnraged || isOverlord ? [-115, 0, 115] : [-75, 75];
          const orbSpd = isOverlord ? 245 : 195;
          for (const offset of offsets) {
            const tx = Math.max(ROAD_LEFT + 40, Math.min(ROAD_RIGHT - 40, HERO_X + offset));
            const a = Math.atan2(WALL_Y - boss.y, tx - boss.x);
            this.bullets.push({
              x: boss.x,
              y: boss.y + 30,
              vx: Math.cos(a) * orbSpd,
              vy: Math.sin(a) * orbSpd,
              damage: Math.round(boss.wallDamage * 0.75),
              radius: 18,
              life: 4.5,
              pierce: 0,
              hitIds: new Set(),
              kind: 'acid',
              angle: a
            });
          }
          this.showBanner('🔥 尸王发射火球！点击火球可凌空拦截！', 1.8);
        }
      }
    }

    const maxAirdrops =
      this.save.selectedMode === 'bossrush' ? 0 : this.save.selectedMode === 'endless' ? 8 : 3;
    this.crateTimer -= dt;
    if (this.crateTimer <= 0 && this.crates.length < 1 && this.airdropsSpawned < maxAirdrops) {
      this.airdropsSpawned++;
      this.crateTimer = this.hasRelic('golden_compass') ? 54 : 72;
      this.crates.push({
        x: ROAD_LEFT + 70 + Math.random() * (ROAD_RIGHT - ROAD_LEFT - 140),
        y: -40,
        targetY: 240 + Math.random() * 240,
        hp: Math.round(140 + this.wave * 65),
        life: 16
      });
      this.showBanner('📦 空投补给降落！点击或射击开启！', 2.0);
    }

    // Elite Mini-Boss Spawner (Wave 2+)
    if (this.wave >= 2 && !hasBoss) {
      this.eliteTimer -= dt;
      if (this.eliteTimer <= 0) {
        this.eliteTimer = 19;
        const effStage = this.save.selectedMode === 'campaign' ? this.getCurrentStage().index : 99;
        const elitePool: ZombieKind[] = STAGE_ENEMY_ROSTER.filter(
          (e) => e.isEliteCandidate && e.unlockStage <= effStage
        ).map((e) => e.kind as ZombieKind);
        const safePool: ZombieKind[] = elitePool.length > 0 ? elitePool : ['bucket'];
        this.spawnZombie(safePool[Math.floor(Math.random() * safePool.length)], true);
        this.showBanner('👑 精英突变体来袭！击杀掉落大量金币与经验！', 2.0);
      }
    }

    const stage = this.getCurrentStage();
    const diffSpawnMult =
      this.save.selectedMode === 'campaign'
        ? this.save.selectedDifficulty === 'nightmare'
          ? 1.5
          : this.save.selectedDifficulty === 'hard'
            ? 1.25
            : 1.0
        : 1.2;
    // Calibrated 20-wave spawn curve (~700-950 meaningful mobs per run, no 4,000-mob XP/gold inflation!)
    const maxZ = hasBoss
      ? Math.round(28 * diffSpawnMult)
      : Math.min(95, Math.round((20 + this.wave * 3.8) * diffSpawnMult));
    this.spawnTimer -= dt;
    if (this.spawnTimer <= 0 && this.zombies.length < maxZ) {
      this.spawnTimer =
        (hasBoss ? 1.9 : Math.max(0.54, 1.12 - this.wave * 0.04)) /
        (stage.spawnRateMult * diffSpawnMult);
      const batch = hasBoss
        ? 1
        : Math.min(3, 1 + Math.floor(this.wave / 6) + (diffSpawnMult >= 1.5 ? 1 : 0));
      for (let i = 0; i < batch; i++) this.spawnZombie();
    }
  }

  private triggerWeatherEvent(): void {
    const events: { id: 'storm' | 'goldrush' | 'blizzard' | 'bloodfrenzy'; msg: string }[] = [
      { id: 'storm', msg: '⛈️ 突发天气：雷暴降临！野生天雷持续劈击尸潮！' },
      { id: 'goldrush', msg: '💰 突发事件：黄金尸潮！本波金币收益 2.5x！' },
      { id: 'blizzard', msg: '❄️ 突发天气：极地暴风雪！全场僵尸移速 -30%！' },
      { id: 'bloodfrenzy', msg: '🔥 突发事件：狂热时刻！全武器暴击率 +25%！' }
    ];
    const picked = events[Math.floor(Math.random() * events.length)];
    this.weatherEvent = picked.id;
    this.weatherTimer = 24;
    this.weatherTick = 0.6;
    this.showBanner(picked.msg, 3.0);
    this.sound.playOverdrive();
  }

  private spawnZombie(forced?: ZombieKind, isElite = false): void {
    let kind: ZombieKind = forced || 'walker';
    if (!forced) {
      // Progressive Stage-Gated 20-Enemy Unlock Pool (Stages 1..10 gradual escalation; Endless/Daily full roster!)
      const effStage = this.save.selectedMode === 'campaign' ? this.getCurrentStage().index : 99;
      const pool = STAGE_ENEMY_ROSTER.filter(
        (e) => e.unlockStage <= effStage && e.minWave <= this.wave
      );
      if (pool.length > 0) {
        // Slightly boost newly introduced enemies on their debut stage so players feel each new stage's identity!
        let totalW = 0;
        const weights = pool.map((e) => {
          const debutBoost =
            this.save.selectedMode === 'campaign' && e.unlockStage === effStage && effStage > 1 ? 1.85 : 1;
          const w = e.weight * debutBoost;
          totalW += w;
          return w;
        });
        let pick = Math.random() * totalW;
        for (let i = 0; i < pool.length; i++) {
          pick -= weights[i];
          if (pick <= 0) {
            kind = pool[i].kind as ZombieKind;
            break;
          }
        }
      }
    }

    // Calibrated 20-wave scaling: tough & tense W1-W20 without impossible brick walls!
    const expScale = this.wave > 10 ? Math.pow(1.11, this.wave - 10) : 1;
    const dailyHp = this.save.selectedMode === 'daily' ? getTodayDailyModifier().zombieHpMult : 1;
    const diffHp =
      this.save.selectedMode === 'campaign'
        ? DIFFICULTIES[this.save.selectedDifficulty].hpMult
        : 1;
    const dailySpd = this.save.selectedMode === 'daily' ? getTodayDailyModifier().zombieSpdMult : 1;
    const scale =
      1.65 *
      (1 + (this.wave - 1) * 0.42) *
      expScale *
      this.getCurrentStage().hpMult *
      diffHp *
      dailyHp *
      (isElite ? 2.8 : 1);
    const cfg: Record<
      Exclude<ZombieKind, 'boss_tyrant' | 'boss_butcher'>,
      { hp: number; spd: number; rad: number; size: number; dmg: number; xp: number; score: number; cred: number }
    > = {
      walker: { hp: 56, spd: 58, rad: 24, size: 78, dmg: 18, xp: 10, score: 25, cred: 0.45 },
      runner: { hp: 46, spd: 104, rad: 22, size: 70, dmg: 16, xp: 13, score: 35, cred: 0.6 },
      bucket: { hp: 175, spd: 44, rad: 28, size: 92, dmg: 26, xp: 24, score: 65, cred: 1.2 },
      boomer: { hp: 135, spd: 52, rad: 32, size: 104, dmg: 78, xp: 28, score: 80, cred: 1.5 },
      spitter: { hp: 74, spd: 48, rad: 24, size: 82, dmg: 20, xp: 20, score: 55, cred: 1.2 },
      shieldbearer: { hp: 190, spd: 46, rad: 28, size: 92, dmg: 24, xp: 26, score: 72, cred: 1.4 },
      healer: { hp: 96, spd: 46, rad: 25, size: 84, dmg: 16, xp: 30, score: 85, cred: 1.6 },
      assassin: { hp: 68, spd: 118, rad: 21, size: 74, dmg: 28, xp: 26, score: 78, cred: 1.4 },
      juggernaut: { hp: 320, spd: 38, rad: 34, size: 112, dmg: 40, xp: 45, score: 130, cred: 2.5 },
      frostling: { hp: 115, spd: 62, rad: 24, size: 82, dmg: 22, xp: 22, score: 62, cred: 1.2 },
      necro: { hp: 140, spd: 42, rad: 26, size: 88, dmg: 20, xp: 38, score: 110, cred: 2.0 },
      splitter: { hp: 82, spd: 56, rad: 25, size: 82, dmg: 18, xp: 18, score: 48, cred: 0.9 },
      stalker: { hp: 62, spd: 112, rad: 21, size: 74, dmg: 24, xp: 22, score: 64, cred: 1.1 },
      acidbug: { hp: 72, spd: 78, rad: 22, size: 72, dmg: 32, xp: 20, score: 58, cred: 1.0 },
      bannerman: { hp: 185, spd: 48, rad: 28, size: 94, dmg: 22, xp: 34, score: 96, cred: 1.8 },
      reflector: { hp: 210, spd: 45, rad: 29, size: 94, dmg: 24, xp: 36, score: 102, cred: 1.9 },
      jammer: { hp: 165, spd: 44, rad: 27, size: 90, dmg: 20, xp: 38, score: 108, cred: 2.0 },
      bat: { hp: 52, spd: 96, rad: 22, size: 78, dmg: 17, xp: 15, score: 42, cred: 0.75 },
      drone_enemy: { hp: 88, spd: 88, rad: 24, size: 82, dmg: 68, xp: 24, score: 70, cred: 1.35 },
      wyvern: { hp: 235, spd: 48, rad: 30, size: 106, dmg: 26, xp: 40, score: 118, cred: 2.2 }
    };
    const st = cfg[kind as Exclude<ZombieKind, 'boss_tyrant' | 'boss_butcher'>];

    const baseHp = Math.round(st.hp * scale);
    const isIntrinsicElite =
      isElite ||
      kind === 'juggernaut' ||
      kind === 'bannerman' ||
      kind === 'reflector' ||
      kind === 'jammer' ||
      kind === 'wyvern';
    const shieldMax = isIntrinsicElite ? Math.round(baseHp * 0.38) : 0;
    const stageDmgScale = 1 + Math.min(3.5, Math.log2(this.getCurrentStage().hpMult + 1) * 0.42);
    const diffDmgScale =
      this.save.selectedMode === 'campaign'
        ? this.save.selectedDifficulty === 'nightmare'
          ? 2.0
          : this.save.selectedDifficulty === 'hard'
            ? 1.45
            : 1.0
        : 1.25;
    const lateWaveSpeedBoost = this.wave > 10 ? 1 + Math.min(0.14, (this.wave - 10) * 0.014) : 1;
    this.zombies.push({
      id: this.nextId++,
      kind,
      x: ROAD_LEFT + 36 + Math.random() * (ROAD_RIGHT - ROAD_LEFT - 72),
      y: -30 - Math.random() * 40,
      hp: baseHp,
      maxHp: baseHp,
      shieldHp: shieldMax,
      shieldMaxHp: shieldMax,
      speed: st.spd * dailySpd * (1 + Math.min(0.35, (this.wave - 1) * 0.03)) * lateWaveSpeedBoost,
      radius: st.rad * (isElite ? 1.2 : 1),
      size: st.size * (isElite ? 1.25 : 1),
      wallDamage: Math.round(st.dmg * (1 + (this.wave - 1) * 0.1) * stageDmgScale * diffDmgScale * (isElite ? 1.45 : 1)),
      xpValue: st.xp * (isElite ? 3 : 1),
      scoreValue: st.score * (isElite ? 3 : 1),
      creditValue: st.cred * (isElite ? 4 : 1),
      attackTimer: kind === 'healer' ? 3.2 : 0.9,
      skillCd: kind === 'bannerman' ? 3.0 : kind === 'reflector' ? 3.2 : kind === 'jammer' ? 2.5 : undefined,
      flashTimer: 0,
      freezeTimer: 0,
      burnTimer: 0,
      burnDps: 0,
      stunTimer: 0,
      blinkTimer: isElite || kind === 'assassin' ? (kind === 'assassin' ? 2.4 : 3.2) : undefined,
      isBoss: false,
      isElite: isIntrinsicElite,
      isFlying:
        kind === 'bat' ||
        kind === 'drone_enemy' ||
        kind === 'wyvern' ||
        kind === 'frostling' ||
        kind === 'jammer' ||
        kind === 'necro'
    });
  }

  private spawnWorldTitan(): void {
    // 10B HP World Titan ensures even Lv.50 endgame whales compete for the full 60s DPS contest!
    const titanHp = 9_999_999_999;
    this.zombies.push({
      id: this.nextId++,
      kind: 'boss_tyrant',
      x: HERO_X,
      y: 190,
      hp: titanHp,
      maxHp: titanHp,
      shieldHp: 25000,
      shieldMaxHp: 25000,
      speed: 5,
      radius: 62,
      size: 185,
      wallDamage: 25,
      xpValue: 0,
      scoreValue: 50000,
      creditValue: 0,
      attackTimer: 2.2,
      flashTimer: 0,
      freezeTimer: 0,
      burnTimer: 0,
      burnDps: 0,
      stunTimer: 0,
      isBoss: true,
      bossName: '🌌 末日世界巨兽 · 限时讨伐'
    });
    this.bossSummonTimer = 5.5;
    this.sound.setIntensity(1);
    this.sound.playBossWarning();
  }

  private triggerBossRushFinish(): void {
    if (this.state === 'gameover') return;
    this.state = 'gameover';
    this.sound.setIntensity(0);
    this.sound.playOverdrive();
    const dmg = Math.round(this.bossRushTotalDmg);
    const stars = dmg >= 400000 ? 3 : dmg >= 150000 ? 2 : 1;
    const rewardDia = Math.min(60, 15 + Math.round(dmg / 12000));
    this.creditsEarned = Math.min(60, this.creditsEarned + rewardDia);
    const bossRushBonusGold = Math.min(18000, Math.round(1200 + Math.sqrt(Math.max(0, dmg)) * 6.5));
    const isNewBest = dmg > (this.save.bestBossDamage || 0);
    this.emitHud();
    this.callbacks.onGameOver({
      score: Math.max(this.score, dmg),
      wave: this.wave,
      kills: this.kills,
      level: this.level,
      goldEarned: this.goldEarned + bossRushBonusGold,
      creditsEarned: this.creditsEarned,
      isNewBest,
      victory: true,
      stars,
      firstClearBonus: 0,
      bossRushDamage: dmg
    });
  }

  private spawnBoss(): void {
    const isCampaign = this.save.selectedMode === 'campaign';
    const isFinalBoss = isCampaign && this.wave === 20;
    const tier = isCampaign ? (isFinalBoss ? 3 : this.wave >= 14 ? 2 : 1) : Math.max(1, Math.floor(this.wave / 4));
    const chapterIdx = Math.floor((this.getCurrentStage().index - 1) / 8); // 0..3
    const bossIdx = (chapterIdx * 4 + (tier - 1) % 4) % BOSS_ROSTER_16.length;
    const bossDef = BOSS_ROSTER_16[bossIdx];
    const kind: ZombieKind = isFinalBoss || tier % 2 === 0 ? 'boss_butcher' : 'boss_tyrant';
    const name = isFinalBoss ? `👑 关底·${bossDef.name.replace(/^[^\s]+\s/, '')}` : bossDef.name;
    const expScale =
      this.wave <= 10
        ? 1
        : this.wave <= 20
          ? Math.pow(1.11, this.wave - 10)
          : Math.pow(1.11, 10) * Math.pow(1.062, this.wave - 20);
    const tierScale =
      tier <= 5
        ? Math.pow(1.72, tier - 1)
        : Math.pow(1.72, 4) * Math.pow(1.15, tier - 5);
    const diffHp =
      this.save.selectedMode === 'campaign'
        ? DIFFICULTIES[this.save.selectedDifficulty].hpMult
        : 1;
    const hp = Math.round(
      2600 * tierScale * expScale * this.getCurrentStage().hpMult * diffHp * (isFinalBoss ? 1.45 : 1)
    );
    const bossShield = Math.round(hp * bossDef.shield);

    const bossSkills: ('laser_beam' | 'rage_dash' | 'portal_summon' | 'hazard_zone')[] = [
      'laser_beam',
      'rage_dash',
      'portal_summon',
      'hazard_zone'
    ];
    const bossStageDmg = 1 + Math.min(3.5, Math.log2(this.getCurrentStage().hpMult + 1) * 0.42);
    const bossDiffDmg =
      this.save.selectedMode === 'campaign'
        ? this.save.selectedDifficulty === 'nightmare'
          ? 2.0
          : this.save.selectedDifficulty === 'hard'
            ? 1.45
            : 1.0
        : 1.25;
    this.zombies.push({
      id: this.nextId++,
      kind,
      x: HERO_X,
      y: -60,
      hp,
      maxHp: hp,
      shieldHp: bossShield,
      shieldMaxHp: bossShield,
      speed: 38 + Math.min(28, tier * 4),
      radius: 58,
      size: isFinalBoss ? 190 : 175,
      wallDamage: Math.round(65 * tier * bossStageDmg * bossDiffDmg),
      xpValue: 180,
      scoreValue: 1800 * tier,
      creditValue: 35 * tier,
      attackTimer: 1.3,
      bossSkill: bossSkills[bossIdx % bossSkills.length],
      flashTimer: 0,
      freezeTimer: 0,
      burnTimer: 0,
      burnDps: 0,
      stunTimer: 0,
      isBoss: true,
      bossName: name
    });

    this.sound.playBossWarning();
    this.sound.setIntensity(1);
    this.shake = 14;
    this.showBanner(`⚠️ 尸王降临：${name}`, 3.0);
  }

  private updateZombies(dt: number): void {
    for (let i = this.zombies.length - 1; i >= 0; i--) {
      const z = this.zombies[i];
      if (z.hp <= 0) continue;

      if (z.flashTimer > 0) z.flashTimer -= dt;
      if (z.hasteTimer && z.hasteTimer > 0) z.hasteTimer -= dt;
      if (z.slowTimer && z.slowTimer > 0) z.slowTimer -= dt;
      if (z.reflectTimer && z.reflectTimer > 0) z.reflectTimer -= dt;

      // Universal 5-Type Status Immunities across ALL skills, pets, drones & guns!
      if (z.freezeTimer > 0 && (z.kind === 'frostling' || (z.isBoss && !!z.bossName?.includes('霜')))) {
        z.freezeTimer = 0;
        if (Math.random() < 0.18) this.spawnDamageText(z.x, z.y - z.size * 0.42, '❄️ 冰免', '#bae6fd', false);
      }
      if (z.burnTimer > 0 && (z.kind === 'boomer' || (z.isBoss && !!z.bossName?.includes('炎')))) {
        z.burnTimer = 0;
        if (Math.random() < 0.18) this.spawnDamageText(z.x, z.y - z.size * 0.42, '🔥 烧免', '#fb923c', false);
      }
      if (z.poisonTimer && z.poisonTimer > 0 && (z.kind === 'acidbug' || (z.isBoss && !!z.bossName?.includes('毒')))) {
        z.poisonTimer = 0;
        if (Math.random() < 0.18) this.spawnDamageText(z.x, z.y - z.size * 0.42, '☣️ 毒免', '#4ade80', false);
      }
      if (z.stunTimer > 0 && (z.kind === 'jammer' || z.kind === 'juggernaut')) {
        z.stunTimer = 0;
        if (Math.random() < 0.18) this.spawnDamageText(z.x, z.y - z.size * 0.42, '⚡ 晕免', '#fde047', false);
      }

      if (z.burnTimer > 0) {
        z.burnTimer -= dt;
        if (Math.random() < dt * 4) {
          this.damageZombie(z, z.burnDps * 0.25, false, '#ff7b00', '🔥 烈焰灼烧');
          if (z.hp <= 0) continue;
        }
      }

      if (z.poisonTimer && z.poisonTimer > 0) {
        z.poisonTimer -= dt;
        if (Math.random() < dt * 3.5) {
          this.damageZombie(z, (z.poisonDps || 12) * 0.28, false, '#4ade80', '☣️ 剧毒蚀骨');
          if (z.hp <= 0) continue;
        }
      }
      const ccDecay =
        this.save.selectedMode === 'campaign'
          ? this.save.selectedDifficulty === 'nightmare'
            ? 1.55
            : this.save.selectedDifficulty === 'hard'
              ? 1.25
              : 1
          : 1;
      if (z.freezeTimer > 0) {
        const frostHold = this.save.selectedHero === 'frost' ? (z.isBoss ? 1.2 : 1.35) : 1;
        z.freezeTimer -= (dt * ccDecay) / frostHold;
        continue;
      }
      if (z.stunTimer > 0) {
        z.stunTimer -= dt * ccDecay;
        continue;
      }

      // Boss Skill 1: Red-Line Warning Laser Barrage countdown & fire!
      if (z.isBoss && z.laserTelegraphTimer && z.laserTelegraphTimer > 0) {
        z.laserTelegraphTimer -= dt;
        if (z.laserTelegraphTimer <= 0) {
          const tx = z.laserTargetX ?? HERO_X;
          this.lasers.push({ x1: z.x, y1: z.y + 18, x2: tx, y2: WALL_Y, width: 28, life: 0.35, maxLife: 0.35 });
          this.spawnExplosionVfx(tx, WALL_Y - 8, 85, '#ff2e4c');
          this.damageWall(Math.round(z.wallDamage * 1.15));
          this.shake = Math.max(this.shake, 10);
          z.laserTelegraphTimer = 0;
        }
      }

      // Boss Skill 2: Half-HP Rage Dash forward burst!
      if (z.isBoss && !z.rageDashed && z.hp < z.maxHp * 0.52 && z.y > 90 && z.y < WALL_Y - 140) {
        z.rageDashed = true;
        this.spawnRing(z.x, z.y, '#ff2e4c', 120, 0.45);
        this.spawnSparks(z.x, z.y, '#fb7185', 14);
        z.y = Math.min(WALL_Y - 95, z.y + 105);
        z.hasteTimer = 4.0;
        this.spawnRing(z.x, z.y, '#ff7b00', 110, 0.45);
        this.showBanner('🔥 尸王半血狂暴冲锋！移速大幅提升！', 2.0);
        this.sound.playDash();
      }

      // New Elite Active Skills: Bannerman Haste Aura / Reflector Hex Shield / Jammer EMP Pulse
      if (z.skillCd !== undefined && z.y > 90) {
        z.skillCd -= dt;
        if (z.skillCd <= 0) {
          if (z.kind === 'bannerman') {
            z.skillCd = 4.4;
            this.spawnRing(z.x, z.y, '#fb7185', 155, 0.5);
            for (const ally of this.zombies) {
              if (ally.hp > 0 && Math.hypot(ally.x - z.x, ally.y - z.y) <= 165) {
                ally.hasteTimer = Math.max(ally.hasteTimer || 0, 3.0);
              }
            }
            this.spawnDamageText(z.x, z.y - 34, '🚩 狂暴加速', '#fb7185', false);
          } else if (z.kind === 'reflector') {
            z.skillCd = 5.6;
            z.reflectTimer = 2.5;
            this.spawnRing(z.x, z.y, '#38bdf8', 72, 0.4);
            this.spawnDamageText(z.x, z.y - 34, '💠 折射护盾', '#7dd3fc', false);
          } else if (z.kind === 'jammer') {
            z.skillCd = 3.2;
            this.spawnRing(z.x, z.y, '#a855f7', 120, 0.45);
            this.spawnDamageText(z.x, z.y - 34, '📡 电磁干扰', '#c084fc', false);
          }
        }
      }

      // Elite Phantom Blink (lateral dash every 5s when unfrozen & mid-field!)
      if (z.isElite && z.blinkTimer !== undefined && z.y > 120 && z.y < WALL_Y - 120) {
        z.blinkTimer -= dt;
        if (z.blinkTimer <= 0) {
          z.blinkTimer = 4.8;
          this.spawnRing(z.x, z.y, '#e879f9', 48, 0.3);
          this.spawnSparks(z.x, z.y, '#e879f9', 8);
          const dir = z.x > HERO_X ? -1 : 1;
          const jumpX = dir * (95 + Math.random() * 45);
          z.x = Math.max(ROAD_LEFT + 44, Math.min(ROAD_RIGHT - 44, z.x + jumpX));
          z.y = Math.min(WALL_Y - 95, z.y + 34);
          this.spawnRing(z.x, z.y, '#c084fc', 54, 0.32);
          this.spawnDamageText(z.x, z.y - z.size * 0.45, '⚡ 闪现', '#e879f9', false);
          this.sound.playDash();
        }
      }

      const stopY =
        z.kind === 'spitter'
          ? 490
          : z.kind === 'wyvern'
            ? 420
            : z.kind === 'healer' || z.kind === 'necro' || z.kind === 'jammer'
              ? 430
              : WALL_Y - 18 - z.radius * 0.45;
      if (z.y < stopY) {
        const burnSlow = z.burnTimer > 0 ? 0.72 : 1;
        const electroSlow = z.slowTimer && z.slowTimer > 0 ? 0.65 : 1;
        const hasteBoost = z.hasteTimer && z.hasteTimer > 0 ? 1.45 : 1;
        const stalkerBurst = z.kind === 'stalker' && z.y > 350 ? 1.28 : 1;
        const weatherSpd =
          this.weatherEvent === 'blizzard' ? 0.7 : this.weatherEvent === 'bloodfrenzy' ? 1.18 : 1;
        z.y += z.speed * burnSlow * electroSlow * hasteBoost * stalkerBurst * weatherSpd * dt;

        // Footstep asphalt dust puffs for sprinters & heavy stompers (strictly capped for 60fps!)
        if (this.particles.length < 160 && z.y > 40) {
          const isSprinter = z.kind === 'runner' || z.kind === 'assassin' || z.kind === 'stalker';
          const isHeavy = z.isBoss || z.kind === 'juggernaut';
          if ((isSprinter && Math.random() < dt * 5.5) || (isHeavy && Math.random() < dt * 3.5)) {
            this.particles.push({
              x: z.x + (Math.random() - 0.5) * z.size * 0.34,
              y: z.y + z.size * 0.34,
              vx: (Math.random() - 0.5) * 18,
              vy: -18 - Math.random() * 14,
              size: isHeavy ? 8 + Math.random() * 5 : 4 + Math.random() * 3,
              color: isHeavy ? 'rgba(148, 163, 184, 0.38)' : 'rgba(203, 213, 225, 0.32)',
              alpha: 0.45,
              life: 0.32,
              maxLife: 0.32,
              kind: 'smoke'
            });
          }
        }
      } else {
        z.attackTimer -= dt;
        if (z.attackTimer <= 0) {
          if (z.kind === 'necro') {
            z.attackTimer = 4.5;
            this.spawnRing(z.x, z.y, '#a855f7', 95, 0.4);
            if (this.zombies.length < 58) {
              this.spawnZombie('runner');
              this.spawnZombie('runner');
            }
            this.spawnDamageText(z.x, z.y - 26, '☠️ 死灵召唤', '#c084fc', false);
          } else if (z.kind === 'healer') {
            z.attackTimer = 3.5;
            this.spawnRing(z.x, z.y, '#4ade80', 130, 0.45);
            for (const ally of this.zombies) {
              if (ally.hp > 0 && Math.hypot(ally.x - z.x, ally.y - z.y) <= 135) {
                ally.hp = Math.min(ally.maxHp, ally.hp + Math.round(ally.maxHp * 0.08));
              }
            }
            this.spawnDamageText(z.x, z.y - 26, '💚 群体治愈', '#4ade80', false);
          } else if (z.kind === 'boomer' || z.kind === 'acidbug' || z.kind === 'drone_enemy') {
            const blastCol = z.kind === 'drone_enemy' ? '#ff2e4c' : '#84cc16';
            this.spawnExplosionVfx(z.x, WALL_Y - 10, z.kind === 'acidbug' ? 82 : 102, blastCol);
            this.sound.playExplosion(true);
            this.damageWall(z.wallDamage);
            if (z.kind === 'acidbug') {
              this.enemyHazards.push({
                x: z.x,
                y: WALL_Y - 18,
                radius: 56,
                dps: Math.max(8, Math.round(z.wallDamage * 0.3)),
                life: 4.0,
                maxLife: 4.0,
                tickTimer: 0.6,
                kind: 'acid'
              });
            }
            this.killZombie(z, false);
            continue;
          } else if (z.kind === 'spitter' || z.kind === 'wyvern') {
            z.attackTimer = z.kind === 'wyvern' ? 2.6 : 2.4;
            const spread = z.kind === 'wyvern' ? [-42, 42] : [0];
            for (const vx of spread) {
              this.bullets.push({
                x: z.x + vx * 0.25,
                y: z.y + 15,
                vx,
                vy: 265,
                damage: z.kind === 'wyvern' ? Math.round(z.wallDamage * 0.65) : z.wallDamage,
                radius: z.kind === 'wyvern' ? 12 : 11,
                life: 2.5,
                pierce: 0,
                hitIds: new Set(),
                kind: 'acid',
                angle: Math.atan2(265, vx)
              });
            }
          } else {
            z.attackTimer = z.isBoss ? 1.35 : 1.15;
            this.damageWall(z.wallDamage);
            const teslaLv = this.upgrades.wall_tesla || 0;
            if (teslaLv > 0) {
              this.spawnLightningBolt(z.x, WALL_Y, z.x, z.y, '#38bdf8');
              z.y -= z.isBoss || z.kind === 'juggernaut' ? 10 : 42;
              this.damageZombie(z, (34 + teslaLv * 24) * this.getDamageMultiplier(), false, '#38bdf8', '⚡ 高压电网');
            }
          }
        }
      }
    }
  }

  private updateBullets(dt: number): void {
    for (let i = this.bullets.length - 1; i >= 0; i--) {
      const b = this.bullets[i];
      b.life -= dt;
      b.x += b.vx * dt;
      b.y += b.vy * dt;

      if (b.life <= 0 || b.x < -30 || b.x > STAGE_W + 30 || b.y < -60 || b.y > STAGE_H + 40) {
        this.bullets.splice(i, 1);
        continue;
      }

      // Live flight trails (capped for 60fps at 10x speed)
      if (this.particles.length < 220 && (b.kind === 'thermo' || b.incendiary)) {
        this.particles.push({
          x: b.x + (Math.random() - 0.5) * 6,
          y: b.y + (Math.random() - 0.5) * 6,
          vx: (Math.random() - 0.5) * 35,
          vy: 40 + Math.random() * 35,
          size: b.kind === 'thermo' ? 8 : 5,
          color: Math.random() > 0.4 ? '#ff7b00' : '#ffd43b',
          alpha: 0.9,
          life: 0.22,
          maxLife: 0.22,
          additive: true,
          kind: 'spark'
        });
      } else if (this.particles.length < 220 && b.kind === 'cryo') {
        this.particles.push({
          x: b.x + (Math.random() - 0.5) * 8,
          y: b.y + (Math.random() - 0.5) * 8,
          vx: (Math.random() - 0.5) * 28,
          vy: 25,
          size: 6,
          color: '#bae6fd',
          alpha: 0.85,
          life: 0.25,
          maxLife: 0.25,
          additive: true,
          kind: 'frost'
        });
      }

      if (b.kind === 'acid') {
        // Intercepted by active High-Energy Laser Beams or Armored Trucks!
        let intercepted = false;
        for (const tr of this.trucks) {
          if (Math.hypot(b.x - tr.x, b.y - tr.y) < 48) {
            intercepted = true;
            break;
          }
        }
        if (!intercepted) {
          for (const beam of this.lasers) {
            const dx = beam.x2 - beam.x1;
            const dy = beam.y2 - beam.y1;
            const lenSq = dx * dx + dy * dy || 1;
            const t = Math.max(0, Math.min(1, ((b.x - beam.x1) * dx + (b.y - beam.y1) * dy) / lenSq));
            const px = beam.x1 + t * dx;
            const py = beam.y1 + t * dy;
            if (Math.hypot(b.x - px, b.y - py) <= beam.width * 0.6 + b.radius) {
              intercepted = true;
              break;
            }
          }
        }
        if (intercepted) {
          this.spawnSparks(b.x, b.y, '#7dd3fc', 10);
          this.spawnDamageText(b.x, b.y, '🛡️ 拦截', '#7dd3fc', false);
          this.bullets.splice(i, 1);
          continue;
        }

        if (b.y >= WALL_Y - 8) {
          this.damageWall(b.damage);
          this.spawnSparks(b.x, WALL_Y - 8, '#a3e635', 8);
          this.bullets.splice(i, 1);
        }
        continue;
      }

      // Mid-air interception: player bullets shoot down enemy fireballs & acid!
      let interceptedEnemyProj = false;
      for (let eIdx = this.bullets.length - 1; eIdx >= 0; eIdx--) {
        if (eIdx === i) continue;
        const ep = this.bullets[eIdx];
        if (ep.kind !== 'acid') continue;
        if (Math.hypot(b.x - ep.x, b.y - ep.y) <= b.radius + ep.radius + 7) {
          this.spawnSparks(ep.x, ep.y, '#fef08a', 9);
          this.spawnDamageText(ep.x, ep.y, '🛡️ 拦截', '#7dd3fc', false);
          this.bullets.splice(eIdx, 1);
          if (eIdx < i) i--;
          if (b.pierce > 0) {
            b.pierce--;
          } else {
            interceptedEnemyProj = true;
          }
          break;
        }
      }
      if (interceptedEnemyProj) {
        this.bullets.splice(i, 1);
        continue;
      }

      // Supply crate hit
      let consumed = false;
      for (let cIdx = this.crates.length - 1; cIdx >= 0; cIdx--) {
        const c = this.crates[cIdx];
        if (Math.hypot(b.x - c.x, b.y - c.y) < 34) {
          c.hp -= b.damage;
          this.spawnSparks(c.x, c.y, '#ffd43b', 5);
          consumed = true;
          if (c.hp <= 0) this.collectCrate(cIdx);
          break;
        }
      }
      if (consumed) {
        this.bullets.splice(i, 1);
        continue;
      }

      for (let j = this.zombies.length - 1; j >= 0; j--) {
        const z = this.zombies[j];
        if (b.hitIds.has(z.id)) continue;
        if (Math.hypot(b.x - z.x, b.y - z.y) <= b.radius + z.radius) {
          b.hitIds.add(z.id);

          if (b.kind === 'thermo' && b.aoeRadius) {
            this.spawnExplosionVfx(b.x, b.y, b.aoeRadius * 1.15, '#ff6b00');
            this.sound.playExplosion(true);
            this.shake = Math.max(this.shake, 9);
            const lv = this.upgrades.skill_thermobaric || 1;
            const fireDur = this.hasRelic('scorched_earth') ? 6.3 : 4.5;
            this.fireZones.push({
              x: b.x,
              y: b.y,
              radius: b.aoeRadius,
              dps: (26 + lv * 14) * this.getDamageMultiplier(),
              life: fireDur,
              maxLife: fireDur,
              tickTimer: 0.25
            });
            for (let k = this.zombies.length - 1; k >= 0; k--) {
              const t = this.zombies[k];
              if (Math.hypot(t.x - b.x, t.y - b.y) <= b.aoeRadius + t.radius) {
                t.burnTimer = Math.max(t.burnTimer, 3.5);
                t.burnDps = (20 + lv * 10) * this.getDamageMultiplier();
                this.damageZombie(t, b.damage, false, '#ff7b00', '🔥 温压燃烧弹');
              }
            }
            consumed = true;
            break;
          }

          if (b.kind === 'cryo') {
            z.freezeTimer = Math.max(z.freezeTimer, z.isBoss ? 0.75 : b.freezeDuration || 2.0);
            this.spawnFrostBurst(z.x, z.y, 58);
          }

          if (b.kind === 'normal') {
            this.spawnSplitBullets(z.x, z.y, z.id, b.damage);
            if (b.incendiary) {
              z.burnTimer = Math.max(z.burnTimer, 2.4);
              z.burnDps = 20 * this.getDamageMultiplier();
            }
            if (b.knockback && !z.isBoss && z.kind !== 'juggernaut') {
              z.y = Math.max(40, z.y - b.knockback);
            }
          }

          this.damageZombie(
            z,
            b.damage,
            false,
            b.incendiary ? '#ff7b00' : b.weaponColor || '#38bdf8',
            b.sourceLabel || (b.kind === 'cryo' ? '❄️ 干冰急冻弹' : '🔫 主枪射击')
          );
          if (b.pierce > 0) {
            b.pierce--;
          } else {
            consumed = true;
            break;
          }
        }
      }

      if (consumed) this.bullets.splice(i, 1);
    }
  }

  private spawnSplitBullets(ox: number, oy: number, excludeId: number, baseDmg: number): void {
    const lv = this.upgrades.gun_split || 0;
    if (lv <= 0 || this.bullets.length >= 280) return;
    const count = lv + 1;
    const spd = 620;
    for (let i = 0; i < count; i++) {
      const a = -Math.PI / 2 + (i - (count - 1) / 2) * 0.55 + (Math.random() - 0.5) * 0.14;
      this.bullets.push({
        x: ox,
        y: oy,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        damage: baseDmg * 0.58,
        radius: 8,
        life: 0.65,
        pierce: 0,
        hitIds: new Set([excludeId]),
        kind: 'split',
        angle: a
      });
    }
  }

  private updateFireZones(dt: number): void {
    // Update Enemy Acid / Frost Contamination Zones
    for (let i = this.enemyHazards.length - 1; i >= 0; i--) {
      const hz = this.enemyHazards[i];
      hz.life -= dt;
      if (hz.life <= 0) {
        this.enemyHazards.splice(i, 1);
        continue;
      }
      hz.tickTimer -= dt;
      if (hz.tickTimer <= 0) {
        hz.tickTimer = 0.75;
        if (hz.y >= WALL_Y - hz.radius - 16) {
          this.damageWall(Math.max(4, Math.round(hz.dps * 0.75)));
        }
      }
    }
    for (let i = this.fireZones.length - 1; i >= 0; i--) {
      const fz = this.fireZones[i];
      fz.life -= dt;
      if (fz.life <= 0) {
        this.fireZones.splice(i, 1);
        continue;
      }
      if (Math.random() < dt * 16) {
        const a = Math.random() * Math.PI * 2;
        const r = Math.random() * fz.radius * 0.85;
        this.particles.push({
          x: fz.x + Math.cos(a) * r,
          y: fz.y + Math.sin(a) * r,
          vx: (Math.random() - 0.5) * 20,
          vy: -55 - Math.random() * 55,
          size: 5 + Math.random() * 6,
          color: Math.random() > 0.35 ? '#ff7b00' : '#fef08a',
          alpha: 0.9,
          life: 0.35,
          maxLife: 0.35,
          additive: true,
          kind: 'spark'
        });
      }
      fz.tickTimer -= dt;
      if (fz.tickTimer <= 0) {
        fz.tickTimer = 0.35;
        for (let j = this.zombies.length - 1; j >= 0; j--) {
          const z = this.zombies[j];
          if (Math.hypot(z.x - fz.x, z.y - fz.y) <= fz.radius + z.radius) {
            z.burnTimer = Math.max(z.burnTimer, 1.2);
            z.burnDps = fz.dps;
            this.damageZombie(z, fz.dps * 0.35, false, '#ff7b00', '🔥 温压燃烧弹');
          }
        }
      }
    }
  }

  private updateTrucks(dt: number): void {
    for (let i = this.trucks.length - 1; i >= 0; i--) {
      const t = this.trucks[i];
      t.y -= 520 * dt;
      if (t.jolt && t.jolt > 0) t.jolt = Math.max(0, t.jolt - dt * 7.5);

      // Tire smoke trail
      if (Math.random() < dt * 30) {
        this.particles.push({
          x: t.x + (Math.random() > 0.5 ? -28 : 28),
          y: t.y + 46,
          vx: (Math.random() - 0.5) * 25,
          vy: 45,
          size: 14,
          color: 'rgba(200,210,225,0.45)',
          alpha: 0.55,
          life: 0.35,
          maxLife: 0.35,
          kind: 'smoke'
        });
      }

      const hasMineTruck = (this.upgrades.skill_mines || 0) > 0;
      let rammedCount = 0;
      for (let j = this.zombies.length - 1; j >= 0; j--) {
        const z = this.zombies[j];
        if (z.isFlying) continue; // Armored Truck only crushes ground enemies!
        if (t.hitIds.has(z.id)) continue;
        if (Math.abs(z.x - t.x) < 48 + z.radius && Math.abs(z.y - t.y) < 58 + z.radius) {
          t.hitIds.add(z.id);
          rammedCount++;
          // Heavy directional ramming plow: knock both back AND sideways away from front bumper!
          const sideSign = z.x >= t.x ? 1 : -1;
          z.y = Math.max(20, z.y - (z.isBoss ? 26 : 98));
          z.x = Math.max(ROAD_LEFT + 18, Math.min(ROAD_RIGHT - 18, z.x + sideSign * (z.isBoss ? 8 : 28)));
          z.stunTimer = Math.max(z.stunTimer, 0.75);
          // Shockwave ring + directional metal sparks + road dust plume!
          this.spawnRing(z.x, z.y, hasMineTruck ? '#fb923c' : '#fef08a', hasMineTruck ? 68 : 48, 0.24);
          for (let d = 0; d < 4; d++) {
            this.particles.push({
              x: z.x + (Math.random() - 0.5) * 16,
              y: z.y + (Math.random() - 0.5) * 12,
              vx: sideSign * (65 + Math.random() * 85),
              vy: -55 - Math.random() * 70,
              size: 10 + Math.random() * 7,
              color: 'rgba(226,232,240,0.62)',
              alpha: 0.65,
              life: 0.28,
              maxLife: 0.28,
              kind: 'smoke'
            });
          }
          if (hasMineTruck) {
            this.spawnExplosionVfx(z.x, z.y, 76, '#fb923c');
            this.damageZombie(z, t.damage * 1.3, true, '#fb923c', '🚛💣 爆破装甲车');
          } else {
            this.spawnSparks(z.x, z.y, '#ffd43b', 14);
            this.damageZombie(z, t.damage, true, '#ffd43b', '🚛 装甲车碾压');
          }
        }
      }
      if (rammedCount > 0) {
        t.jolt = 1;
        this.shake = Math.max(this.shake, hasMineTruck ? 6.8 : 4.6);
        if (!t.lastHitSfx || this.elapsed - t.lastHitSfx >= 0.14) {
          t.lastHitSfx = this.elapsed;
          this.sound.playExplosion(true);
        }
      }
      if (t.y < -120) this.trucks.splice(i, 1);
    }
  }

  private updateTornados(dt: number): void {
    for (let i = this.tornados.length - 1; i >= 0; i--) {
      const tor = this.tornados[i];
      tor.life -= dt;
      if (tor.life <= 0) {
        this.tornados.splice(i, 1);
        continue;
      }
      tor.x += tor.vx * dt;
      tor.y += tor.vy * dt;
      if (tor.x < ROAD_LEFT + 50 || tor.x > ROAD_RIGHT - 50) tor.vx *= -1;
      if (tor.y < 120 || tor.y > WALL_Y - 100) tor.vy *= -1;

      for (const z of this.zombies) {
        if (z.isBoss || z.kind === 'juggernaut') continue;
        const dx = tor.x - z.x;
        const dy = tor.y - z.y;
        const d = Math.hypot(dx, dy);
        if (d > 10 && d < tor.radius + 32) {
          const isHeavyOrElite =
            z.isElite ||
            z.kind === 'shieldbearer' ||
            z.kind === 'bucket' ||
            z.kind === 'reflector' ||
            z.kind === 'bannerman';
          const resist = isHeavyOrElite ? 0.4 : 1;
          z.x += (dx / d) * 56 * resist * dt;
          z.y += (dy / d) * 38 * resist * dt;
        }
      }

      tor.tickTimer -= dt;
      if (tor.tickTimer <= 0) {
        tor.tickTimer = 0.3;
        const isFireTornado = (this.upgrades.skill_thermobaric || 0) > 0;
        for (let j = this.zombies.length - 1; j >= 0; j--) {
          const z = this.zombies[j];
          if (Math.hypot(z.x - tor.x, z.y - tor.y) <= tor.radius + z.radius) {
            if (isFireTornado) {
              z.burnTimer = Math.max(z.burnTimer, 2.6);
              z.burnDps = 22 * this.getDamageMultiplier();
            }
            if (!z.isBoss) {
              z.x = Math.max(ROAD_LEFT + 18, Math.min(ROAD_RIGHT - 18, z.x + (Math.random() - 0.5) * 9));
            }
            this.spawnSparks(z.x, z.y, isFireTornado ? '#fb923c' : '#bae6fd', 3);
            this.damageZombie(
              z,
              tor.dps * (isFireTornado ? 0.435 : 0.3),
              false,
              isFireTornado ? '#ff7b00' : '#7dd3fc',
              isFireTornado ? '🌪️🔥 烈焰风暴' : '🌪️ 旋风加农'
            );
          }
        }
      }
    }
  }

  private updateCrates(dt: number): void {
    for (let i = this.crates.length - 1; i >= 0; i--) {
      const c = this.crates[i];
      if (c.y < c.targetY) {
        c.y = Math.min(c.targetY, c.y + 180 * dt);
      } else {
        c.life -= dt;
      }
      if (c.life <= 0) this.crates.splice(i, 1);
    }
  }

  private collectCrate(idx: number): void {
    const c = this.crates[idx];
    if (!c) return;
    this.crates.splice(idx, 1);

    this.sound.playOverdrive();
    this.spawnRing(c.x, c.y, c.isSkillChest ? '#e879f9' : '#ffd43b', 115, 0.48);
    this.spawnSparks(c.x, c.y, c.isSkillChest ? '#e879f9' : '#ffd43b', 22);

    if (c.isSkillChest) {
      this.spawnDamageText(c.x, c.y - 10, '🎁 免费技能宝箱!', '#e879f9', true);
      this.showBanner('🎁 精英技能宝箱！免费挑选一项强化！', 2.0);
      this.triggerLevelUp();
      return;
    }

    const roll = Math.floor(Math.random() * 4);

    if (roll === 0) {
      this.frenzyTimer = 12;
      this.spawnDamageText(c.x, c.y - 10, '⚡ 火力狂潮 12s!', '#ffd43b', true);
      this.showBanner('⚡ 空投：火力狂潮！12 秒射速 +55%！', 2.2);
    } else if (roll === 1) {
      for (const z of this.zombies) {
        z.freezeTimer = Math.max(z.freezeTimer, z.isBoss ? 1.5 : 3.5);
      }
      this.spawnFrostBurst(HERO_X, 420, 260);
      this.spawnDamageText(c.x, c.y - 10, '❄️ 全场极寒冰封!', '#7dd3fc', true);
      this.showBanner('❄️ 空投：绝对零度寒潮！全场僵尸冰封！', 2.2);
    } else if (roll === 2) {
      const heal = Math.round(this.wallMaxHp * 0.3);
      this.wallHp = Math.min(this.wallMaxHp, this.wallHp + heal);
      this.goldEarned += 240;
      this.spawnDamageText(c.x, c.y - 10, `+${heal}防线 +240💰`, '#2ed573', true);
      this.showBanner(`🛡️ 空投：紧急抢修！防线 +30% · 💰+240！`, 2.2);
    } else {
      this.airstrikeCharge = 100;
      this.spawnDamageText(c.x, c.y - 10, '✈️ 轰炸瞬间就绪!', '#ff7b00', true);
      this.showBanner('✈️ 空投：战略补给！战术轰炸瞬间满能！', 2.2);
    }
    this.emitHud();
  }

  private damageZombie(
    z: Zombie,
    rawDmg: number,
    forceCrit = false,
    hitColor = '#38bdf8',
    sourceLabel = '🔫 主枪与技能'
  ): void {
    if (z.hp <= 0) return;
    const heroId = this.getCurrentHero().id;
    const heroCrit =
      heroId === 'wukong'
        ? 0.16
        : heroId === 'valkyrie'
          ? 0.14
          : heroId === 'frost'
            ? 0.12
            : heroId === 'sakura'
              ? 0.1
              : 0;
    const petSkinCrit = this.hasActivePet()
      ? getEquippedPetSkin(this.save.equippedPet, this.save.equippedPetSkins)?.critBonus || 0
      : 0;
    const gemCrit = this.getGemStatSum('critRate') / 100;
    const weatherCrit = this.weatherEvent === 'bloodfrenzy' ? 0.25 : 0;
    const dailyCrit = this.save.selectedMode === 'daily' ? getTodayDailyModifier().critBonus : 0;
    const gearCrit = (this.save.gear?.gloves || 0) * 0.01 + this.getEnchantSum('crit') / 100;
    const skinPetCrit =
      this.getCurrentSkin().critBonus +
      (this.hasActivePet() ? this.getCurrentPet().critBonus : 0) +
      petSkinCrit +
      this.getCurrentWeapon().critBonus +
      (this.hasActivePet() ? (this.save.petTalents?.pt_crit || 0) * 0.012 : 0);
    const setTier = getGearSetTier(this.save.gear);
    const setCrit = setTier >= 5 ? 0.3 : setTier >= 4 ? 0.22 : setTier >= 3 ? 0.15 : setTier >= 2 ? 0.08 : 0;
    const feverCrit = this.frenzyTimer > 0 ? 0.25 : 0;
    const critChance =
      0.08 +
      this.save.meta.crit * 0.02 +
      (this.upgrades.gun_rapid || 0) * 0.05 +
      heroCrit +
      gemCrit +
      gearCrit +
      skinPetCrit +
      setCrit +
      feverCrit +
      weatherCrit +
      dailyCrit;
    const isCrit = forceCrit || Math.random() < Math.min(1, critChance);
    // Overflow Crit Rate (>100%) converts 1:0.6 into Bonus Crit Damage with balanced 5.5x hard cap!
    const overflowCritDmg = critChance > 1 ? (critChance - 1) * 0.6 : 0;
    const heroCritDmg = this.save.selectedHero === 'void' || this.save.selectedHero === 'change' ? 0.35 : 0;
    const petCoreCritDmg = this.hasActivePet() ? (this.save.petGear?.core || 0) * 0.03 : 0;
    const critMult = Math.min(
      5.5,
      1.65 +
        this.save.meta.crit * 0.06 +
        (this.save.gear?.helmet || 0) * 0.045 +
        heroCritDmg +
        petCoreCritDmg +
        overflowCritDmg +
        (this.hasRelic('frost_dragon_heart') ? 0.45 : 0)
    );
    const coreBossBonus = (this.save.gear?.core || 0) * 0.08 + this.getEnchantSum('execute') / 100;
    const bossMult =
      (z.isBoss ? 1 + this.getGemStatSum('bossDmg') / 100 + coreBossBonus : 1) *
      ((z.isBoss || z.isElite) && this.hasRelic('kingslayer_crown') ? 1.25 : 1);
    const shatterBonus = (this.save.talents?.t_shatter || 0) * 0.05;
    const freezeMult =
      z.freezeTimer > 0
        ? (this.hasRelic('permafrost_core') ? 1.25 : 1) + shatterBonus
        : 1;
    const masteryMap: [string, string][] = [
      ['温压', 'skill_thermobaric'],
      ['干冰', 'skill_cryo'],
      ['电磁', 'skill_lightning'],
      ['雷暴', 'skill_lightning'],
      ['装甲车', 'skill_truck'],
      ['爆破战车', 'skill_truck'],
      ['旋风', 'skill_tornado'],
      ['烈焰风暴', 'skill_tornado'],
      ['射线', 'skill_beam'],
      ['离子炮', 'skill_orbital'],
      ['地雷', 'skill_mines'],
      ['锯', 'skill_sawblade'],
      ['黑洞', 'skill_blackhole'],
      ['虚空雷暴', 'skill_blackhole'],
      ['陨石', 'skill_meteor'],
      ['陨星', 'skill_meteor'],
      ['光刃', 'skill_chainblade']
    ];
    let masteryMult = 1;
    if (this.save.skillMastery) {
      for (const [kw, sid] of masteryMap) {
        if (sourceLabel.includes(kw)) {
          masteryMult = 1 + (this.save.skillMastery[sid] || 0) * 0.1;
          break;
        }
      }
    }
    // 1) Evasion (Stalker / Assassin evade 25% of primary gun bullets; TrueSight gem counters evasion!)
    const trueSightPct = this.getGemStatSum('trueSight') / 100;
    const evadeChance = Math.max(0, 0.25 * (1 - Math.min(1, trueSightPct)));
    if (
      sourceLabel === '🔫 主枪射击' &&
      (z.kind === 'stalker' || z.kind === 'assassin') &&
      z.freezeTimer <= 0 &&
      Math.random() < evadeChance
    ) {
      this.spawnDamageText(z.x, z.y - z.size * 0.35, '💨 闪避', '#94a3b8', false);
      return;
    }

    // 2) Per-Enemy Elemental Resistance, Immunity, Armor Reduction & True Armor-Pierce!
    let bossTraitMult = 1;
    const armorBreakRatio = Math.min(1, this.getGemStatSum('armorBreak') / 100);
    const isMainGun = sourceLabel === '🔫 主枪射击';
    const wepId = this.save.equippedWeapon || 'rifle';
    const isFireSrc =
      sourceLabel.includes('温压') ||
      sourceLabel.includes('烈焰') ||
      sourceLabel.includes('陨石') ||
      sourceLabel.includes('陨星') ||
      sourceLabel.includes('灼烧');
    const isIceSrc = sourceLabel.includes('干冰') || sourceLabel.includes('极寒');
    const isArmored = z.kind === 'shieldbearer' || z.kind === 'bucket';
    if (isArmored && isMainGun) {
      const hasArmorPierce =
        wepId === 'sniper' ||
        (z.poisonTimer && z.poisonTimer > 0) ||
        armorBreakRatio >= 0.35;
      if (hasArmorPierce) {
        bossTraitMult = 1.12;
        if (Math.random() < 0.22) this.spawnDamageText(z.x, z.y - z.size * 0.42, '💥 破甲', '#facc15', false);
      } else {
        bossTraitMult = 0.55 + 0.45 * armorBreakRatio;
        if (Math.random() < 0.18) this.spawnDamageText(z.x, z.y - z.size * 0.42, '🛡️ 减伤', '#94a3b8', false);
      }
    }
    // 2b) Distinct Balanced Primary Weapon Signature Perks & Hit VFX!
    if (isMainGun) {
      if (wepId === 'rifle' && Math.random() < 0.28) {
        bossTraitMult *= 1.55;
        this.spawnRing(z.x, z.y, '#38bdf8', 32, 0.2);
        this.spawnSparks(z.x, z.y, '#7dd3fc', 4);
        if (Math.random() < 0.35) this.spawnDamageText(z.x, z.y - z.size * 0.48, '⚡ 脉冲连击', '#38bdf8', false);
      } else if (wepId === 'shotgun' && z.y > 460) {
        bossTraitMult *= 1.25;
        z.burnTimer = Math.max(z.burnTimer, 1.5);
        z.burnDps = Math.max(z.burnDps, 12 * this.getDamageMultiplier());
        if (Math.random() < 0.28) {
          this.spawnRing(z.x, z.y, '#fb923c', 36, 0.22);
          this.spawnSparks(z.x, z.y, '#fdba74', 4);
        }
      } else if (wepId === 'gatling') {
        if (!z.isBoss) {
          z.slowTimer = Math.max(z.slowTimer || 0, 0.45);
        }
        if (Math.random() < 0.22) {
          this.spawnSparks(z.x, z.y, '#22d3ee', 4);
        }
      } else if (wepId === 'sniper') {
        if (z.isBoss || z.isElite) {
          bossTraitMult *= 1.25;
          if (Math.random() < 0.35) this.spawnDamageText(z.x, z.y - z.size * 0.5, '🎯 轨道狙杀', '#e879f9', false);
        }
        this.spawnRing(z.x, z.y, '#c084fc', 38, 0.22);
        this.spawnSparks(z.x, z.y, '#fde047', 5);
      }
    }
    if (z.kind === 'frostling' && isFireSrc) {
      bossTraitMult = 1.35;
    } else if (z.kind === 'frostling' && isIceSrc) {
      bossTraitMult = 0.55 + 0.45 * armorBreakRatio;
      if (armorBreakRatio < 0.5 && Math.random() < 0.3) this.spawnDamageText(z.x, z.y - z.size * 0.42, '❄️ 冰抗', '#7dd3fc', false);
    } else if (z.kind === 'boomer' && isFireSrc) {
      bossTraitMult = 0.6 + 0.4 * armorBreakRatio;
      if (armorBreakRatio < 0.5 && Math.random() < 0.25) this.spawnDamageText(z.x, z.y - z.size * 0.42, '🛡️ 火抗', '#fb923c', false);
    }
    if (z.reflectTimer && z.reflectTimer > 0) {
      bossTraitMult *= 0.45;
    }
    if (heroId === 'pyro' && (isFireSrc || sourceLabel.includes('地雷') || sourceLabel.includes('爆破'))) {
      bossTraitMult *= 1.25;
    } else if (heroId === 'valkyrie' && (sourceLabel.includes('射线') || sourceLabel.includes('离子炮'))) {
      bossTraitMult *= 1.3;
    } else if (heroId === 'sakura' && sourceLabel.includes('光刃')) {
      bossTraitMult *= 1.3;
    } else if (heroId === 'stella' && sourceLabel !== '🔫 主枪射击') {
      bossTraitMult *= 1.16;
    } else if (heroId === 'swordlord' && sourceLabel.includes('光刃')) {
      bossTraitMult *= 1.35;
    } else if (heroId === 'feitian') {
      bossTraitMult *= 1.16;
      if (sourceLabel.includes('射线') || sourceLabel.includes('离子炮')) bossTraitMult *= 1.35;
    } else if (heroId === 'wukong' && isFireSrc) {
      bossTraitMult *= 1.35;
    } else if (heroId === 'change' && isIceSrc) {
      bossTraitMult *= 1.35;
    }
    if (heroId === 'alchemist' && !sourceLabel.includes('剧毒')) {
      z.poisonTimer = Math.max(z.poisonTimer || 0, 3.0);
      z.poisonDps = Math.max(z.poisonDps || 0, 14 * this.getDamageMultiplier());
    }
    if (z.poisonTimer && z.poisonTimer > 0) {
      bossTraitMult *= 1.18;
    }
    // 2c) Anti-Air Tactical Bonus (+25% dmg against ✈️ Flying enemies for Anti-Air skills/weapons/drones!)
    if (z.isFlying) {
      const isAntiAir =
        sourceLabel.includes('电磁') ||
        sourceLabel.includes('旋风') ||
        sourceLabel.includes('烈焰风暴') ||
        sourceLabel.includes('离子炮') ||
        sourceLabel.includes('无人机') ||
        sourceLabel.includes('雷暴') ||
        (isMainGun && (wepId === 'gatling' || wepId === 'sniper'));
      if (isAntiAir) {
        bossTraitMult *= 1.25;
        if (Math.random() < 0.14) this.spawnDamageText(z.x, z.y - z.size * 0.56, '✈️ 对空+25%', '#7dd3fc', false);
      }
    }
    if (z.isBoss && z.bossName) {
      const isFire = isFireSrc;
      const isIce = isIceSrc;
      const isElec = sourceLabel.includes('电磁') || sourceLabel.includes('射线') || sourceLabel.includes('离子') || sourceLabel.includes('电网');
      if (z.bossName.includes('火抗') && isFire) bossTraitMult *= 0.65 + 0.35 * armorBreakRatio;
      else if (z.bossName.includes('冰抗') && isIce) bossTraitMult *= 0.65 + 0.35 * armorBreakRatio;
      else if (z.bossName.includes('弱雷电') && isElec) bossTraitMult *= 1.25;
    }
    // 3) Elemental Anomaly Reactions (Melt: Fire on Frozen +28% | Toxic Conduction: Elec/Blade on Poisoned +25%)
    const isElecOrBlade =
      sourceLabel.includes('电磁') || sourceLabel.includes('雷') || sourceLabel.includes('光刃');
    let reactionMult = 1;
    if (isFireSrc && z.freezeTimer > 0) {
      reactionMult = 1.28;
      if (Math.random() < 0.25) {
        this.spawnRing(z.x, z.y, '#fb923c', 36, 0.22);
        this.spawnDamageText(z.x, z.y - z.size * 0.5, '🔥❄️ 融化', '#fde047', false);
      }
    } else if (isElecOrBlade && z.poisonTimer && z.poisonTimer > 0) {
      reactionMult = 1.25;
      if (Math.random() < 0.25) {
        this.spawnRing(z.x, z.y, '#4ade80', 36, 0.22);
        this.spawnDamageText(z.x, z.y - z.size * 0.5, '☣️⚡ 感电', '#a7f3d0', false);
      }
    }
    const pyroTalentMult =
      (sourceLabel.includes('温压') || sourceLabel.includes('烈焰') || sourceLabel.includes('地雷')) &&
      (this.save.talents?.t_pyro_lord || 0) > 0
        ? 1 + (this.save.talents.t_pyro_lord || 0) * 0.06
        : 1;
    // TrueSight Weakpoint Precision bonus (+0.3% final dmg per 1% trueSight, capped +30% at 100%)
    const trueSightWeakpoint = 1 + Math.min(0.3, this.getGemStatSum('trueSight') * 0.003);
    let finalDmg = Math.max(
      1,
      Math.round(
        rawDmg *
          bossMult *
          bossTraitMult *
          reactionMult *
          freezeMult *
          masteryMult *
          pyroTalentMult *
          trueSightWeakpoint *
          (isCrit ? critMult : 1)
      )
    );
    // Strict POST-MULTIPLIER Airstrike Anti-Oneshot Caps (Boss <= 8% MaxHP, Elite <= 28% MaxHP)!
    if (sourceLabel === '✈️ 战术轰炸' && this.save.selectedMode !== 'bossrush') {
      if (z.isBoss) {
        finalDmg = Math.min(finalDmg, Math.max(1, Math.round(z.maxHp * 0.08)));
      } else if (z.isElite) {
        finalDmg = Math.min(finalDmg, Math.max(1, Math.round(z.maxHp * 0.28)));
      }
    }

    this.damageLog[sourceLabel] = (this.damageLog[sourceLabel] || 0) + Math.min(z.hp + (z.shieldHp || 0), finalDmg);
    if (this.save.selectedMode === 'bossrush' && z.isBoss) {
      this.bossRushTotalDmg += finalDmg;
      this.score += Math.round(finalDmg * 0.5);
    }

    // Hero signature primary ammo effects (with Frostling/Frost-Boss Freeze Immunity)!
    if (sourceLabel === '🔫 主枪射击') {
      const heroId = this.save.selectedHero;
      if (heroId === 'frost') {
        const freezeImmune = z.kind === 'frostling' || (z.isBoss && !!z.bossName?.includes('霜'));
        if (freezeImmune) {
          if (Math.random() < 0.14) this.spawnDamageText(z.x, z.y - z.size * 0.4, '❄️ 免疫', '#bae6fd', false);
        } else {
          z.freezeTimer = Math.max(z.freezeTimer, z.isBoss ? 0.12 : 0.35);
        }
      } else if (heroId === 'pyro') {
        z.burnTimer = Math.max(z.burnTimer, 1.8);
        z.burnDps = Math.max(z.burnDps, 14 * this.getDamageMultiplier());
      }
    }

    // Energy Shield absorption (Lightning / Laser / Cryo deal 1.75x; Gatling electric rounds deal 1.35x!)
    if (z.shieldHp && z.shieldHp > 0) {
      const isBreaker =
        sourceLabel.includes('电磁') ||
        sourceLabel.includes('射线') ||
        sourceLabel.includes('干冰') ||
        sourceLabel.includes('离子');
      const isGatlingBreaker = isMainGun && wepId === 'gatling';
      const shieldMult = isBreaker ? 1.75 : isGatlingBreaker ? 1.35 : 1;
      const shieldDmg = Math.round(finalDmg * shieldMult);
      z.shieldHp -= shieldDmg;
      if (z.shieldHp <= 0) {
        z.shieldHp = 0;
        z.stunTimer = Math.max(z.stunTimer, z.isBoss ? 1.6 : 1.5);
        this.spawnRing(z.x, z.y, z.isBoss ? '#ffd43b' : '#38bdf8', z.isBoss ? 140 : 75, 0.42);
        this.spawnDamageText(z.x, z.y - z.size * 0.45, z.isBoss ? '💥 破盾击破！' : '💥 破盾!', z.isBoss ? '#ffd43b' : '#38bdf8', true);
        if (z.isBoss) {
          this.shake = Math.max(this.shake, 9);
          this.showBanner('💥 尸王护盾击破！眩晕 1.6 秒，全火力集火！', 1.8);
        }
        this.sound.playLightning();
      }
    } else {
      z.hp -= finalDmg;
    }

    // Talent: Lethal Execution on low-HP non-boss zombies (capped at 20% normal / 10% elite!)
    const execLv = this.save.talents?.t_execute || 0;
    const execRatio = Math.min(0.2, (4 + execLv * 0.65) / 100) * (z.isElite ? 0.5 : 1);
    if (!z.isBoss && execLv > 0 && z.hp > 0 && z.hp / z.maxHp <= execRatio) {
      z.hp = 0;
      this.spawnDamageText(z.x, z.y - z.size * 0.4, '💀 斩杀!', '#ff2e4c', true);
    }
    z.flashTimer = 0.08;
    this.sound.playHit(isCrit);

    // Crisp Anime Hit-Star + Sparks!
    this.particles.push({
      x: z.x + (Math.random() - 0.5) * 14,
      y: z.y + (Math.random() - 0.5) * 14,
      vx: 0,
      vy: 0,
      size: isCrit ? 34 : 22,
      color: isCrit ? '#ffd43b' : hitColor,
      alpha: 1,
      life: 0.14,
      maxLife: 0.14,
      additive: true,
      kind: 'star',
      rot: Math.random() * Math.PI
    });
    this.spawnSparks(z.x, z.y, isCrit ? '#ffd43b' : hitColor, isCrit ? 6 : 3);
    const isSuperCrit = isCrit && overflowCritDmg > 0.08;
    const dmgStr =
      finalDmg >= 1e9
        ? `${(finalDmg / 1e9).toFixed(2)}B`
        : finalDmg >= 1e6
          ? `${(finalDmg / 1e6).toFixed(2)}M`
          : finalDmg >= 1e4
            ? `${(finalDmg / 1e3).toFixed(1)}k`
            : String(finalDmg);
    this.spawnDamageText(
      z.x,
      z.y - z.size * 0.35,
      isSuperCrit ? `💥${dmgStr}!!` : isCrit ? `${dmgStr}!` : dmgStr,
      isSuperCrit ? '#ff4d6d' : isCrit ? '#ffd43b' : '#ffffff',
      isCrit
    );

    if (z.hp <= 0) this.killZombie(z, true);
  }

  private killZombie(z: Zombie, grantRewards: boolean): void {
    const idx = this.zombies.indexOf(z);
    if (idx !== -1) this.zombies.splice(idx, 1);

    if (z.isBoss) {
      this.spawnExplosionVfx(z.x, z.y, 150, '#ffd43b');
      platformVibrate('heavy');
      this.sound.playExplosion(true);
      this.sound.setIntensity(0);
      this.shake = 16;

      // Record unique Boss defeated in Codex for permanent collection stats!
      if (z.bossName) {
        const cleanBoss = z.bossName.replace(/^👑 关底·/, '').split(' · ')[0].trim();
        if (!this.save.defeatedBosses) this.save.defeatedBosses = [];
        if (cleanBoss && !this.save.defeatedBosses.includes(cleanBoss)) {
          this.save.defeatedBosses.push(cleanBoss);
        }
      }

      // Boss Kill awards scarce anti-farm capped Diamonds!
      this.addRunDiamonds(5);
      this.goldEarned += Math.round(280 * this.getCurrentStage().creditMult);

      // Campaign Mode Wave 20 Final Boss Defeated => VICTORY!
      if (this.save.selectedMode === 'campaign' && this.wave >= 20) {
        this.triggerCampaignVictory();
        return;
      }

      this.wallHp = Math.min(this.wallMaxHp, this.wallHp + Math.round(this.wallMaxHp * 0.2));
      this.showBanner('🏆 尸王已击杀！掉落技能宝箱 + 防线修复！', 2.6);
      this.crates.push({
        x: Math.max(ROAD_LEFT + 60, Math.min(ROAD_RIGHT - 60, z.x)),
        y: Math.max(140, Math.min(WALL_Y - 120, z.y)),
        targetY: Math.max(140, Math.min(WALL_Y - 120, z.y)),
        hp: Math.round(90 + this.wave * 45),
        life: 18,
        isSkillChest: true
      });
      this.waveTimer = 4;
    } else {
      if (z.isElite && this.crates.length === 0 && this.eliteChestsDropped < 2 && Math.random() < 0.06) {
        this.eliteChestsDropped++;
        this.crates.push({
          x: Math.max(ROAD_LEFT + 60, Math.min(ROAD_RIGHT - 60, z.x)),
          y: Math.max(140, Math.min(WALL_Y - 120, z.y)),
          targetY: Math.max(140, Math.min(WALL_Y - 120, z.y)),
          hp: Math.round(90 + this.wave * 40),
          life: 16,
          isSkillChest: true
        });
      }
      this.spawnSparks(z.x, z.y, '#84cc16', 10);
      this.sound.playExplosion(false);
      // Splitter splits into 2 fast mini-walkers on death!
      if (z.kind === 'splitter' && grantRewards && this.zombies.length < 58) {
        this.spawnRing(z.x, z.y, '#a3e635', 56, 0.35);
        for (const ox of [-22, 22]) {
          this.spawnZombie('runner');
          const mini = this.zombies[this.zombies.length - 1];
          mini.x = Math.max(ROAD_LEFT + 34, Math.min(ROAD_RIGHT - 34, z.x + ox));
          mini.y = Math.max(40, z.y);
          mini.hp = Math.max(20, Math.round(z.maxHp * 0.32));
          mini.maxHp = mini.hp;
          mini.size = 56;
          mini.radius = 17;
        }
      } else if (z.kind === 'acidbug' && grantRewards && this.enemyHazards.length < 8) {
        this.enemyHazards.push({
          x: z.x,
          y: z.y,
          radius: 52,
          dps: Math.max(8, Math.round(z.wallDamage * 0.25)),
          life: 3.5,
          maxLife: 3.5,
          tickTimer: 0.6,
          kind: 'acid'
        });
      }
    }

    if (grantRewards) {
      this.kills++;
      this.combo++;
      this.comboTimer = 3.0;
      const comboMult = 1 + Math.min(1.5, this.combo * 0.03);
      this.score += Math.round(z.scoreValue * comboMult);
      const dailyCred = this.save.selectedMode === 'daily' ? getTodayDailyModifier().creditMult : 1;
      const isEndlessMode = this.save.selectedMode === 'endless';
      const baseModeGoldMult = isEndlessMode
        ? 1.2 + Math.min(2.4, this.wave * 0.08)
        : Math.min(4.5, this.getCurrentStage().creditMult);
      const endlessDiminish = isEndlessMode && this.wave > 25 ? 0.45 : isEndlessMode && this.wave > 15 ? 0.68 : 1;
      const stageGoldMult = baseModeGoldMult * dailyCred * (this.weatherEvent === 'goldrush' ? 1.65 : 1) * endlessDiminish;
      const rawGold = z.creditValue * 1.45 * stageGoldMult * (1 + this.save.meta.greed * 0.08);
      this.goldEarned += Math.max(1, Math.round(rawGold));
      const rifleChargeMult = (this.save.equippedWeapon || 'rifle') === 'rifle' ? 1.2 : 1;
      // Kills caused directly by Airstrike do NOT self-recharge Airstrike (prevents infinite carpet-bombing loop!)
      if (!this.inAirstrikeBlast) {
        this.airstrikeCharge = Math.min(100, this.airstrikeCharge + (z.isBoss ? 50 : 3.2 * rifleChargeMult));
      }

      // Relic: Blood Emblem heals 3% wall HP every 25 combo!
      if (this.hasRelic('blood_emblem') && this.combo > 0 && this.combo % 25 === 0) {
        this.wallHp = Math.min(this.wallMaxHp, this.wallHp + Math.round(this.wallMaxHp * 0.03));
      }

      const killHeal = this.getGemStatSum('wallKillHeal') + this.getEnchantSum('vamp');
      if (killHeal > 0) this.wallHp = Math.min(this.wallMaxHp, this.wallHp + killHeal);

      if (this.combo > 0 && this.combo % 100 === 0) {
        this.frenzyTimer = Math.max(this.frenzyTimer, 6.0);
        if (this.comboGoldMilestones < 6) {
          this.comboGoldMilestones++;
          this.goldEarned += 45;
        }
        this.spawnRing(HERO_X, HERO_Y, '#ffd43b', 180, 0.5);
        this.showBanner(`🔥 ${this.combo} 连杀狂热超载！6秒射速飙升 + 暴击 +25%！`, 2.2);
        this.sound.playOverdrive();
      } else if (this.combo === 25 || this.combo === 50) {
        this.goldEarned += this.combo === 25 ? 30 : 50;
        this.showBanner(`🔥 ${this.combo} 连杀暴走！额外奖励 +${this.combo === 25 ? 30 : 50} 💰`, 1.8);
        this.sound.playLevelUp();
      }

      const waveXpDamp = this.wave > 10 ? Math.max(0.55, 1 - (this.wave - 10) * 0.035) : 1;
      this.xp += z.xpValue * waveXpDamp;
      if (this.xp >= this.xpToNext) {
        this.xp -= this.xpToNext;
        this.level++;
        this.xpToNext = Math.round(115 + this.level * 95 + Math.pow(this.level, 1.75) * 14);
        this.triggerLevelUp();
      }
    }
  }

  private triggerLevelUp(isReroll = false): void {
    const slotInfo = this.getActiveSkillSlotInfo();
    const skillSlotsFull = slotInfo.cur >= slotInfo.max;
    const avail = UPGRADE_POOL.filter((u) => {
      const lv = this.upgrades[u.id] || 0;
      if (lv >= u.maxLevel) return false;
      if (skillSlotsFull && u.category === 'skill' && lv === 0) return false;
      return true;
    });
    if (avail.length === 0) {
      this.endlessBonusMult += 0.08;
      this.wallHp = Math.min(this.wallMaxHp, this.wallHp + 180);
      this.goldEarned += 180;
      this.showBanner(`🔥 满级狂暴！全伤 +8% · 防线 +180 · 💰 +180`, 1.8);
      this.sound.playLevelUp();
      return;
    }
    const freshAvail = isReroll
      ? avail.filter((u) => !this.lastOfferedIds.includes(u.id))
      : avail;
    const pool = [...(freshAvail.length >= 3 ? freshAvail : avail)];
    const choices: UpgradeDef[] = [];
    for (let i = 0; i < 3 && pool.length > 0; i++) {
      choices.push(pool.splice(Math.floor(Math.random() * pool.length), 1)[0]);
    }
    this.lastOfferedIds = choices.map((c) => c.id);

    // Smart AI Auto-Skill Pick (prioritizes emergency heal, Lv.6 awakening, Lv.3 evolution & active builds!)
    if (!isReroll && this.save.settings.autoPick && choices.length > 0) {
      const rank: Record<string, number> = { mythic: 5, legendary: 4, epic: 3, rare: 2, common: 1 };
      const scoreCard = (u: UpgradeDef): number => {
        const curLv = this.upgrades[u.id] || 0;
        const nextLv = curLv + 1;
        let s = (rank[u.rarity] || 1) * 4;
        if (u.id === 'wall_repair' && this.wallHp < this.wallMaxHp * 0.45) s += 100;
        if (u.category === 'skill' && nextLv === 6) s += 48; // Super Awakening!
        else if (u.category === 'skill' && nextLv === 3) s += 32; // Mid-Tier Evolution!
        else if (curLv > 0) s += 16; // Focus upgrading existing build
        if (u.id === 'gun_volley' || u.id === 'gun_pierce') s += 12;
        return s;
      };
      const best = [...choices].sort((a, b) => scoreCard(b) - scoreCard(a))[0];
      const nextLv = (this.upgrades[best.id] || 0) + 1;
      this.upgrades[best.id] = nextLv;
      if (best.id === 'wall_repair') {
        this.wallMaxHp += 150;
        this.wallHp = Math.min(this.wallMaxHp, this.wallHp + Math.round(this.wallMaxHp * 0.35));
      }
      this.showBanner(`🤖 自动强化：${best.icon} ${best.name} Lv.${nextLv}`, 1.5);
      this.sound.playPickup(1.3);
      this.emitHud();
      return;
    }

    this.sound.playLevelUp();
    this.state = 'levelup';
    this.emitHud();
    this.callbacks.onLevelUpChoices(choices);
  }

  private triggerCampaignVictory(): void {
    if (this.state === 'gameover') return;
    this.state = 'gameover';
    this.sound.playOverdrive();
    const hpRatio = this.wallHp / this.wallMaxHp;
    const stars = hpRatio >= 0.95 ? 3 : hpRatio >= 0.55 ? 2 : 1;
    const stage = this.getCurrentStage();
    const clearKey = getStageClearKey(stage.id, this.save.selectedDifficulty);
    const isFirstClear = !this.save.clearedStages[clearKey];
    const diffReward = DIFFICULTIES[this.save.selectedDifficulty].rewardMult;
    const firstClearBonus = isFirstClear ? Math.round(stage.firstClearReward * diffReward) : 0;
    this.addRunDiamonds(5);
    const totalCredits = this.creditsEarned + firstClearBonus;
    const isNewBest = this.score > this.save.bestScore;

    const baseGold = this.goldEarned + Math.round(350 * stage.creditMult * diffReward);
    const flawlessMult = hpRatio >= 0.999 ? 1.25 : 1;
    this.emitHud();
    this.callbacks.onGameOver({
      score: this.score + (hpRatio >= 0.999 ? 5000 : 0),
      wave: this.wave,
      kills: this.kills,
      level: this.level,
      goldEarned: Math.round(baseGold * flawlessMult),
      creditsEarned: totalCredits,
      isNewBest,
      victory: true,
      stars,
      firstClearBonus
    });
  }

  private damageWall(raw: number): void {
    if (this.state !== 'playing') return;
    if (this.wallInvulnTimer > 0) {
      this.spawnDamageText(HERO_X, WALL_Y - 12, '🛡️ 免疫!', '#38bdf8', false);
      return;
    }
    const totalWallArmor = this.save.meta.wallArmor * 0.02 + this.getGemStatSum('wallArmor') / 100;
    // Hyperbolic Armor formula: prevents late-game WallArmor gems from wasting over flat cap while keeping >=0.25 floor!
    const mult = Math.max(0.25, 1 / (1 + totalWallArmor * 1.55));
    const dmg = Math.max(1, Math.round(raw * mult));
    this.wallHp = Math.max(0, this.wallHp - dmg);
    this.wallHitFlash = 1;
    platformVibrate('light');
    this.sound.playPlayerHurt();
    this.shake = Math.max(this.shake, 7);
    this.spawnDamageText(HERO_X + (Math.random() - 0.5) * 140, WALL_Y - 12, `-${dmg}`, '#ff3b5c', true);

    // Relic: Absolute Barrier triggers 4s invulnerability + global knockback first time wall < 30%!
    if (!this.aegisTriggered && this.wallHp > 0 && this.wallHp < this.wallMaxHp * 0.3 && this.hasRelic('aegis_protocol')) {
      this.aegisTriggered = true;
      this.wallInvulnTimer = 4.0;
      this.spawnRing(HERO_X, WALL_Y, '#38bdf8', 360, 0.55);
      for (const z of this.zombies) {
        z.y = Math.max(80, z.y - (z.isBoss ? 60 : 180));
        z.stunTimer = Math.max(z.stunTimer, 1.8);
      }
      this.showBanner('🛡️ 绝对壁垒触发！4秒无敌并震退全场！', 2.4);
      this.sound.playOverdrive();
    }

    if (this.wallHp <= 0) {
      if (!this.reviveUsed && this.save.selectedMode !== 'bossrush' && this.callbacks.onReviveOffer) {
        this.reviveUsed = true;
        this.state = 'paused';
        this.sound.playBossWarning();
        this.emitHud();
        this.callbacks.onReviveOffer();
        return;
      }
      this.triggerDefeatGameOver();
      return;
    }
    this.emitHud();
  }

  public acceptRevive(): void {
    if (this.state !== 'paused') return;
    this.wallHp = Math.round(this.wallMaxHp * 0.6);
    this.wallInvulnTimer = 4.0;
    this.shake = 14;
    this.screenFlash = 0.5;
    this.sound.playOverdrive();
    this.spawnRing(HERO_X, WALL_Y, '#4ade80', 380, 0.55);
    for (let i = this.bullets.length - 1; i >= 0; i--) {
      if (this.bullets[i].kind === 'acid') this.bullets.splice(i, 1);
    }
    for (const z of this.zombies) {
      z.y = Math.max(70, z.y - (z.isBoss ? 70 : 210));
      z.stunTimer = Math.max(z.stunTimer, 2.0);
    }
    this.state = 'playing';
    this.lastTime = typeof performance !== 'undefined' ? performance.now() : Date.now();
    this.showBanner('⚡ 紧急复活成功！防线恢复 60% + 4 秒无敌！', 2.4);
    this.emitHud();
  }

  public declineRevive(): void {
    if (this.state !== 'paused') return;
    this.triggerDefeatGameOver();
  }

  private triggerDefeatGameOver(): void {
    if (this.state === 'gameover') return;
    this.state = 'gameover';
    this.sound.setIntensity(0);
    this.sound.playExplosion(true);
    const isNewBest = this.score > this.save.bestScore;
    this.emitHud();
    this.callbacks.onGameOver({
      score: this.score,
      wave: this.wave,
      kills: this.kills,
      level: this.level,
      goldEarned: this.goldEarned,
      creditsEarned: this.creditsEarned,
      isNewBest,
      victory: false,
      stars: 0,
      firstClearBonus: 0
    });
  }

  // VFX helpers (capped for rock-solid 60fps even at Wave 50 + 10x speed!)
  private spawnSparks(x: number, y: number, color: string, count: number): void {
    if (this.particles.length > 180) return;
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = 70 + Math.random() * 190;
      this.particles.push({
        x,
        y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp,
        size: 3 + Math.random() * 4.5,
        color,
        alpha: 1,
        life: 0.25 + Math.random() * 0.22,
        maxLife: 0.47,
        additive: true,
        kind: 'spark'
      });
    }
  }

  private spawnRing(x: number, y: number, color: string, endRadius: number, dur: number): void {
    this.particles.push({
      x,
      y,
      vx: endRadius,
      vy: 0,
      size: 14,
      color,
      alpha: 0.95,
      life: dur,
      maxLife: dur,
      additive: true,
      kind: 'ring'
    });
  }

  private spawnExplosionVfx(x: number, y: number, radius: number, color: string): void {
    this.spawnRing(x, y, color, radius, 0.38);
    this.spawnRing(x, y, '#fef08a', radius * 0.65, 0.26);
    this.spawnSparks(x, y, color, 20);
    this.spawnSparks(x, y, '#fef08a', 10);
  }

  private spawnFrostBurst(x: number, y: number, radius: number): void {
    this.spawnRing(x, y, '#7dd3fc', radius, 0.35);
    this.petBeams.push({
      kind: 'frost_star',
      x1: x,
      y1: y,
      x2: x,
      y2: y,
      radius: Math.max(48, radius * 1.05),
      life: 0.38,
      maxLife: 0.38,
      color: '#38bdf8',
      accent: '#e0f2fe'
    });
    if (this.particles.length > 220) return;
    for (let i = 0; i < 10; i++) {
      const a = (i * Math.PI * 2) / 10;
      this.particles.push({
        x,
        y,
        vx: Math.cos(a) * 110,
        vy: Math.sin(a) * 110,
        size: 7,
        color: '#e0f2fe',
        alpha: 1,
        life: 0.32,
        maxLife: 0.32,
        additive: true,
        kind: 'frost'
      });
    }
  }

  private spawnLightningBolt(x1: number, y1: number, x2: number, y2: number, color: string): void {
    const segs: { x1: number; y1: number; x2: number; y2: number }[] = [];
    const steps = 8;
    let px = x1;
    let py = y1;
    for (let i = 1; i <= steps; i++) {
      const t = i / steps;
      const nx = x1 + (x2 - x1) * t + (i < steps ? (Math.random() - 0.5) * 38 : 0);
      const ny = y1 + (y2 - y1) * t;
      segs.push({ x1: px, y1: py, x2: nx, y2: ny });
      px = nx;
      py = ny;
    }
    this.lightnings.push({ segments: segs, life: 0.24, maxLife: 0.24, color });
  }

  private spawnDamageText(x: number, y: number, text: string, color: string, crit: boolean): void {
    this.damageTexts.push({
      x: x + (Math.random() - 0.5) * 18,
      y,
      vy: crit ? -72 : -52,
      text,
      color,
      crit,
      life: 0.62,
      maxLife: 0.62
    });
    if (this.damageTexts.length > 32) this.damageTexts.shift();
  }

  private updateVfx(dt: number): void {
    if (this.particles.length > 260) {
      this.particles.splice(0, this.particles.length - 260);
    }
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.particles.splice(i, 1);
        continue;
      }
      if (p.kind === 'ring') {
        const t = 1 - p.life / p.maxLife;
        p.size = 14 + (p.vx - 14) * (1 - Math.pow(1 - t, 2.2));
      } else if (p.kind === 'shell') {
        p.vy += 420 * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.rot = (p.rot || 0) + (p.vrot || 10) * dt;
      } else {
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vx *= 0.94;
        p.vy *= 0.94;
      }
    }

    for (let i = this.lightnings.length - 1; i >= 0; i--) {
      this.lightnings[i].life -= dt;
      if (this.lightnings[i].life <= 0) this.lightnings.splice(i, 1);
    }

    for (let i = this.lasers.length - 1; i >= 0; i--) {
      this.lasers[i].life -= dt;
      if (this.lasers[i].life <= 0) this.lasers.splice(i, 1);
    }

    for (let i = this.orbitalPillars.length - 1; i >= 0; i--) {
      this.orbitalPillars[i].life -= dt;
      if (this.orbitalPillars[i].life <= 0) this.orbitalPillars.splice(i, 1);
    }

    for (let i = this.damageTexts.length - 1; i >= 0; i--) {
      const d = this.damageTexts[i];
      d.life -= dt;
      d.y += d.vy * dt;
      d.vy *= 0.94;
      if (d.life <= 0) this.damageTexts.splice(i, 1);
    }
  }

  private clearEntities(): void {
    this.zombies = [];
    this.bullets = [];
    this.particles = [];
    this.fireZones = [];
    this.enemyHazards = [];
    this.lightnings = [];
    this.lasers = [];
    this.orbitalPillars = [];
    this.mines = [];
    this.sawblades = [];
    this.blackholes = [];
    this.trucks = [];
    this.tornados = [];
    this.fallingMeteors = [];
    this.bladeSlashes = [];
    this.airstrikeJets = [];
    this.petProjectiles = [];
    this.petBeams = [];
    this.petCastTimer = 0;
    this.crates = [];
    this.damageTexts = [];
  }

  // =========================================================================
  // COMMERCIAL-GRADE 2.5D RENDERER (100% Cohesive Hand-Painted Studio Art + Additive VFX)
  // =========================================================================
  private render(): void {
    const ctx = this.ctx;
    if (this.useCustomViewport) {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.fillStyle = '#070b16';
      ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
      ctx.setTransform(this.vpScale, 0, 0, this.vpScale, this.vpOffsetX, this.vpOffsetY);
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, STAGE_W, STAGE_H);
      ctx.clip();
    } else {
      ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
      ctx.save();
    }

    if (this.shake > 0.3) {
      ctx.translate((Math.random() - 0.5) * this.shake, (Math.random() - 0.5) * this.shake);
    }

    // 1. Hand-Painted Stage-Themed Highway Background (Chapter 1 showcases all 6 distinct themes + 8 Chapters = 8 Unique Maps!)
    const curSt = this.getCurrentStage();
    const bgKey: AssetKey =
      curSt.id === 'frostland' || (curSt.index >= 9 && curSt.index <= 16)
        ? 'bg_frost'
        : curSt.id === 'toxic' || (curSt.index >= 17 && curSt.index <= 24)
          ? 'bg_toxic'
          : curSt.id === 'voidrift' || (curSt.index >= 25 && curSt.index <= 32)
            ? 'bg_void'
            : curSt.id === 'apocalypse' || (curSt.index >= 33 && curSt.index <= 40)
              ? 'bg_lava'
              : curSt.id === 'cybercity' || (curSt.index >= 41 && curSt.index <= 48)
                ? 'bg_cyber'
                : curSt.id === 'sunset' || (curSt.index >= 49 && curSt.index <= 56)
                  ? 'bg_desert'
                  : curSt.index >= 57
                    ? 'bg_cosmos'
                    : 'highway';
    const bg = this.images[bgKey] || this.images.highway;
    if (bg && bg.complete && bg.naturalWidth > 0) {
      ctx.drawImage(bg, 0, 0, STAGE_W, STAGE_H);
    } else {
      ctx.fillStyle = '#334155';
      ctx.fillRect(0, 0, STAGE_W, STAGE_H);
    }

    // Stage atmosphere color grading overlay (Sunset warm glow / Blood Moon atmospheric night)
    const stage = this.getCurrentStage();
    if (stage.id === 'sunset') {
      const g = ctx.createLinearGradient(0, 0, 0, STAGE_H);
      g.addColorStop(0, 'rgba(255, 110, 40, 0.34)');
      g.addColorStop(0.6, 'rgba(245, 158, 11, 0.16)');
      g.addColorStop(1, 'rgba(80, 20, 10, 0.28)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, STAGE_W, STAGE_H);
    } else if (stage.id === 'bloodmoon') {
      const g = ctx.createLinearGradient(0, 0, 0, STAGE_H);
      g.addColorStop(0, 'rgba(120, 15, 65, 0.45)');
      g.addColorStop(0.5, 'rgba(30, 15, 60, 0.38)');
      g.addColorStop(1, 'rgba(15, 8, 30, 0.48)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, STAGE_W, STAGE_H);
    } else if (stage.id === 'toxic') {
      const g = ctx.createLinearGradient(0, 0, 0, STAGE_H);
      g.addColorStop(0, 'rgba(20, 95, 45, 0.45)');
      g.addColorStop(0.5, 'rgba(40, 110, 35, 0.28)');
      g.addColorStop(1, 'rgba(10, 35, 20, 0.45)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, STAGE_W, STAGE_H);
    } else if (stage.id === 'apocalypse') {
      const g = ctx.createLinearGradient(0, 0, 0, STAGE_H);
      g.addColorStop(0, 'rgba(165, 18, 28, 0.5)');
      g.addColorStop(0.5, 'rgba(65, 12, 22, 0.38)');
      g.addColorStop(1, 'rgba(22, 6, 12, 0.52)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, STAGE_W, STAGE_H);
    } else if (stage.id === 'frostland') {
      const g = ctx.createLinearGradient(0, 0, 0, STAGE_H);
      g.addColorStop(0, 'rgba(14, 116, 185, 0.4)');
      g.addColorStop(0.5, 'rgba(125, 211, 252, 0.18)');
      g.addColorStop(1, 'rgba(12, 42, 74, 0.42)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, STAGE_W, STAGE_H);
    } else if (stage.id === 'cybercity') {
      const g = ctx.createLinearGradient(0, 0, 0, STAGE_H);
      g.addColorStop(0, 'rgba(139, 92, 246, 0.42)');
      g.addColorStop(0.5, 'rgba(236, 72, 153, 0.22)');
      g.addColorStop(1, 'rgba(15, 10, 42, 0.5)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, STAGE_W, STAGE_H);
    } else if (stage.id === 'voidrift') {
      const g = ctx.createLinearGradient(0, 0, 0, STAGE_H);
      g.addColorStop(0, 'rgba(46, 16, 101, 0.58)');
      g.addColorStop(0.5, 'rgba(88, 28, 135, 0.36)');
      g.addColorStop(1, 'rgba(9, 5, 22, 0.62)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, STAGE_W, STAGE_H);
    }

    // Procedural Stage-Specific Ambient Atmosphere Motes (Zero-GC deterministic particles)
    if (stage.id !== 'highway') {
      ctx.save();
      const moteColor =
        stage.id === 'sunset'
          ? 'rgba(255, 190, 92, 0.55)'
          : stage.id === 'bloodmoon'
            ? 'rgba(244, 63, 94, 0.45)'
            : stage.id === 'toxic'
              ? 'rgba(132, 204, 22, 0.5)'
              : 'rgba(251, 146, 60, 0.58)';
      ctx.fillStyle = moteColor;
      for (let m = 0; m < 16; m++) {
        const seed = m * 97.3;
        const speedY = stage.id === 'toxic' ? -24 - (m % 4) * 9 : 26 + (m % 5) * 11;
        const mx = ((seed * 13.7 + Math.sin(this.elapsed * 0.9 + seed) * 28) % STAGE_W + STAGE_W) % STAGE_W;
        const my = ((seed * 29.1 + this.elapsed * speedY) % WALL_Y + WALL_Y) % WALL_Y;
        const r = 1.6 + (m % 3) * 0.9;
        ctx.beginPath();
        ctx.arc(mx, my, r, 0, Math.PI * 2);
        ctx.fill();
      }
      // Stage-specific Battlefield Landmarks!
      if (stage.id === 'bloodmoon') {
        const mg = ctx.createRadialGradient(STAGE_W * 0.78, 120, 8, STAGE_W * 0.78, 120, 68);
        mg.addColorStop(0, 'rgba(255, 70, 95, 0.55)');
        mg.addColorStop(0.5, 'rgba(190, 18, 60, 0.25)');
        mg.addColorStop(1, 'rgba(190, 18, 60, 0)');
        ctx.fillStyle = mg;
        ctx.beginPath();
        ctx.arc(STAGE_W * 0.78, 120, 68, 0, Math.PI * 2);
        ctx.fill();
      } else if (stage.id === 'toxic') {
        ctx.fillStyle = 'rgba(132, 204, 22, 0.22)';
        for (const [px, py, rx] of [[42, 280, 26], [STAGE_W - 40, 480, 30], [45, 630, 22]]) {
          ctx.beginPath();
          ctx.ellipse(px, py, rx, rx * 0.45, 0, 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (stage.id === 'apocalypse') {
        const glow = 0.22 + 0.14 * Math.sin(this.elapsed * 3.5);
        ctx.strokeStyle = `rgba(255, 90, 20, ${glow})`;
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(90, 240);
        ctx.lineTo(175, 295);
        ctx.lineTo(150, 370);
        ctx.moveTo(430, 420);
        ctx.lineTo(355, 485);
        ctx.lineTo(395, 560);
        ctx.stroke();
      }
      ctx.restore();
    }

    // 1c. Ultra-Clean Subtle Tactical Range Line strictly inset inside the asphalt lane (zero guardrail overlap, zero text clutter!)
    if (this.state === 'playing') {
      const wep = this.getCurrentWeapon();
      if (wep.id !== 'sniper') {
        const rangeY = wep.id === 'shotgun' ? 340 : wep.id === 'gatling' ? 245 : 175;
        const anyInRange = this.zombies.some((z) => z.hp > 0 && z.y >= rangeY);
        const laneL = 148;
        const laneR = STAGE_W - 148;
        ctx.save();
        ctx.strokeStyle = wep.color || '#38bdf8';
        ctx.globalAlpha = anyInRange ? 0.36 : 0.16;
        ctx.lineWidth = 1.5;
        ctx.setLineDash([7, 7]);
        ctx.beginPath();
        ctx.moveTo(laneL, rangeY);
        ctx.lineTo(laneR, rangeY);
        ctx.stroke();
        ctx.setLineDash([]);
        // Minimal tactical end-ticks inside asphalt lane
        ctx.globalAlpha = anyInRange ? 0.55 : 0.25;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(laneL, rangeY - 4);
        ctx.lineTo(laneL, rangeY + 4);
        ctx.moveTo(laneR, rangeY - 4);
        ctx.lineTo(laneR, rangeY + 4);
        ctx.stroke();
        ctx.restore();
      }
    }

    // 2. Burning Fire Seas (Additive Layered Flames on Road!)
    for (const hz of this.enemyHazards) {
      const fade = Math.min(1, hz.life / 1.0);
      ctx.save();
      const grad = ctx.createRadialGradient(hz.x, hz.y, hz.radius * 0.1, hz.x, hz.y, hz.radius);
      if (hz.kind === 'frost') {
        grad.addColorStop(0, `rgba(125, 211, 252, ${0.42 * fade})`);
        grad.addColorStop(0.7, `rgba(56, 189, 248, ${0.24 * fade})`);
        grad.addColorStop(1, 'rgba(14, 165, 233, 0)');
      } else {
        grad.addColorStop(0, `rgba(163, 230, 53, ${0.48 * fade})`);
        grad.addColorStop(0.7, `rgba(74, 222, 128, ${0.25 * fade})`);
        grad.addColorStop(1, 'rgba(34, 197, 94, 0)');
      }
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.ellipse(hz.x, hz.y, hz.radius, hz.radius * 0.52, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = hz.kind === 'frost' ? `rgba(186, 230, 253, ${0.7 * fade})` : `rgba(190, 242, 100, ${0.7 * fade})`;
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.restore();
    }
    const craterImg = this.images.vfx_fire_crater;
    for (const fz of this.fireZones) {
      const fade = Math.min(1, fz.life / 1.2);
      const pulse = 0.94 + Math.sin(this.elapsed * 10 + fz.x) * 0.06;
      const rad = fz.radius * pulse;
      ctx.save();
      ctx.translate(fz.x, fz.y);
      ctx.globalAlpha = fade * 0.84;
      if (craterImg && craterImg.complete && craterImg.naturalWidth > 0) {
        if (fz.craterColor === '#a855f7') ctx.filter = 'hue-rotate(245deg) saturate(1.4)';
        const w = rad * 2.3;
        const h = rad * 1.55;
        ctx.drawImage(craterImg, -w / 2, -h / 2, w, h);
        ctx.filter = 'none';
      } else {
        ctx.globalCompositeOperation = 'lighter';
        const grad = ctx.createRadialGradient(0, 0, rad * 0.1, 0, 0, rad);
        grad.addColorStop(0, `rgba(255, 250, 170, ${0.85 * fade})`);
        grad.addColorStop(0.5, `rgba(255, 120, 15, ${0.65 * fade})`);
        grad.addColorStop(1, 'rgba(220, 30, 15, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(0, 0, rad, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // 2b. Proximity Land Mines on Road
    const mineImg = this.images.mine;
    for (const m of this.mines) {
      ctx.save();
      ctx.translate(m.x, m.y);
      const blink = Math.sin(this.elapsed * 10 + m.x) > 0;
      if (mineImg && mineImg.complete && mineImg.naturalWidth > 0) {
        const ms = blink ? 36 : 33;
        ctx.drawImage(mineImg, -ms / 2, -ms / 2, ms, ms);
      } else {
        ctx.fillStyle = '#334155';
        ctx.strokeStyle = '#141824';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(0, 0, 12, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = blink ? '#ff2e4c' : '#991b1b';
        ctx.beginPath();
        ctx.arc(0, 0, 5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // 3. Supply Crates & Purple Elite Skill Chests
    const crateImg = this.images.crate;
    for (const c of this.crates) {
      ctx.save();
      ctx.translate(c.x, c.y);
      const pulse = 1 + Math.sin(this.elapsed * 8) * 0.08;
      ctx.strokeStyle = c.isSkillChest ? 'rgba(232, 121, 249, 0.92)' : 'rgba(255, 212, 59, 0.85)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 4, 28 * pulse, 0, Math.PI * 2);
      ctx.stroke();

      if (crateImg && crateImg.complete && crateImg.naturalWidth > 0) {
        if (c.isSkillChest) ctx.filter = 'hue-rotate(225deg) saturate(1.6) brightness(1.1)';
        ctx.drawImage(crateImg, -26, -26, 52, 52);
      } else {
        ctx.fillStyle = c.isSkillChest ? '#9333ea' : '#f59e0b';
        ctx.strokeStyle = '#141824';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.roundRect(-18, -18, 36, 36, 7);
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();
    }

    // 3b. Ground-Layer Black Holes (Drawn UNDERNEATH zombies & Boss so enemies sucked in stay 100% clearly visible!)
    const bhImg = this.images.vfx_blackhole;
    for (const bh of this.blackholes) {
      const fade = Math.min(1, bh.life / 0.6);
      const pulse = 1 + Math.sin(this.elapsed * 8 + bh.x) * 0.05;
      const sz = bh.radius * 2.25 * pulse;
      ctx.save();
      ctx.translate(bh.x, bh.y);
      ctx.globalAlpha = fade * 0.78;
      if (bhImg && bhImg.complete && bhImg.naturalWidth > 0) {
        ctx.rotate(this.elapsed * 2.4);
        ctx.drawImage(bhImg, -sz / 2, -sz / 2, sz, sz);
      } else {
        const grad = ctx.createRadialGradient(0, 0, 8, 0, 0, bh.radius);
        grad.addColorStop(0, 'rgba(10, 4, 24, 0.85)');
        grad.addColorStop(0.45, 'rgba(126, 34, 206, 0.52)');
        grad.addColorStop(1, 'rgba(168, 85, 247, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(0, 0, bh.radius, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // 3c. Ground-Layer Cyclone Suction Vortex (Drawn UNDERNEATH zombies so enemies inside stay 100% visible!)
    const fireTornadoOn = (this.upgrades.skill_thermobaric || 0) > 0;
    for (const tor of this.tornados) {
      const fade = Math.min(1, tor.life / 0.5);
      const rx = tor.radius * 1.08;
      const ry = tor.radius * 0.58;
      ctx.save();
      ctx.translate(tor.x, tor.y + 4);
      const mist = ctx.createRadialGradient(0, 0, rx * 0.08, 0, 0, rx);
      if (fireTornadoOn) {
        mist.addColorStop(0, `rgba(255, 190, 80, ${0.32 * fade})`);
        mist.addColorStop(0.55, `rgba(234, 88, 12, ${0.2 * fade})`);
        mist.addColorStop(1, 'rgba(234, 88, 12, 0)');
      } else {
        mist.addColorStop(0, `rgba(186, 230, 253, ${0.3 * fade})`);
        mist.addColorStop(0.55, `rgba(14, 165, 233, ${0.18 * fade})`);
        mist.addColorStop(1, 'rgba(14, 165, 233, 0)');
      }
      ctx.fillStyle = mist;
      ctx.beginPath();
      ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();

      // 3 fast-spinning ground suction wind arcs
      ctx.globalCompositeOperation = 'lighter';
      ctx.lineCap = 'round';
      for (let g = 0; g < 3; g++) {
        const gFrac = 0.42 + g * 0.28;
        const rot = this.elapsed * (9.5 - g * 1.8) + g * 2.1 + tor.x * 0.05;
        ctx.strokeStyle = fireTornadoOn
          ? `rgba(251, 146, 60, ${(0.45 - g * 0.08) * fade})`
          : `rgba(125, 211, 252, ${(0.45 - g * 0.08) * fade})`;
        ctx.lineWidth = 3 - g * 0.5;
        ctx.beginPath();
        ctx.ellipse(0, 0, rx * gFrac, ry * gFrac, 0, rot, rot + Math.PI * 1.15);
        ctx.stroke();
      }
      ctx.restore();
    }

    // 3d. Xuanwu Ground Bagua Seal UNDERNEATH zombies (vivid gold-jade Taiji seal without ever covering enemies!)
    const baguaGroundImg = this.images.vfx_xuanwu_bagua;
    if (baguaGroundImg && baguaGroundImg.complete && baguaGroundImg.naturalWidth > 0) {
      for (const b of this.petBeams) {
        if (b.kind !== 'xuanwu_bagua') continue;
        const a = Math.max(0, b.life / b.maxLife);
        const expand = 0.56 + (1 - a) * 0.56;
        const rad = b.radius * expand;
        ctx.save();
        ctx.translate(b.x2, b.y2);
        ctx.scale(1, 0.72);
        ctx.rotate((1 - a) * 1.15);
        ctx.globalAlpha = Math.min(0.92, a * 1.15);
        ctx.drawImage(baguaGroundImg, -rad, -rad, rad * 2, rad * 2);
        ctx.restore();
      }
    }

    // 4. Zombies (Y-sorted so closer zombies overlap farther zombies cleanly!)
    const sortedZombies = [...this.zombies].sort((a, b) => a.y - b.y);
    for (const z of sortedZombies) {
      this.drawZombie(ctx, z);
    }

    // 5. Armored SWAT Trucks (HD painted truck.png + headlights!)
    for (const t of this.trucks) {
      ctx.save();
      ctx.translate(t.x, t.y);
      // Headlight cones
      ctx.globalCompositeOperation = 'lighter';
      const hl = ctx.createLinearGradient(0, -40, 0, -170);
      hl.addColorStop(0, 'rgba(254, 240, 138, 0.45)');
      hl.addColorStop(1, 'rgba(254, 240, 138, 0)');
      ctx.fillStyle = hl;
      ctx.beginPath();
      ctx.moveTo(-26, -40);
      ctx.lineTo(-56, -170);
      ctx.lineTo(56, -170);
      ctx.lineTo(26, -40);
      ctx.closePath();
      ctx.fill();
      ctx.globalCompositeOperation = 'source-over';

      const img = this.images.truck;
      const jolt = t.jolt || 0;
      if (img && img.complete && img.naturalWidth > 0) {
        if (jolt > 0) {
          ctx.scale(1 + jolt * 0.08, 1 - jolt * 0.07);
        }
        ctx.drawImage(img, -62, -68, 124, 136);
      }
      // Crisp glowing front-bumper ramming arc on collision!
      if (jolt > 0.05) {
        ctx.globalCompositeOperation = 'lighter';
        ctx.strokeStyle = `rgba(254, 240, 138, ${(jolt * 0.92).toFixed(2)})`;
        ctx.lineWidth = 5 * jolt + 2;
        ctx.beginPath();
        ctx.arc(0, -34, 46 + (1 - jolt) * 18, Math.PI * 1.15, Math.PI * 1.85);
        ctx.stroke();
      }
      ctx.restore();
    }

    // 6. Over-Enemy Translucent Black Hole Gravity Shimmer (Subtle additive rim only — never hides zombies!)
    for (const bh of this.blackholes) {
      const fade = Math.min(1, bh.life / 0.6);
      const pulse = 1 + Math.sin(this.elapsed * 8 + bh.x) * 0.05;
      const innerSz = bh.radius * 1.65 * pulse;
      if (bhImg && bhImg.complete && bhImg.naturalWidth > 0) {
        ctx.save();
        ctx.translate(bh.x, bh.y);
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = fade * 0.24;
        ctx.rotate(-this.elapsed * 4.2);
        ctx.drawImage(bhImg, -innerSz / 2, -innerSz / 2, innerSz, innerSz);
        ctx.restore();
      }
    }

    const sawImg = this.images.sawblade;
    for (const s of this.sawblades) {
      ctx.save();
      ctx.translate(s.x, s.y);
      ctx.rotate(s.rot);
      if (sawImg && sawImg.complete && sawImg.naturalWidth > 0) {
        const sz = s.radius * 2.25;
        if (s.fiery) ctx.filter = 'saturate(1.5) brightness(1.18)';
        ctx.drawImage(sawImg, -sz / 2, -sz / 2, sz, sz);
      } else {
        ctx.fillStyle = s.fiery ? '#ff7b00' : '#cbd5e1';
        ctx.strokeStyle = s.fiery ? '#fef08a' : '#0f172a';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(0, 0, s.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();
    }
    // 6c. True 60FPS Top-Down 3/4 Translucent Spinning Cyclone / Firestorm (Zero opaque cone sticker — zombies stay crystal clear!)
    for (const tor of this.tornados) {
      const fade = Math.min(1, tor.life / 0.5);
      const topSway = Math.sin(this.elapsed * 6.5 + tor.x * 0.08) * 9;
      ctx.save();
      ctx.translate(tor.x, tor.y);
      ctx.globalCompositeOperation = 'lighter';
      ctx.lineCap = 'round';

      // 8 stacked 3D perspective rotating wind bands (hollow translucent eye so enemies inside remain visible!)
      const layers = 8;
      for (let i = 0; i < layers; i++) {
        const t = i / (layers - 1); // 0 = base, 1 = upper rim
        const cy = 2 - t * 62;
        const cx = topSway * t * t + Math.sin(this.elapsed * 11 + i * 1.1) * (2.5 + t * 2);
        const rx = 14 + Math.pow(t, 1.18) * (tor.radius * 0.96);
        const ry = rx * (0.42 + t * 0.12);
        const rot = this.elapsed * (12.5 - t * 4.5) + i * 1.15 + tor.x * 0.04;
        const alphaBase = (0.28 + (1 - Math.abs(t - 0.55)) * 0.24) * fade;

        // Primary swirling crescent ribbon
        ctx.strokeStyle = fireTornadoOn
          ? `rgba(251, 146, 60, ${alphaBase.toFixed(3)})`
          : `rgba(56, 189, 248, ${alphaBase.toFixed(3)})`;
        ctx.lineWidth = 4.2 - t * 1.1;
        ctx.beginPath();
        ctx.ellipse(cx, cy, rx, ry, 0, rot, rot + Math.PI * 1.05);
        ctx.stroke();

        // Crisp translucent bright leading edge opposite side
        ctx.strokeStyle = fireTornadoOn
          ? `rgba(254, 240, 138, ${(alphaBase * 0.78).toFixed(3)})`
          : `rgba(224, 242, 254, ${(alphaBase * 0.82).toFixed(3)})`;
        ctx.lineWidth = 2.0 - t * 0.4;
        ctx.beginPath();
        ctx.ellipse(cx, cy, rx * 0.92, ry * 0.92, 0, rot + Math.PI * 0.95, rot + Math.PI * 1.62);
        ctx.stroke();
      }

      // 3 sweeping helical vertical shear ribbons wrapping the funnel silhouette
      for (let r = 0; r < 3; r++) {
        const phase = this.elapsed * 7.5 + r * ((Math.PI * 2) / 3) + tor.y * 0.03;
        const bx = Math.cos(phase) * 14;
        const by = 2 + Math.sin(phase) * 6;
        const mx = topSway * 0.4 + Math.cos(phase + 1.45) * (tor.radius * 0.58);
        const my = -28 + Math.sin(phase + 1.45) * (tor.radius * 0.24);
        const tx = topSway + Math.cos(phase + 2.85) * (tor.radius * 0.96);
        const ty = -60 + Math.sin(phase + 2.85) * (tor.radius * 0.46);
        ctx.strokeStyle = fireTornadoOn
          ? `rgba(253, 186, 116, ${(0.36 * fade).toFixed(3)})`
          : `rgba(186, 230, 253, ${(0.38 * fade).toFixed(3)})`;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(bx, by);
        ctx.quadraticCurveTo(mx, my, tx, ty);
        ctx.stroke();
      }

      // 7 spiraling rising wind/ice/ember streaks orbiting upward around the vortex
      for (let p = 0; p < 7; p++) {
        const lift = (this.elapsed * 1.25 + p / 7) % 1;
        const ang = this.elapsed * 10 + p * 1.9;
        const prx = 16 + lift * (tor.radius * 0.92);
        const pry = prx * 0.46;
        const px = topSway * lift + Math.cos(ang) * prx;
        const py = 2 - lift * 64 + Math.sin(ang) * pry;
        const px2 = topSway * lift + Math.cos(ang - 0.32) * prx;
        const py2 = 2 - lift * 64 + Math.sin(ang - 0.32) * pry;
        const pAlpha = Math.sin(lift * Math.PI) * 0.72 * fade;
        ctx.strokeStyle = fireTornadoOn
          ? `rgba(254, 215, 170, ${pAlpha.toFixed(3)})`
          : `rgba(224, 242, 254, ${pAlpha.toFixed(3)})`;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(px2, py2);
        ctx.lineTo(px, py);
        ctx.stroke();
      }
      ctx.restore();
    }

    // 7. Fortress Defense Wall (Hand-Painted wall_tex.jpg + Electric Fence + Wall HP Bar!)
    this.drawFortressWall(ctx);

    // 8. Hero Vanguard (HD painted hero.png + Tactical Support Drone matching selected class!)
    this.drawHero(ctx);

    // 9. Bullets & Projectiles (Multi-layered glowing energy bolts, rockets, ice spears!)
    for (const b of this.bullets) {
      this.drawBullet(ctx, b);
    }

    // 10. High-Energy Lasers, Sky Lightning, Falling Meteors, Crescent Chain Blades & Fighter Jets!
    this.drawLasersAndLightning(ctx);

    // 10b. True Physical Falling Meteors (Target Reticle -> Blazing Diagonal Boulder + Flame Tail!)
    for (const m of this.fallingMeteors) {
      if (m.delay > 0) continue;
      const prog = Math.min(1, m.t / m.dur);
      const cx = m.sx + (m.tx - m.sx) * prog;
      const cy = m.sy + (m.ty - m.sy) * prog;
      ctx.save();
      // Pulsing Ground Warning Target Reticle
      ctx.strokeStyle = m.hasBlackhole ? `rgba(216, 180, 254, ${0.45 + prog * 0.5})` : `rgba(255, 85, 0, ${0.45 + prog * 0.5})`;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.ellipse(m.tx, m.ty, m.radius * (0.35 + prog * 0.65), m.radius * 0.55 * (0.35 + prog * 0.65), 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = m.hasBlackhole ? `rgba(168, 85, 247, ${0.14 + prog * 0.18})` : `rgba(255, 85, 0, ${0.14 + prog * 0.18})`;
      ctx.fill();

      // Blazing Diagonal Meteor Flame Tail
      ctx.globalCompositeOperation = 'lighter';
      const tailX = cx - (m.tx - m.sx) * 0.34;
      const tailY = cy - (m.ty - m.sy) * 0.34;
      const tailGrad = ctx.createLinearGradient(cx, cy, tailX, tailY);
      tailGrad.addColorStop(0, '#ffffff');
      tailGrad.addColorStop(0.22, m.beamColor);
      tailGrad.addColorStop(0.6, m.color);
      tailGrad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.strokeStyle = tailGrad;
      ctx.lineWidth = 24;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(tailX, tailY);
      ctx.stroke();

      // Hand-Painted Molten Meteor Boulder Sprite!
      ctx.globalCompositeOperation = 'source-over';
      const meteorImg = this.images.vfx_meteor;
      if (meteorImg && meteorImg.complete && meteorImg.naturalWidth > 0) {
        const mSz = 78 + prog * 34;
        ctx.save();
        ctx.translate(cx, cy);
        if (m.hasBlackhole) ctx.filter = 'hue-rotate(250deg) saturate(1.45)';
        ctx.drawImage(meteorImg, -mSz / 2, -mSz / 2, mSz, mSz);
        ctx.restore();
      } else {
        const rockR = 16 + prog * 6;
        const coreG = ctx.createRadialGradient(cx - 4, cy - 4, 2, cx, cy, rockR);
        coreG.addColorStop(0, '#ffffff');
        coreG.addColorStop(0.35, m.beamColor);
        coreG.addColorStop(0.75, m.color);
        coreG.addColorStop(1, '#1e1b2e');
        ctx.fillStyle = coreG;
        ctx.beginPath();
        ctx.arc(cx, cy, rockR, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // 10c. Hand-Painted Crescent Energy Chain-Blade Slashes!
    const bladeImg = this.images.vfx_blade_wave;
    for (const bs of this.bladeSlashes) {
      const a = bs.life / bs.maxLife;
      const mx = (bs.x1 + bs.x2) * 0.5;
      const my = (bs.y1 + bs.y2) * 0.5;
      const dx = bs.x2 - bs.x1;
      const dy = bs.y2 - bs.y1;
      const ang = Math.atan2(dy, dx);
      const ctrlX = mx - dy * 0.22;
      const ctrlY = my + dx * 0.22;
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = a * 0.82;
      ctx.strokeStyle = bs.color;
      ctx.lineWidth = 5 * a + 1.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(bs.x1, bs.y1);
      ctx.quadraticCurveTo(ctrlX, ctrlY, bs.x2, bs.y2);
      ctx.stroke();
      ctx.translate(bs.x2, bs.y2);
      ctx.rotate(ang + Math.PI / 2);
      if (bladeImg && bladeImg.complete && bladeImg.naturalWidth > 0) {
        const bSz = 64 + (1 - a) * 28;
        ctx.drawImage(bladeImg, -bSz / 2, -bSz / 2, bSz, bSz);
      } else {
        ctx.strokeStyle = bs.accent;
        ctx.lineWidth = 4.5 * a;
        ctx.beginPath();
        ctx.arc(0, 10, 22, -Math.PI * 0.85, -Math.PI * 0.15);
        ctx.stroke();
      }
      ctx.restore();
    }

    // 10d. Hand-Painted Silverwing Stealth Fighter Jet Squadron Flyover VFX!
    const jetImg = this.images.vfx_striker_jet;
    for (const jet of this.airstrikeJets) {
      ctx.save();
      ctx.translate(jet.x, jet.y);
      if (jetImg && jetImg.complete && jetImg.naturalWidth > 0) {
        // Offset dark ground shadow underneath jet
        ctx.save();
        ctx.translate(28, 36);
        ctx.globalAlpha = 0.28;
        ctx.filter = 'brightness(0)';
        ctx.drawImage(jetImg, -62, -62, 124, 124);
        ctx.restore();
        ctx.drawImage(jetImg, -68, -68, 136, 136);
      } else {
        ctx.fillStyle = '#cbd5e1';
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(0, -44);
        ctx.lineTo(44, 14);
        ctx.lineTo(0, 18);
        ctx.lineTo(-44, 14);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();
    }

    // 10e. Bespoke 8-Pet Unique Projectiles & Signature Elemental Beams / Bagua Waves!
    this.drawPetProjectilesAndBeams(ctx);

    // 11. Particles (Additive Sparks, Hit-Stars, Shockwave Rings, Frost Crystals, Shell Casings)
    this.drawParticles(ctx);

    // 12. Manual Focus-Fire Tactical Laser Sight + Target Reticle (only while pressing on road)
    if (this.pointerDown && this.state === 'playing') {
      const wepCol = this.getCurrentWeapon().color || '#38bdf8';
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.strokeStyle = wepCol;
      ctx.globalAlpha = 0.42;
      ctx.lineWidth = 2;
      ctx.setLineDash([8, 6]);
      ctx.beginPath();
      ctx.moveTo(this.muzzleX, this.muzzleY);
      ctx.lineTo(this.pointerX, this.pointerY);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();

      ctx.save();
      ctx.translate(this.pointerX, this.pointerY);
      ctx.rotate(this.elapsed * 3.5);
      ctx.strokeStyle = 'rgba(255, 59, 92, 0.9)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, 22, 0, Math.PI * 2);
      ctx.stroke();
      for (let i = 0; i < 4; i++) {
        ctx.rotate(Math.PI / 2);
        ctx.beginPath();
        ctx.moveTo(14, 0);
        ctx.lineTo(28, 0);
        ctx.stroke();
      }
      ctx.restore();
    }

    // 13. Floating Damage Numbers (Bold Cartoon Outlined Crits!)
    for (const d of this.damageTexts) {
      const alpha = Math.min(1, (d.life / d.maxLife) * 1.5);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.font = `900 ${d.crit ? 24 : 17}px "Segoe UI", "Microsoft YaHei", sans-serif`;
      ctx.textAlign = 'center';
      ctx.lineWidth = 4;
      ctx.strokeStyle = '#141824';
      ctx.strokeText(d.text, d.x, d.y);
      ctx.fillStyle = d.color;
      ctx.fillText(d.text, d.x, d.y);
      ctx.restore();
    }

    // Wall damage red vignette flash & lightning screen flash
    if (this.wallHitFlash > 0) {
      ctx.fillStyle = `rgba(255, 30, 60, ${this.wallHitFlash * 0.25})`;
      ctx.fillRect(0, 0, STAGE_W, STAGE_H);
    }
    if (this.screenFlash > 0) {
      ctx.fillStyle = `rgba(255, 255, 255, ${this.screenFlash * 0.3})`;
      ctx.fillRect(0, 0, STAGE_W, STAGE_H);
    }

    // Orbital Ion Pillars from Sky + Hand-Painted Plasma Lightning Ring Impact!
    const isFeitian = this.save.selectedHero === 'feitian';
    const lRingImg = this.images.vfx_lightning_ring;
    for (const op of this.orbitalPillars) {
      const a = op.life / op.maxLife;
      const w = op.radius * (0.45 + a * 0.45);
      const grad = ctx.createLinearGradient(op.x - w, 0, op.x + w, 0);
      const pRgb = isFeitian ? '251, 191, 36' : '168, 85, 247';
      grad.addColorStop(0, `rgba(${pRgb}, 0)`);
      grad.addColorStop(0.3, `rgba(${pRgb}, ${0.78 * a})`);
      grad.addColorStop(0.5, `rgba(255, 255, 255, ${0.95 * a})`);
      grad.addColorStop(0.7, `rgba(${pRgb}, ${0.78 * a})`);
      grad.addColorStop(1, `rgba(${pRgb}, 0)`);
      ctx.fillStyle = grad;
      ctx.fillRect(op.x - w, 0, w * 2, op.y + 20);

      if (lRingImg && lRingImg.complete && lRingImg.naturalWidth > 0) {
        ctx.save();
        ctx.translate(op.x, op.y);
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = a;
        if (isFeitian) ctx.filter = 'hue-rotate(150deg) saturate(1.4)';
        const rW = op.radius * 2.5 * (1.15 - a * 0.25);
        const rH = rW * 0.6;
        ctx.rotate((1 - a) * 1.4);
        ctx.drawImage(lRingImg, -rW / 2, -rH / 2, rW, rH);
        ctx.restore();
      } else {
        ctx.strokeStyle = isFeitian ? `rgba(253, 224, 71, ${a})` : `rgba(232, 121, 249, ${a})`;
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.ellipse(op.x, op.y, op.radius * (1.2 - a * 0.4), op.radius * 0.45 * (1.2 - a * 0.4), 0, 0, Math.PI * 2);
        ctx.stroke();
      }
    }

    // Low-HP Fortress Wall Crimson Danger Alert Vignette!
    if (this.state === 'playing' && this.wallHp > 0 && this.wallHp / this.wallMaxHp < 0.25) {
      const alertPulse = 0.16 + 0.14 * Math.sin(this.elapsed * 9);
      ctx.save();
      const bGrad = ctx.createLinearGradient(0, STAGE_H, 0, WALL_Y - 120);
      bGrad.addColorStop(0, `rgba(255, 30, 60, ${alertPulse})`);
      bGrad.addColorStop(1, 'rgba(255, 30, 60, 0)');
      ctx.fillStyle = bGrad;
      ctx.fillRect(0, WALL_Y - 120, STAGE_W, STAGE_H - (WALL_Y - 120));
      ctx.restore();
    }

    // FEVER / Frenzy Golden Screen-Edge Vignette + Hero Pulse Halo!
    if (this.frenzyTimer > 0) {
      const pulse = 0.2 + 0.14 * Math.sin(this.elapsed * 12);
      ctx.save();
      const leftG = ctx.createLinearGradient(0, 0, 42, 0);
      leftG.addColorStop(0, `rgba(255, 200, 40, ${pulse})`);
      leftG.addColorStop(1, 'rgba(255, 200, 40, 0)');
      ctx.fillStyle = leftG;
      ctx.fillRect(0, 0, 42, STAGE_H);

      const rightG = ctx.createLinearGradient(STAGE_W, 0, STAGE_W - 42, 0);
      rightG.addColorStop(0, `rgba(255, 200, 40, ${pulse})`);
      rightG.addColorStop(1, 'rgba(255, 200, 40, 0)');
      ctx.fillStyle = rightG;
      ctx.fillRect(STAGE_W - 42, 0, 42, STAGE_H);

      ctx.strokeStyle = `rgba(255, 212, 59, ${0.45 + pulse})`;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(HERO_X, HERO_Y, 44 + Math.sin(this.elapsed * 14) * 4, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    ctx.restore();
    this.callbacks.onAfterRender?.(ctx);
  }

  private drawZombie(ctx: CanvasRenderingContext2D, z: Zombie): void {
    const key: AssetKey =
      z.kind === 'bucket'
        ? 'bucket'
        : z.kind === 'boomer'
          ? 'boomer'
          : z.kind === 'spitter'
            ? 'spitter'
            : z.kind === 'runner'
              ? 'enemy_runner'
              : z.kind === 'shieldbearer'
                ? 'enemy_shieldbearer'
                : z.kind === 'healer'
                  ? 'enemy_healer'
                  : z.kind === 'assassin'
                    ? 'enemy_assassin'
                    : z.kind === 'juggernaut'
                      ? 'enemy_juggernaut'
                      : z.kind === 'frostling'
                        ? 'enemy_frostling'
                        : z.kind === 'necro'
                          ? 'enemy_necro'
                          : z.kind === 'splitter'
                            ? 'enemy_splitter'
                            : z.kind === 'stalker'
                              ? 'enemy_stalker'
                              : z.kind === 'acidbug'
                                ? 'enemy_acidbug'
                                : z.kind === 'bannerman'
                                  ? 'enemy_bannerman'
                                  : z.kind === 'reflector'
                                    ? 'enemy_reflector'
                                    : z.kind === 'jammer'
                                      ? 'enemy_jammer'
                                      : z.kind === 'bat'
                                        ? 'enemy_bat'
                                        : z.kind === 'drone_enemy'
                                          ? 'enemy_drone_enemy'
                                          : z.kind === 'wyvern'
                                            ? 'enemy_wyvern'
                                            : z.isBoss
                          ? (() => {
                              const bn = z.bossName || '';
                              if (bn.includes('霜') || bn.includes('冰') || bn.includes('零度')) return 'boss_frost_dragon';
                              if (bn.includes('毒') || bn.includes('酸') || bn.includes('瘟') || bn.includes('生化') || bn.includes('孢') || bn.includes('母皇') || bn.includes('腐')) return 'boss_bio_queen';
                              if (bn.includes('机甲') || bn.includes('磁暴') || bn.includes('天网') || bn.includes('机械') || bn.includes('锻造')) return 'boss_mecha_overlord';
                              if (bn.includes('熔岩') || bn.includes('炎') || bn.includes('地心') || bn.includes('火山') || bn.includes('炽')) return 'boss_lava_behemoth';
                              if (bn.includes('星穹') || bn.includes('创世') || bn.includes('古神') || bn.includes('奇点') || bn.includes('圣裁')) return 'boss_star_titan';
                              if (bn.includes('维度') || bn.includes('终焉') || bn.includes('终极') || bn.includes('多元') || bn.includes('永恒') || bn.includes('魔王')) return 'boss_omega_demon';
                              if (bn.includes('虚空') || bn.includes('暗星') || bn.includes('裂隙') || bn.includes('深渊')) return 'boss_void_emperor';
                              const chIdx = Math.floor(Math.max(0, STAGES.findIndex((s) => s.id === this.save.selectedStage)) / 8);
                              const chBoss: AssetKey[] = ['boss', 'boss_frost_dragon', 'boss_bio_queen', 'boss_void_emperor', 'boss_mecha_overlord', 'boss_star_titan', 'boss_lava_behemoth', 'boss_omega_demon'];
                              return chBoss[chIdx % chBoss.length] || 'boss';
                            })()
                          : 'walker';
    const img = this.images[key];
    // 5-Archetype Commercial Procedural Locomotion Gaits (Sprint / Heavy Stomp / Hover / Shamble)
    // + Foot-anchored Squash-and-Stretch, Hit-Recoil & Wall-Attack Lunge!
    const isFrozenOrStunned = z.freezeTimer > 0 || z.stunTimer > 0;
    const isSprinter = z.kind === 'runner' || z.kind === 'assassin' || z.kind === 'stalker' || z.kind === 'acidbug';
    const isHeavy = z.isBoss || z.kind === 'juggernaut' || z.kind === 'shieldbearer' || z.kind === 'bucket' || z.kind === 'boomer';
    const isFloater =
      z.kind === 'necro' ||
      z.kind === 'jammer' ||
      z.kind === 'reflector' ||
      z.kind === 'healer' ||
      z.kind === 'bat' ||
      z.kind === 'drone_enemy' ||
      z.kind === 'wyvern';
    const phase = this.elapsed * (isSprinter ? 16.5 : isHeavy ? 5.2 : isFloater ? 3.8 : 8.2) + z.id * 1.37;
    const sinP = isFrozenOrStunned ? 0 : Math.sin(phase);
    const absSinP = Math.abs(sinP);

    let hop = 0;
    let tilt = 0;
    let sx = 1;
    let sy = 1;
    let shadowScale = 1;

    if (!isFrozenOrStunned) {
      if (isSprinter) {
        // Aggressive forward-leaning high-tempo sprint stride
        hop = absSinP * 8.5;
        tilt = sinP * 0.13;
        sx = 0.94 + (1 - absSinP) * 0.08;
        sy = 1.06 - (1 - absSinP) * 0.07;
        shadowScale = 1 - absSinP * 0.18;
      } else if (isHeavy) {
        // Ground-pounding heavy march with weight compression on footfall
        const stomp = Math.pow(1 - absSinP, 2);
        hop = absSinP * 3.5;
        tilt = sinP * 0.04;
        sx = 1 + stomp * 0.075;
        sy = 1 - stomp * 0.065;
        shadowScale = 1 + stomp * 0.08;
      } else if (isFloater) {
        // Smooth mystical/sci-fi levitation bobbing
        hop = 6 + sinP * 5.5;
        tilt = Math.cos(phase * 0.5) * 0.045;
        sx = 1 + sinP * 0.025;
        sy = 1 - sinP * 0.025;
        shadowScale = 0.88 - sinP * 0.12;
      } else {
        // Asymmetric classic zombie shamble limp
        hop = absSinP * 5.2;
        tilt = sinP * 0.095 + 0.02;
        sx = 1 + (1 - absSinP) * 0.045;
        sy = 1 - (1 - absSinP) * 0.04;
        shadowScale = 1 - absSinP * 0.1;
      }
    }

    // Impact Hit-Recoil Squash (instant crisp punch when bullets strike!)
    let hitKnockY = 0;
    if (z.flashTimer > 0) {
      const hitK = Math.min(1, z.flashTimer / 0.08);
      sx *= 1 + hitK * 0.12;
      sy *= 1 - hitK * 0.11;
      hitKnockY = hitK * 3.5;
    }

    // Melee Attack Lunge when biting/slamming the fortress wall!
    let lungeY = 0;
    const stopY = z.kind === 'spitter' ? 490 : z.kind === 'healer' || z.kind === 'necro' || z.kind === 'jammer' ? 430 : WALL_Y - 18 - z.radius * 0.45;
    if (!isFrozenOrStunned && z.y >= stopY - 6 && z.attackTimer < 0.24) {
      const lungeK = Math.sin((1 - z.attackTimer / 0.24) * Math.PI);
      lungeY = lungeK * (z.isBoss ? 14 : 9);
      sy *= 1 + lungeK * 0.08;
      sx *= 1 - lungeK * 0.05;
    }

    ctx.save();
    ctx.translate(z.x, z.y);

    // Boss red-line laser warning telegraph!
    if (z.isBoss && z.laserTelegraphTimer && z.laserTelegraphTimer > 0) {
      const tx = (z.laserTargetX ?? HERO_X) - z.x;
      const ty = WALL_Y - z.y;
      ctx.save();
      ctx.strokeStyle = `rgba(255, 46, 76, ${0.55 + Math.sin(this.elapsed * 32) * 0.35})`;
      ctx.lineWidth = 4;
      ctx.setLineDash([10, 6]);
      ctx.beginPath();
      ctx.moveTo(0, 12);
      ctx.lineTo(tx, ty);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = 'rgba(255, 46, 76, 0.35)';
      ctx.beginPath();
      ctx.arc(tx, ty, 28, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Boss slam attack red warning telegraph on fortress wall
    if (z.isBoss && z.y >= WALL_Y - 18 - z.radius * 0.45 - 6 && z.attackTimer < 0.45) {
      ctx.save();
      const pulse = 1 - z.attackTimer / 0.45;
      ctx.fillStyle = `rgba(255, 30, 60, ${0.25 + pulse * 0.35})`;
      ctx.strokeStyle = '#ff3b5c';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(0, z.size * 0.35, 95 * (0.6 + pulse * 0.4), 32 * (0.6 + pulse * 0.4), 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // Soft contact shadow (+ High-Altitude Offset Shadow; glowing wing aura only for non-winged levitators!)
    const isWingedSprite = z.kind === 'bat' || z.kind === 'drone_enemy' || z.kind === 'wyvern';
    const flyLift = z.isFlying ? (isWingedSprite ? 26 : 22) + Math.sin(this.elapsed * (isWingedSprite ? 8.5 : 6.5) + z.id) * 5 : 0;
    if (z.isFlying && !isWingedSprite) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const wFlap = Math.sin(this.elapsed * 14 + z.id) * 0.25;
      ctx.strokeStyle = 'rgba(125, 211, 252, 0.55)';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.ellipse(-z.size * 0.28, -flyLift - 4, z.size * 0.22, z.size * 0.09, -0.4 + wFlap, 0, Math.PI * 2);
      ctx.ellipse(z.size * 0.28, -flyLift - 4, z.size * 0.22, z.size * 0.09, 0.4 - wFlap, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
    if (z.isElite) {
      const pulse = 1 + Math.sin(this.elapsed * 9 + z.id) * 0.08;
      ctx.strokeStyle = 'rgba(232, 121, 249, 0.92)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(0, z.size * 0.34, z.size * 0.44 * pulse, z.size * 0.19 * pulse, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.font = 'bold 14px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('👑', 0, -z.size * 0.56 - flyLift);
    }
    if (z.isBoss && z.bossName?.includes('雷霆机甲')) {
      const pulse = 1 + Math.sin(this.elapsed * 12) * 0.08;
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.9)';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.arc(0, 0, z.size * 0.52 * pulse, 0, Math.PI * 2);
      ctx.stroke();
    }
    if (z.isBoss && z.hp < z.maxHp * 0.5) {
      const pulse = 1 + Math.sin(this.elapsed * 14) * 0.1;
      ctx.strokeStyle = 'rgba(255, 46, 76, 0.88)';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.ellipse(0, z.size * 0.34, z.size * 0.48 * pulse, z.size * 0.22 * pulse, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.fillStyle = z.isFlying ? 'rgba(10, 14, 24, 0.32)' : 'rgba(10, 14, 24, 0.44)';
    ctx.beginPath();
    ctx.ellipse(0, z.size * 0.36 + (z.isFlying ? 12 : 0), z.size * (z.isFlying ? 0.24 : 0.32) * shadowScale, z.size * (z.isFlying ? 0.09 : 0.13) * shadowScale, 0, 0, Math.PI * 2);
    ctx.fill();

    // Foot-anchored transform so squash/stretch, sprint stride & hit-recoil pivot naturally from boots!
    const footY = z.size * 0.36;
    ctx.save();
    ctx.translate(0, footY - hop - flyLift + lungeY - hitKnockY);
    ctx.rotate(tilt);
    ctx.scale(sx, sy);
    if (z.flashTimer > 0) {
      ctx.filter = 'brightness(2.2)';
    } else if (z.freezeTimer > 0) {
      ctx.filter = 'hue-rotate(150deg) saturate(1.6) brightness(1.25)';
    } else if (z.burnTimer > 0) {
      ctx.filter = 'sepia(0.6) saturate(2.5) hue-rotate(-25deg)';
    } else if (z.kind === 'assassin') {
      ctx.globalAlpha = 0.88;
    } else if (z.kind === 'stalker') {
      ctx.globalAlpha = z.y < 350 ? 0.36 : 0.96;
    }

    if (img && img.complete && img.naturalWidth > 0) {
      ctx.drawImage(img, -z.size / 2, -z.size * 0.62 - footY, z.size, z.size);
    }
    ctx.restore();

    // Active tactical skill VFX indicators (Replaced crude wireframe circles with Hand-Painted Hex Energy Shield!)
    const shieldImg = this.images.vfx_energy_shield;
    if ((z.kind === 'reflector' && z.reflectTimer && z.reflectTimer > 0) || (z.shieldHp && z.shieldHp > 0 && !z.isBoss)) {
      ctx.save();
      ctx.translate(0, -flyLift - 4);
      const pulse = 1 + Math.sin(this.elapsed * 8 + z.id) * 0.05;
      const shSz = z.size * 1.12 * pulse;
      if (shieldImg && shieldImg.complete && shieldImg.naturalWidth > 0) {
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = z.kind === 'reflector' && z.reflectTimer && z.reflectTimer > 0 ? 0.92 : 0.62;
        ctx.drawImage(shieldImg, -shSz / 2, -shSz / 2, shSz, shSz);
      } else {
        ctx.fillStyle = 'rgba(56, 189, 248, 0.25)';
        ctx.strokeStyle = '#bae6fd';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(0, 0, z.size * 0.48, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();
    } else if (z.kind === 'jammer') {
      ctx.save();
      ctx.translate(0, -flyLift - 4);
      const pulse = 0.94 + Math.sin(this.elapsed * 10 + z.id) * 0.08;
      if (shieldImg && shieldImg.complete && shieldImg.naturalWidth > 0) {
        const jSz = z.size * 1.05 * pulse;
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = 0.52;
        ctx.filter = 'hue-rotate(95deg) saturate(1.3)';
        ctx.drawImage(shieldImg, -jSz / 2, -jSz / 2, jSz, jSz);
      }
      ctx.restore();
    }

    // Crystalline Frost Seal Overlay when frozen!
    if (z.freezeTimer > 0) {
      ctx.save();
      ctx.fillStyle = 'rgba(125, 211, 252, 0.42)';
      ctx.strokeStyle = '#e0f2fe';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(0, -z.size * 0.55);
      ctx.lineTo(z.size * 0.34, -z.size * 0.1);
      ctx.lineTo(z.size * 0.28, z.size * 0.35);
      ctx.lineTo(-z.size * 0.28, z.size * 0.35);
      ctx.lineTo(-z.size * 0.34, -z.size * 0.1);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // Mini crisp HP bar above damaged zombie (+ ✈️ Flying tag badge!)
    if (z.isFlying) {
      ctx.save();
      ctx.font = '900 10px "Segoe UI", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#7dd3fc';
      ctx.fillText('✈️', 0, -z.size * 0.68 - flyLift - (z.hp < z.maxHp ? 8 : 0));
      ctx.restore();
    }
    if (z.hp < z.maxHp) {
      const bw = z.isBoss ? 110 : Math.max(36, z.size * 0.52);
      const bh = z.isBoss ? 8 : 6;
      const by = -z.size * 0.68 - flyLift;
      ctx.fillStyle = '#141824';
      ctx.fillRect(-bw / 2 - 1, by - 1, bw + 2, bh + 2);
      ctx.fillStyle = z.isBoss ? '#ffd43b' : '#ff3b5c';
      ctx.fillRect(-bw / 2, by, bw * Math.max(0, z.hp / z.maxHp), bh);
      if (z.shieldHp && z.shieldMaxHp && z.shieldHp > 0) {
        ctx.fillStyle = '#38bdf8';
        ctx.fillRect(-bw / 2, by - 4, bw * Math.max(0, z.shieldHp / z.shieldMaxHp), 3);
      }
      // Live overhead anomaly status icons (Burn / Freeze / Poison / Stun)
      let statusIcons = '';
      if (z.burnTimer > 0) statusIcons += '🔥';
      if (z.freezeTimer > 0) statusIcons += '❄️';
      if (z.poisonTimer && z.poisonTimer > 0) statusIcons += '☣️';
      if (z.stunTimer > 0) statusIcons += '⚡';
      if (statusIcons) {
        ctx.font = '10px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(statusIcons, 0, by - (z.shieldHp && z.shieldHp > 0 ? 7 : 3));
      }
    }

    ctx.restore();
  }

  private drawFortressWall(ctx: CanvasRenderingContext2D): void {
    const wallImg = this.images.wall;
    const wallH = 66;
    if (wallImg && wallImg.complete && wallImg.naturalWidth > 0) {
      ctx.drawImage(wallImg, 0, WALL_Y - 12, STAGE_W, wallH);
    } else {
      ctx.fillStyle = '#475569';
      ctx.fillRect(0, WALL_Y - 12, STAGE_W, wallH);
    }

    // Realistic Armored Sci-Fi Fortress Command Deck (perspective steel plating, ambient shadow & 3 tactical pads!)
    const deckTop = WALL_Y + wallH - 12;
    const deckH = STAGE_H - deckTop;
    const deckGrad = ctx.createLinearGradient(0, deckTop, 0, STAGE_H);
    deckGrad.addColorStop(0, '#1e2b45');
    deckGrad.addColorStop(0.45, '#152036');
    deckGrad.addColorStop(1, '#0b1120');
    ctx.fillStyle = deckGrad;
    ctx.fillRect(0, deckTop, STAGE_W, deckH);

    // Subtle steel floor panel perspective seams + horizontal deck ribs
    ctx.save();
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.13)';
    ctx.lineWidth = 1.2;
    for (let i = -4; i <= 4; i++) {
      const topX = HERO_X + i * 62;
      const botX = HERO_X + i * 86;
      ctx.beginPath();
      ctx.moveTo(topX, deckTop);
      ctx.lineTo(botX, STAGE_H);
      ctx.stroke();
    }
    for (const ry of [deckTop + 26, deckTop + 62, deckTop + 102]) {
      ctx.beginPath();
      ctx.moveTo(0, ry);
      ctx.lineTo(STAGE_W, ry);
      ctx.stroke();
    }

    // Recessed Tactical Command Pad (Center Hero) + Left Drone Pad + Right Pet Pad
    const drawTacticalPad = (cx: number, cy: number, rx: number, ry: number, accent: string) => {
      const padG = ctx.createRadialGradient(cx, cy, 4, cx, cy, rx);
      padG.addColorStop(0, 'rgba(30, 48, 82, 0.92)');
      padG.addColorStop(0.75, 'rgba(15, 23, 42, 0.95)');
      padG.addColorStop(1, 'rgba(8, 13, 26, 0.98)');
      ctx.fillStyle = padG;
      ctx.beginPath();
      ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = 'rgba(148, 163, 184, 0.32)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = accent;
      ctx.globalAlpha = 0.45;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.ellipse(cx, cy, rx * 0.78, ry * 0.76, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = 1;
    };

    const skinAccent = this.getCurrentSkin().haloColor || '#38bdf8';
    drawTacticalPad(HERO_X, HERO_Y + 34, 52, 16, skinAccent);
    if (this.hasActiveDrone()) {
      drawTacticalPad(HERO_X - 96, HERO_Y + 26, 32, 10, this.getCurrentDrone().color);
    }
    if (this.hasActivePet()) {
      drawTacticalPad(HERO_X + 96, HERO_Y + 26, 32, 10, this.getCurrentPet().color);
    }

    // Crisp wall ambient-occlusion shadow cast onto the steel deck
    const aoGrad = ctx.createLinearGradient(0, deckTop, 0, deckTop + 26);
    aoGrad.addColorStop(0, 'rgba(4, 8, 18, 0.78)');
    aoGrad.addColorStop(1, 'rgba(4, 8, 18, 0)');
    ctx.fillStyle = aoGrad;
    ctx.fillRect(0, deckTop, STAGE_W, 26);

    // Subtle glowing deck energy conduit strips flanking the command pad
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.25)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(24, deckTop + 14);
    ctx.lineTo(HERO_X - 134, deckTop + 14);
    ctx.moveTo(HERO_X + 134, deckTop + 14);
    ctx.lineTo(STAGE_W - 24, deckTop + 14);
    ctx.stroke();
    ctx.restore();

    // Wall Invulnerability Cyan Energy Dome!
    if (this.wallInvulnTimer > 0) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.strokeStyle = '#38bdf8';
      ctx.fillStyle = 'rgba(56, 189, 248, 0.22)';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.ellipse(HERO_X, WALL_Y, STAGE_W * 0.52, 42, 0, Math.PI, 0);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // Electric fence glow bar when Wall Tesla is active
    if ((this.upgrades.wall_tesla || 0) > 0) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.strokeStyle = Math.sin(this.elapsed * 24) > 0 ? '#38bdf8' : '#e0f2fe';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(10, WALL_Y - 10);
      ctx.lineTo(STAGE_W - 10, WALL_Y - 10);
      ctx.stroke();
      ctx.restore();
    }

    // Iconic 《向僵尸开炮》 Wall HP Bar placed cleanly above Hero's helmet (ZERO overlap!)
    if (this.state !== 'menu') {
      const barW = 260;
      const barH = 15;
      const bx = (STAGE_W - barW) / 2;
      const by = WALL_Y - 34;
      const ratio = Math.max(0, Math.min(1, this.wallHp / this.wallMaxHp));

      ctx.fillStyle = '#141824';
      ctx.beginPath();
      ctx.roundRect(bx - 3, by - 3, barW + 6, barH + 6, 9);
      ctx.fill();

      const hpGrad = ctx.createLinearGradient(bx, by, bx + barW, by);
      hpGrad.addColorStop(0, '#ff2e4c');
      hpGrad.addColorStop(1, '#ff758c');
      ctx.fillStyle = hpGrad;
      ctx.beginPath();
      ctx.roundRect(bx, by, barW * ratio, barH, 6);
      ctx.fill();

      ctx.font = '900 11px "Segoe UI", sans-serif';
      ctx.fillStyle = '#ffffff';
      ctx.textAlign = 'center';
      ctx.fillText(`🛡️ 防线 ${Math.ceil(this.wallHp)} / ${this.wallMaxHp}`, STAGE_W / 2, by + 11.5);
    }
  }

  private updatePet(dt: number): void {
    if (this.zombies.length === 0) return;
    const pet = this.getCurrentPet();
    const petLv = this.save.petLevels?.[pet.id] || 1;
    const collarLv = this.save.petGear?.collar || 1;
    const coreLv = this.save.petGear?.core || 1;
    const tFrenzy = this.save.petTalents?.pt_frenzy || 0;
    const tCrit = this.save.petTalents?.pt_crit || 0;
    const tRes = this.save.petTalents?.pt_resonance || 0;
    const tOver = this.save.petTalents?.pt_overload || 0;

    this.petTimer -= dt;
    if (this.petTimer > 0) return;

    const cdBase =
      pet.id === 'pet_celestial' ? 1.9 : pet.id === 'pet_mechadragon' ? 2.1 : pet.id === 'drone_spark' ? 2.4 : pet.id === 'pet_phoenix' ? 2.6 : 2.8;
    const spdFactor = 1 + coreLv * 0.03 + tOver * 0.025;
    this.petTimer = Math.max(0.55, (cdBase / spdFactor) * this.getCooldownFactor());

    const petX = HERO_X + 96;
    const petY = HERO_Y - 12;
    const petSkin = getEquippedPetSkin(pet.id, this.save.equippedPetSkins);
    const petSkinSkillBonus = petSkin?.petDmgBonus || 0;
    // Calibrated additive Pet scaling (~25%-38% co-star DPS share so Hero & Skills stay the star of battle!)
    const petDmgMult = 1 + collarLv * 0.05 + petSkinSkillBonus + tOver * 0.06;
    const dmg = (26 + petLv * 8) * petDmgMult * this.getDamageMultiplier();
    const sorted = [...this.zombies].sort((a, b) => b.y - a.y);
    const target = sorted[0];
    if (!target) return;

    // Trigger visible pet casting lunge + elemental muzzle halo right at pet position!
    this.petCastTimer = 0.28;
    this.petCastColor = pet.color;
    this.spawnRing(petX, petY, pet.color, 34, 0.22);

    // Pet Talent: Resonance heals wall & charges airstrike on every pet attack!
    if (tRes > 0) {
      this.wallHp = Math.min(this.wallMaxHp, this.wallHp + tRes * 4);
      this.airstrikeCharge = Math.min(100, this.airstrikeCharge + 1);
    }

    const strikes = Math.random() < (12 + tFrenzy * 5) / 100 ? 2 : 1;
    const forcePetCrit = tCrit > 0 && Math.random() < 0.25 + tCrit * 0.04;

    for (let s = 0; s < strikes; s++) {
      if (pet.id === 'drone_spark') {
        // 1) Thunder Hound: Dual-layer crackling cyan arc + 2 chain lightning jumps!
        this.spawnLightningBolt(petX, petY, target.x, target.y, '#38bdf8');
        this.spawnLightningBolt(petX + 3, petY - 2, target.x, target.y, '#ffffff');
        this.spawnRing(target.x, target.y, '#38bdf8', 46, 0.26);
        this.spawnSparks(target.x, target.y, '#7dd3fc', 10);
        this.damageZombie(target, dmg, forcePetCrit, '#38bdf8', `🐶 ${pet.name}·电弧`);
        let prev = target;
        const chained = new Set<number>([target.id]);
        for (let jump = 0; jump < 2; jump++) {
          const nxt = this.zombies.find(
            (z) => z.hp > 0 && !chained.has(z.id) && Math.hypot(z.x - prev.x, z.y - prev.y) <= 160
          );
          if (!nxt) break;
          chained.add(nxt.id);
          this.spawnLightningBolt(prev.x, prev.y, nxt.x, nxt.y, '#7dd3fc');
          this.spawnRing(nxt.x, nxt.y, '#38bdf8', 30, 0.2);
          this.damageZombie(nxt, dmg * 0.65, forcePetCrit, '#7dd3fc', `🐶 ${pet.name}·电弧`);
          prev = nxt;
        }
      } else if (pet.id === 'pet_phoenix') {
        // 2) Flame Phoenix: Real blazing comet fireball flying from Phoenix to target -> explosive fire patch!
        this.petProjectiles.push({
          kind: 'phoenix_fireball',
          sx: petX,
          sy: petY - 8,
          ctrlX: (petX + target.x) * 0.5 + (s === 0 ? 35 : -35),
          ctrlY: Math.min(petY, target.y) - 45,
          tx: target.x,
          ty: target.y,
          x: petX,
          y: petY - 8,
          prevX: petX,
          prevY: petY - 8,
          t: 0,
          dur: 0.34,
          delay: s * 0.14,
          dmg,
          crit: forcePetCrit,
          splashR: 84,
          petName: pet.name,
          targetId: target.id
        });
      } else if (pet.id === 'pet_frostowl') {
        // 3) Frost Owl: 3 fan-spread shimmering crystalline ice feather arrows!
        const fanTargets = sorted.slice(0, 3);
        for (let k = 0; k < 3; k++) {
          const ft = fanTargets[k] || target;
          const spreadX = fanTargets[k] ? 0 : (k - 1) * 46;
          this.petProjectiles.push({
            kind: 'frost_feather',
            sx: petX + (k - 1) * 14,
            sy: petY - 10,
            ctrlX: (petX + ft.x + spreadX) * 0.5 + (k - 1) * 28,
            ctrlY: (petY + ft.y) * 0.5,
            tx: ft.x + spreadX,
            ty: ft.y,
            x: petX + (k - 1) * 14,
            y: petY - 10,
            prevX: petX + (k - 1) * 14,
            prevY: petY - 10,
            t: 0,
            dur: 0.28,
            delay: s * 0.14 + k * 0.045,
            dmg: dmg * 0.55,
            crit: true,
            splashR: 54,
            petName: pet.name,
            targetId: ft.id
          });
        }
      } else if (pet.id === 'pet_titanbot') {
        // 4) Titan Bot: Dual staggered heavy artillery shells firing from left & right shoulder cannons!
        for (let barrel = 0; barrel < 2; barrel++) {
          const bt = sorted[barrel] || target;
          const ox = barrel === 0 ? -15 : 15;
          this.petProjectiles.push({
            kind: 'titan_shell',
            sx: petX + ox,
            sy: petY - 14,
            ctrlX: petX + ox * 2.2,
            ctrlY: (petY + bt.y) * 0.5 - 30,
            tx: bt.x + (barrel === 0 ? -10 : 10),
            ty: bt.y,
            x: petX + ox,
            y: petY - 14,
            prevX: petX + ox,
            prevY: petY - 14,
            t: 0,
            dur: 0.3,
            delay: s * 0.16 + barrel * 0.1,
            dmg: dmg * 0.72,
            crit: forcePetCrit,
            splashR: 90,
            petName: pet.name,
            targetId: bt.id
          });
        }
      } else if (pet.id === 'pet_celestial') {
        // 5) Celestial Nine-Tail Fox: 3 graceful Bézier-curving pink-gold starlight foxfire orbs!
        const targets = sorted.slice(0, 3);
        const curves = [-115, 0, 115];
        for (let k = 0; k < Math.max(1, targets.length); k++) {
          const t = targets[k] || target;
          this.petProjectiles.push({
            kind: 'fox_starfire',
            sx: petX,
            sy: petY - 8,
            ctrlX: (petX + t.x) * 0.5 + curves[k % 3],
            ctrlY: (petY + t.y) * 0.5 - 24,
            tx: t.x,
            ty: t.y,
            x: petX,
            y: petY - 8,
            prevX: petX,
            prevY: petY - 8,
            t: 0,
            dur: 0.38,
            delay: s * 0.14 + k * 0.055,
            dmg: dmg * 1.35,
            crit: true,
            splashR: 42,
            petName: pet.name,
            targetId: t.id
          });
        }
      } else if (pet.id === 'pet_qinglong') {
        // 6) Azure Dragon: Majestic wide Emerald-Gold Dragon Breath Beam + 3 cascading azure sky lightning arcs!
        this.petBeams.push({
          kind: 'qinglong_breath',
          x1: petX,
          y1: petY - 12,
          x2: target.x,
          y2: target.y,
          radius: 36,
          life: 0.36,
          maxLife: 0.36,
          color: '#10b981',
          accent: '#fde047'
        });
        const targets = sorted.slice(0, 3);
        for (const t of targets) {
          this.spawnLightningBolt(t.x, Math.max(0, t.y - 170), t.x, t.y, '#22d3ee');
          this.spawnRing(t.x, t.y, '#fde047', 52, 0.28);
          this.spawnSparks(t.x, t.y, '#34d399', 8);
          this.damageZombie(t, dmg * 1.48, true, '#67e8f9', `🐉 ${pet.name}·龙息`);
        }
      } else if (pet.id === 'pet_xuanwu') {
        // 7) Xuanwu Sacred Tortoise: Rotating Jade-Gold Bagua Octagon Rune Wave (stun) + Emerald Wall-Heal Ribbon!
        this.petBeams.push({
          kind: 'xuanwu_bagua',
          x1: petX,
          y1: petY,
          x2: target.x,
          y2: target.y,
          radius: 108,
          life: 0.58,
          maxLife: 0.58,
          color: '#10b981',
          accent: '#fde047'
        });
        this.spawnSparks(target.x, target.y, '#34d399', 14);
        for (let i = this.zombies.length - 1; i >= 0; i--) {
          const z = this.zombies[i];
          if (Math.hypot(z.x - target.x, z.y - target.y) <= 108 + z.radius) {
            z.stunTimer = Math.max(z.stunTimer, z.isBoss ? 0.3 : 0.8);
            this.damageZombie(z, dmg * 1.42, forcePetCrit, '#34d399', `🛡️ ${pet.name}·镇岳`);
          }
        }
        const xwHeal = Math.max(12, Math.round(this.wallMaxHp * 0.014));
        const healed = Math.min(this.wallMaxHp - this.wallHp, xwHeal);
        this.wallHp = Math.min(this.wallMaxHp, this.wallHp + xwHeal);
        if (healed > 0) {
          this.petBeams.push({
            kind: 'xuanwu_heal',
            x1: petX,
            y1: petY - 6,
            x2: HERO_X,
            y2: WALL_Y - 12,
            radius: 26,
            life: 0.56,
            maxLife: 0.56,
            color: '#4ade80',
            accent: '#bbf7d0'
          });
          this.spawnDamageText(HERO_X + 46, WALL_Y - 30, `💚 玄武回血 +${healed}`, '#4ade80', false);
        }
      } else {
        // 8) Void Mecha Dragon: Twin thick Dark-Violet + White-Core Void Plasma Piercing Beams!
        const targets = sorted.slice(0, 2);
        for (const t of targets) {
          this.petBeams.push({
            kind: 'void_twin_laser',
            x1: petX,
            y1: petY - 8,
            x2: t.x,
            y2: t.y,
            radius: 20,
            life: 0.28,
            maxLife: 0.28,
            color: '#a855f7',
            accent: '#f0abfc'
          });
          this.spawnRing(t.x, t.y, '#c084fc', 50, 0.28);
          this.spawnSparks(t.x, t.y, '#e879f9', 10);
          this.damageZombie(t, dmg * 1.28, true, '#e879f9', `🐉 ${pet.name}·虚空炮`);
        }
      }
    }
  }

  private updatePetProjectilesAndBeams(dt: number): void {
    if (this.petCastTimer > 0) this.petCastTimer = Math.max(0, this.petCastTimer - dt);

    for (let i = this.petBeams.length - 1; i >= 0; i--) {
      this.petBeams[i].life -= dt;
      if (this.petBeams[i].life <= 0) this.petBeams.splice(i, 1);
    }

    for (let i = this.petProjectiles.length - 1; i >= 0; i--) {
      const p = this.petProjectiles[i];
      if (p.delay > 0) {
        p.delay -= dt;
        continue;
      }
      // Gently home onto live target so fast runners never dodge pet projectiles!
      if (p.targetId !== undefined) {
        const live = this.zombies.find((z) => z.id === p.targetId && z.hp > 0);
        if (live) {
          p.tx = live.x;
          p.ty = live.y;
        }
      }
      p.prevX = p.x;
      p.prevY = p.y;
      p.t += dt;
      const u = Math.min(1, p.t / p.dur);
      const inv = 1 - u;
      p.x = inv * inv * p.sx + 2 * inv * u * p.ctrlX + u * u * p.tx;
      p.y = inv * inv * p.sy + 2 * inv * u * p.ctrlY + u * u * p.ty;

      // Ambient trail motes while flying
      if (Math.random() < 0.72) {
        const col =
          p.kind === 'phoenix_fireball'
            ? '#fb923c'
            : p.kind === 'frost_feather'
              ? '#bae6fd'
              : p.kind === 'titan_shell'
                ? '#e2e8f0'
                : '#f472b6';
        this.particles.push({
          x: p.x + (Math.random() - 0.5) * 6,
          y: p.y + (Math.random() - 0.5) * 6,
          vx: (Math.random() - 0.5) * 28,
          vy: (Math.random() - 0.5) * 28,
          size: p.kind === 'phoenix_fireball' ? 5.5 : 3.5,
          color: col,
          alpha: 0.85,
          life: 0.22,
          maxLife: 0.22,
          additive: p.kind !== 'titan_shell',
          kind: p.kind === 'titan_shell' ? 'smoke' : 'spark'
        });
      }

      if (u >= 1) {
        this.detonatePetProjectile(p);
        this.petProjectiles.splice(i, 1);
      }
    }
  }

  private detonatePetProjectile(p: PetProjectile): void {
    if (p.kind === 'phoenix_fireball') {
      this.spawnExplosionVfx(p.tx, p.ty, p.splashR, '#ff7b00');
      this.spawnRing(p.tx, p.ty, '#fde047', p.splashR * 0.9, 0.3);
      if (this.fireZones.length < 18) {
        this.fireZones.push({
          x: p.tx,
          y: p.ty,
          radius: 46,
          dps: 18 * this.getDamageMultiplier(),
          life: 1.8,
          maxLife: 1.8,
          tickTimer: 0.25
        });
      }
      for (let i = this.zombies.length - 1; i >= 0; i--) {
        const z = this.zombies[i];
        if (Math.hypot(z.x - p.tx, z.y - p.ty) <= p.splashR + z.radius) {
          z.burnTimer = Math.max(z.burnTimer, 2.5);
          z.burnDps = 18 * this.getDamageMultiplier();
          this.damageZombie(z, p.dmg, p.crit, '#ff7b00', `🔥 ${p.petName}·炽炎`);
        }
      }
    } else if (p.kind === 'frost_feather') {
      this.spawnFrostBurst(p.tx, p.ty, p.splashR);
      this.petBeams.push({
        kind: 'frost_star',
        x1: p.tx,
        y1: p.ty,
        x2: p.tx,
        y2: p.ty,
        radius: 46,
        life: 0.36,
        maxLife: 0.36,
        color: '#38bdf8',
        accent: '#e0f2fe'
      });
      for (let i = this.zombies.length - 1; i >= 0; i--) {
        const z = this.zombies[i];
        if (Math.hypot(z.x - p.tx, z.y - p.ty) <= p.splashR + z.radius) {
          if (z.kind !== 'frostling') {
            z.freezeTimer = Math.max(z.freezeTimer, z.isBoss ? 0.7 : 1.8);
          }
          this.damageZombie(z, p.dmg, true, '#bae6fd', `❄️ ${p.petName}·冰羽`);
        }
      }
    } else if (p.kind === 'titan_shell') {
      this.spawnExplosionVfx(p.tx, p.ty, p.splashR, '#f59e0b');
      this.spawnRing(p.tx, p.ty, '#fef08a', p.splashR * 0.92, 0.28);
      this.shake = Math.max(this.shake, 4.5);
      for (let i = this.zombies.length - 1; i >= 0; i--) {
        const z = this.zombies[i];
        if (Math.hypot(z.x - p.tx, z.y - p.ty) <= p.splashR + z.radius) {
          if (!z.isBoss && z.kind !== 'juggernaut') z.y = Math.max(30, z.y - 12);
          this.damageZombie(z, p.dmg, p.crit, '#ffd43b', `🤖 ${p.petName}·重炮`);
        }
      }
    } else if (p.kind === 'fox_starfire') {
      this.petBeams.push({
        kind: 'fox_star',
        x1: p.tx,
        y1: p.ty,
        x2: p.tx,
        y2: p.ty,
        radius: 44,
        life: 0.34,
        maxLife: 0.34,
        color: '#fb7185',
        accent: '#fef08a'
      });
      this.spawnSparks(p.tx, p.ty, '#fda4af', 10);
      for (let i = this.zombies.length - 1; i >= 0; i--) {
        const z = this.zombies[i];
        if (Math.hypot(z.x - p.tx, z.y - p.ty) <= p.splashR + z.radius) {
          this.damageZombie(z, p.dmg, true, '#fda4af', `🦊 ${p.petName}·星狐`);
        }
      }
    }
  }

  private drawPetProjectilesAndBeams(ctx: CanvasRenderingContext2D): void {
    // 1. Sustained Beams, Dragon Breath, Xuanwu Bagua & Impact Stars
    for (const b of this.petBeams) {
      const a = Math.max(0, b.life / b.maxLife);
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      if (b.kind === 'void_twin_laser') {
        // Thick Dark-Violet + White-Core Void Piercing Beam with Spatial Ripple Rings
        const dx = b.x2 - b.x1;
        const dy = b.y2 - b.y1;
        ctx.strokeStyle = `rgba(168, 85, 247, ${0.85 * a})`;
        ctx.lineWidth = 16 * a + 4;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(b.x1, b.y1);
        ctx.lineTo(b.x2, b.y2);
        ctx.stroke();
        ctx.strokeStyle = `rgba(255, 255, 255, ${0.95 * a})`;
        ctx.lineWidth = 5 * a + 1.5;
        ctx.stroke();
        for (let r = 1; r <= 3; r++) {
          const frac = r * 0.27;
          ctx.strokeStyle = `rgba(240, 171, 252, ${0.75 * a})`;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(b.x1 + dx * frac, b.y1 + dy * frac, 10 + (1 - a) * 18, 0, Math.PI * 2);
          ctx.stroke();
        }
      } else if (b.kind === 'qinglong_breath') {
        // Majestic Sweeping Emerald-Gold Dragon Breath (Hand-painted transparent WebP + fallback!)
        const ang = Math.atan2(b.y2 - b.y1, b.x2 - b.x1);
        const len = Math.hypot(b.x2 - b.x1, b.y2 - b.y1);
        const breathImg = this.images.vfx_qinglong_breath;
        ctx.translate(b.x1, b.y1);
        ctx.rotate(ang);
        if (breathImg && breathImg.complete && breathImg.naturalWidth > 0) {
          const breathH = Math.max(88, b.radius * 2.75) * (0.76 + (1 - a) * 0.34);
          ctx.globalAlpha = Math.min(1, a * 0.94);
          ctx.drawImage(breathImg, -10, -breathH * 0.5, len + 46, breathH);
        } else {
          const grad = ctx.createLinearGradient(0, 0, len, 0);
          grad.addColorStop(0, `rgba(253, 224, 71, ${0.95 * a})`);
          grad.addColorStop(0.35, `rgba(16, 185, 129, ${0.88 * a})`);
          grad.addColorStop(0.85, `rgba(34, 211, 238, ${0.75 * a})`);
          grad.addColorStop(1, 'rgba(34, 211, 238, 0)');
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.moveTo(0, -6 * a);
          ctx.lineTo(len, -b.radius * (0.65 + (1 - a) * 0.45));
          ctx.lineTo(len, b.radius * (0.65 + (1 - a) * 0.45));
          ctx.lineTo(0, 6 * a);
          ctx.closePath();
          ctx.fill();
        }
      } else if (b.kind === 'xuanwu_bagua') {
        // Subtle translucent jade-gold energy rim above zombies (main ornate Bagua seal renders cleanly underneath!)
        const baguaImg = this.images.vfx_xuanwu_bagua;
        const expand = 0.56 + (1 - a) * 0.56;
        const rad = b.radius * expand;
        ctx.translate(b.x2, b.y2);
        if (baguaImg && baguaImg.complete && baguaImg.naturalWidth > 0) {
          ctx.scale(1, 0.72);
          ctx.rotate((1 - a) * 1.15);
          ctx.globalAlpha = a * 0.24;
          ctx.drawImage(baguaImg, -rad, -rad, rad * 2, rad * 2);
        } else {
          ctx.rotate((1 - a) * 1.8);
          ctx.strokeStyle = `rgba(253, 224, 71, ${0.85 * a})`;
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.ellipse(0, 0, rad * 0.88, rad * 0.56, 0, 0, Math.PI * 2);
          ctx.stroke();
        }
      } else if (b.kind === 'xuanwu_heal') {
        // Translucent Emerald Spirit Orbs gliding from Xuanwu to Fortress Wall + Wall Mend Shimmer!
        const p = 1 - a;
        const cx = (b.x1 + b.x2) * 0.5;
        const cy = Math.min(b.y1, b.y2) - 40;
        const grad = ctx.createLinearGradient(b.x1, b.y1, b.x2, b.y2);
        grad.addColorStop(0, `rgba(16, 185, 129, ${0.15 * a})`);
        grad.addColorStop(0.5, `rgba(74, 222, 128, ${0.52 * a})`);
        grad.addColorStop(1, `rgba(254, 240, 138, ${0.38 * a})`);
        ctx.strokeStyle = grad;
        ctx.lineWidth = 4.5 * a + 1;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(b.x1, b.y1);
        ctx.quadraticCurveTo(cx, cy, b.x2, b.y2);
        ctx.stroke();

        // 3 Jade Spirit Orbs traveling along the curve into the wall
        for (let orb = 0; orb < 3; orb++) {
          const t = Math.min(1, Math.max(0, p * 1.25 - orb * 0.14));
          if (t <= 0 || t >= 1) continue;
          const mt = 1 - t;
          const ox = mt * mt * b.x1 + 2 * mt * t * cx + t * t * b.x2;
          const oy = mt * mt * b.y1 + 2 * mt * t * cy + t * t * b.y2;
          const r = (7.5 - orb * 1.4) * Math.sin(t * Math.PI);
          const og = ctx.createRadialGradient(ox, oy, 0.5, ox, oy, r * 2.1);
          og.addColorStop(0, `rgba(255, 255, 255, ${0.95 * a})`);
          og.addColorStop(0.45, `rgba(74, 222, 128, ${0.82 * a})`);
          og.addColorStop(1, 'rgba(16, 185, 129, 0)');
          ctx.fillStyle = og;
          ctx.beginPath();
          ctx.arc(ox, oy, r * 2.1, 0, Math.PI * 2);
          ctx.fill();
        }

        // Emerald mend wave rippling on wall when orbs arrive
        if (p > 0.35) {
          const wa = Math.sin(((p - 0.35) / 0.65) * Math.PI);
          const wr = 18 + (p - 0.35) * 58;
          ctx.strokeStyle = `rgba(134, 239, 172, ${0.65 * wa})`;
          ctx.lineWidth = 2.4;
          ctx.beginPath();
          ctx.ellipse(b.x2, b.y2, wr, wr * 0.34, 0, 0, Math.PI * 2);
          ctx.stroke();
        }
      } else if (b.kind === 'frost_star' || b.kind === 'fox_star') {
        const cryoImg = this.images.vfx_cryo_burst;
        const foxBurstImg = this.images.vfx_fox_starburst;
        const rad = b.radius * (0.52 + (1 - a) * 0.72);
        ctx.translate(b.x1, b.y1);
        ctx.globalCompositeOperation = 'lighter';
        if (b.kind === 'frost_star' && cryoImg && cryoImg.complete && cryoImg.naturalWidth > 0) {
          ctx.globalAlpha = a * 0.55;
          ctx.rotate((1 - a) * 1.4);
          ctx.drawImage(cryoImg, -rad, -rad, rad * 2, rad * 2);
        } else if (b.kind === 'fox_star' && foxBurstImg && foxBurstImg.complete && foxBurstImg.naturalWidth > 0) {
          const foxRad = rad * 1.35;
          ctx.globalAlpha = Math.min(0.82, a * 0.9);
          ctx.rotate((1 - a) * 1.5);
          ctx.drawImage(foxBurstImg, -foxRad, -foxRad, foxRad * 2, foxRad * 2);
        } else {
          ctx.globalAlpha = a * 0.55;
          const pts = b.kind === 'frost_star' ? 6 : 5;
          ctx.rotate((1 - a) * 2.4);
          ctx.strokeStyle = b.color;
          ctx.lineWidth = 3;
          for (let k = 0; k < pts; k++) {
            const ang = (k / pts) * Math.PI * 2;
            ctx.beginPath();
            ctx.moveTo(0, 0);
            ctx.lineTo(Math.cos(ang) * rad, Math.sin(ang) * rad);
            ctx.stroke();
          }
          ctx.strokeStyle = b.accent;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(0, 0, rad * 0.52, 0, Math.PI * 2);
          ctx.stroke();
        }
      }
      ctx.restore();
    }

    // 2. Active Flying Pet Projectiles (Upgraded with Hand-Painted VFX Sprites!)
    const pMeteorImg = this.images.vfx_meteor;
    const pIceImg = this.images.vfx_ice_spear;
    const pRocketImg = this.images.vfx_rocket_thermo;
    const pFoxOrbImg = this.images.vfx_fox_orb;
    for (const p of this.petProjectiles) {
      if (p.delay > 0) continue;
      const ang = Math.atan2(p.y - p.prevY, p.x - p.prevX);
      ctx.save();
      ctx.translate(p.x, p.y);
      if (p.kind === 'phoenix_fireball' && pMeteorImg && pMeteorImg.complete && pMeteorImg.naturalWidth > 0) {
        ctx.rotate(ang - Math.PI * 0.75);
        ctx.drawImage(pMeteorImg, -30, -30, 60, 60);
      } else if (p.kind === 'frost_feather' && pIceImg && pIceImg.complete && pIceImg.naturalWidth > 0) {
        ctx.rotate(ang + Math.PI / 2);
        ctx.drawImage(pIceImg, -24, -24, 48, 48);
      } else if (p.kind === 'titan_shell' && pRocketImg && pRocketImg.complete && pRocketImg.naturalWidth > 0) {
        ctx.rotate(ang + Math.PI / 2);
        ctx.drawImage(pRocketImg, -22, -22, 44, 44);
      } else if (pFoxOrbImg && pFoxOrbImg.complete && pFoxOrbImg.naturalWidth > 0) {
        ctx.rotate(ang);
        ctx.globalCompositeOperation = 'lighter';
        ctx.drawImage(pFoxOrbImg, -42, -24, 58, 48);
      } else {
        ctx.rotate(ang);
        ctx.globalCompositeOperation = 'lighter';
        const glow = ctx.createRadialGradient(0, 0, 2, 0, 0, 15);
        glow.addColorStop(0, '#ffffff');
        glow.addColorStop(0.4, '#fda4af');
        glow.addColorStop(0.8, '#ec4899');
        glow.addColorStop(1, 'rgba(236, 72, 153, 0)');
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(0, 0, 15, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#fef08a';
        ctx.beginPath();
        ctx.moveTo(10, 0);
        ctx.lineTo(-18, -5);
        ctx.lineTo(-10, 0);
        ctx.lineTo(-18, 5);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    }
  }

  private drawHero(ctx: CanvasRenderingContext2D): void {
    const hero = this.getCurrentHero();
    const skin = this.getCurrentSkin();
    const pet = this.getCurrentPet();
    const wep = this.getCurrentWeapon();
    const skinAssetMap: Record<string, AssetKey> = {
      golden_valkyrie: 'skin_valkyrie',
      crimson_reaper: 'skin_reaper',
      cyber_phantom: 'skin_phantom',
      void_emperor: 'skin_voidemperor',
      frost_queen: 'skin_frostqueen',
      frost_aurora: 'skin_frostqueen',
      emerald_viper: 'skin_viper'
    };
    const skinBackKeyMap: Record<string, AssetKey> = {
      golden_valkyrie: 'skin_vanguard_knight_back',
      cyber_phantom: 'skin_phantom_back',
      crimson_reaper: 'skin_reaper_back',
      pyro_inferno_lord: 'skin_pyro_demon_back',
      frost_queen: 'skin_frostqueen_back',
      frost_aurora: 'skin_frost_witch_back',
      emerald_viper: 'skin_void_assassin_back',
      void_emperor: 'skin_voidemperor_back',
      valkyrie_solar: 'skin_valkyrie_fallen_back',
      valkyrie_seraph: 'skin_valkyrie_seraph_back',
      alchemist_plague: 'skin_alchemist_plague_back',
      alchemist_cyberbio: 'skin_alchemist_nuke_back',
      sakura_moon: 'skin_sakura_oni_back',
      sakura_shogun: 'skin_sakura_shogun_back',
      stella_aurora: 'skin_stella_dj_back',
      stella_empress: 'skin_stella_empress_back',
      vanguard_mythic: 'skin_vanguard_mythic_back',
      pyro_mythic: 'skin_pyro_mythic_back',
      frost_mythic: 'skin_frost_mythic_back',
      void_mythic: 'skin_void_mythic_back',
      valkyrie_mythic: 'skin_valkyrie_mythic_back',
      alchemist_mythic: 'skin_alchemist_mythic_back',
      sakura_mythic: 'skin_sakura_mythic_back',
      stella_mythic: 'skin_stella_mythic_back',
      swordlord_epic: 'skin_swordlord_epic_back',
      swordlord_leg: 'skin_swordlord_leg_back',
      swordlord_collector: 'skin_swordlord_mythic_back',
      feitian_epic: 'skin_feitian_epic_back',
      feitian_leg: 'skin_feitian_leg_back',
      feitian_collector: 'skin_feitian_mythic_back',
      wukong_epic: 'skin_wukong_epic_back',
      wukong_leg: 'skin_wukong_leg_back',
      wukong_collector: 'skin_wukong_mythic_back',
      change_epic: 'skin_change_epic_back',
      change_leg: 'skin_change_leg_back',
      change_collector: 'skin_change_mythic_back',
      vanguard_classic: 'skin_vanguard_classic_back',
      pyro_classic: 'skin_pyro_classic_back',
      frost_classic: 'skin_frost_classic_back',
      void_classic: 'skin_void_classic_back',
      valkyrie_classic: 'skin_valkyrie_classic_back',
      alchemist_classic: 'skin_alchemist_classic_back',
      sakura_classic: 'skin_sakura_classic_back',
      stella_classic: 'skin_stella_classic_back',
      swordlord_classic: 'skin_swordlord_classic_back',
      feitian_classic: 'skin_feitian_classic_back',
      wukong_classic: 'skin_wukong_classic_back',
      change_classic: 'skin_change_classic_back',
      vanguard_mythic_red: 'skin_vanguard_mythic_red_back',
      pyro_mythic_red: 'skin_pyro_mythic_red_back',
      frost_mythic_red: 'skin_frost_mythic_red_back',
      void_mythic_red: 'skin_void_mythic_red_back',
      valkyrie_mythic_red: 'skin_valkyrie_mythic_red_back',
      alchemist_mythic_red: 'skin_alchemist_mythic_red_back',
      sakura_mythic_red: 'skin_sakura_mythic_red_back',
      stella_mythic_red: 'skin_stella_mythic_red_back',
      feitian_mythic_red: 'skin_feitian_mythic_red_back',
      change_mythic_red: 'skin_change_mythic_red_back',
      swordlord_mythic_red: 'skin_swordlord_mythic_red_back',
      wukong_mythic_red: 'skin_wukong_mythic_red_back'
    };
    const backKeyMap: Record<string, AssetKey> = {
      vanguard: 'hero_vanguard_back',
      pyro: 'hero_pyro_back',
      frost: 'hero_frost_back',
      void: 'hero_void_back',
      valkyrie: 'hero_valkyrie_back',
      alchemist: 'hero_alchemist_back',
      sakura: 'hero_sakura_back',
      stella: 'hero_stella_back',
      swordlord: 'hero_swordlord_back',
      feitian: 'hero_feitian_back',
      wukong: 'hero_wukong_back',
      change: 'hero_change_back'
    };
    const backKey = skinBackKeyMap[skin.id] || backKeyMap[hero.id] || 'hero_vanguard_back';
    const backImg = this.images[backKey];
    const hasBackSprite = !!(backImg && backImg.complete && backImg.naturalWidth > 0);
    const heroKey: AssetKey =
      hasBackSprite
        ? backKey
        : skinAssetMap[skin.id] ||
          (hero.id === 'pyro'
            ? 'hero_pyro'
            : hero.id === 'frost'
              ? 'hero_frost'
              : hero.id === 'void'
                ? 'hero_void'
                : hero.id === 'valkyrie'
                  ? 'skin_valkyrie'
                  : hero.id === 'alchemist'
                    ? 'skin_viper'
                    : 'hero');
    const img = this.images[heroKey] || this.images.hero;
    const recoil = Math.min(1, this.heroRecoil);
    const recoilY = recoil * 2.2;
    const facingLeft = Math.cos(this.aimAngle) < -0.08;
    // Living breathing + crisp boot-anchored recoil squash-and-stretch (0 deg wallpaper rotation!)
    const breathY = 1 + Math.sin(this.elapsed * 3.2) * 0.014;
    const squashX = 1 + recoil * 0.032;
    const squashY = breathY - recoil * 0.042;
    const weightShiftX = Math.max(-3.5, Math.min(3.5, Math.cos(this.aimAngle) * 4));

    ctx.save();
    ctx.translate(HERO_X, HERO_Y);

    // Soft realistic contact shadow planted directly under hero's boots on the steel command pad!
    ctx.save();
    const shGrad = ctx.createRadialGradient(0, 35, 4, 0, 35, 38);
    shGrad.addColorStop(0, 'rgba(0, 0, 0, 0.72)');
    shGrad.addColorStop(0.65, 'rgba(0, 0, 0, 0.35)');
    shGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = shGrad;
    ctx.beginPath();
    ctx.ellipse(0, 35, 38, 12, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // EMP Jammer visual warning around hero when a Jammer elite is active!
    if (this.zombies.some((z) => z.hp > 0 && z.kind === 'jammer' && z.y > 80)) {
      ctx.save();
      const jPulse = 0.8 + Math.sin(this.elapsed * 18) * 0.2;
      ctx.strokeStyle = `rgba(192, 132, 252, ${0.75 * jPulse})`;
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 4]);
      ctx.beginPath();
      ctx.arc(0, -10, 42 * jPulse, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.font = 'bold 10px sans-serif';
      ctx.fillStyle = '#e879f9';
      ctx.textAlign = 'center';
      ctx.fillText('📡 射速-22%', 0, -56);
      ctx.restore();
    }

    // Only draw procedural silhouette accessories when NOT using a detailed painted back-view sprite
    if (!hasBackSprite) {
      this.drawSkinSilhouette(ctx, skin.id);
    }

    ctx.save();
    ctx.translate(weightShiftX, 38 + recoilY);
    if (hasBackSprite) {
      ctx.scale(squashX, squashY);
    } else {
      ctx.scale(facingLeft ? -squashX : squashX, squashY);
    }
    ctx.translate(0, -38);
    if (skin.cssFilter !== 'none') ctx.filter = skin.cssFilter;
    if (img && img.complete && img.naturalWidth > 0) {
      ctx.drawImage(img, -58, -70, 116, 116);
    }
    ctx.restore();

    // Directional Muzzle Flash Cone bursting along aimAngle (grounds gunfire without rotating hero body!)
    if (this.muzzleFlashTimer > 0) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.translate(0, -12 + recoilY);
      ctx.rotate(this.aimAngle);
      const mCol = skin.tier === 'collector' ? '#fef08a' : wep.color || '#38bdf8';
      const flashLen = wep.id === 'sniper' ? 38 : wep.id === 'shotgun' ? 28 : 24;
      const flashW = wep.id === 'shotgun' ? 16 : 9;
      const fGrad = ctx.createRadialGradient(44, 0, 2, 44 + flashLen * 0.4, 0, flashLen);
      fGrad.addColorStop(0, '#ffffff');
      fGrad.addColorStop(0.4, mCol);
      fGrad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = fGrad;
      ctx.beginPath();
      ctx.moveTo(42, -flashW * 0.45);
      ctx.lineTo(42 + flashLen, 0);
      ctx.lineTo(42, flashW * 0.45);
      ctx.closePath();
      ctx.fill();
      if (wep.id !== 'rifle') {
        ctx.strokeStyle = mCol;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.ellipse(44, 0, 4.5, wep.id === 'shotgun' ? 13 : 8.5, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
    }

    // Symmetrical Left-Side Anime-Mecha Floating Wing Drone (Unlocks at Commander Lv.8!)
    if (this.hasActiveDrone()) {
      const drone = this.getCurrentDrone();
      const droneBob = Math.sin(this.elapsed * 4.4) * 5.5;
      const droneImg = this.images[drone.id as AssetKey];
      // Grounded hovering shadow on the left tactical pad (scales with altitude!)
      ctx.save();
      const shScale = 1 - droneBob * 0.025;
      ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
      ctx.beginPath();
      ctx.ellipse(-96, 26, 22 * shScale, 7 * shScale, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      ctx.save();
      ctx.translate(-96, -12 + droneBob);
      if (droneImg && droneImg.complete && droneImg.naturalWidth > 0) {
        ctx.drawImage(droneImg, -31, -31, 62, 62);
      } else {
        ctx.fillStyle = '#1e293b';
        ctx.strokeStyle = drone.color;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, 0, 14, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();
    }

    // Anime Painted Battle Pet Sprite (Grounded stance for land pets, gentle hover for flyers + casting lunge halo!)
    if (this.hasActivePet()) {
      const isGroundPet = pet.id === 'drone_spark' || pet.id === 'pet_titanbot' || pet.id === 'pet_xuanwu';
      const petBob = isGroundPet ? 0 : Math.cos(this.elapsed * 3.8) * 3.5;
      const castK = this.petCastTimer > 0 ? Math.sin((this.petCastTimer / 0.28) * Math.PI) : 0;
      const castLungeY = -castK * 8;
      const activePetSkin = getEquippedPetSkin(pet.id, this.save.equippedPetSkins);
      const mappedPetSkinKey = activePetSkin ? (activePetSkin.id as AssetKey) : null;
      const petKey: AssetKey = mappedPetSkinKey
        ? mappedPetSkinKey
        : pet.id === 'pet_phoenix'
          ? 'pet_phoenix'
          : pet.id === 'pet_frostowl'
            ? 'pet_frostowl'
            : pet.id === 'pet_titanbot'
              ? 'pet_titanbot'
              : pet.id === 'pet_celestial'
                ? 'pet_celestial'
                : pet.id === 'pet_qinglong'
                  ? 'pet_qinglong'
                  : pet.id === 'pet_xuanwu'
                    ? 'pet_xuanwu'
                    : pet.id === 'pet_mechadragon'
                      ? 'pet_mechadragon'
                      : 'pet_spark';
      const petImg = this.images[petKey];
      // Grounded shadow on the right tactical pad
      ctx.save();
      const pShScale = 1 - petBob * 0.025 + castK * 0.08;
      ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
      ctx.beginPath();
      ctx.ellipse(96, 26, 24 * pShScale, 7.5 * pShScale, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      ctx.save();
      ctx.translate(96, (isGroundPet ? 0 : -12) + petBob + castLungeY);
      if (castK > 0.05) {
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.strokeStyle = this.petCastColor;
        ctx.globalAlpha = castK * 0.85;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(0, -2, 24 + castK * 14, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
      if (petImg && petImg.complete && petImg.naturalWidth > 0) {
        const sc = 1 + castK * 0.08;
        ctx.scale(sc, sc);
        ctx.drawImage(petImg, -30, -32, 60, 60);
      } else {
        ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
        ctx.beginPath();
        ctx.arc(0, 0, 17, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.font = '18px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(pet.icon, 0, 1);
      }
      ctx.restore();
    }

    ctx.restore();

    // Muzzle flash star at exact barrel tip
    if (this.muzzleFlashTimer > 0) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.translate(this.muzzleX, this.muzzleY);
      const grad = ctx.createRadialGradient(0, 0, 2, 0, 0, 28);
      grad.addColorStop(0, 'rgba(255, 255, 230, 1)');
      grad.addColorStop(0.5, 'rgba(255, 200, 60, 0.75)');
      grad.addColorStop(1, 'rgba(255, 120, 0, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(0, 0, 28, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  private drawSkinSilhouette(ctx: CanvasRenderingContext2D, skinId: string): void {
    if (skinId === 'default') return;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const t = this.elapsed;

    if (skinId === 'golden_valkyrie' || skinId.startsWith('valkyrie_')) {
      // Animated Golden Angel Wings + Halo!
      const flap = Math.sin(t * 7) * 0.16;
      for (const side of [-1, 1]) {
        ctx.save();
        ctx.scale(side, 1);
        ctx.rotate(flap);
        ctx.fillStyle = 'rgba(255, 212, 59, 0.42)';
        ctx.strokeStyle = '#fef08a';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(14, -18);
        ctx.quadraticCurveTo(64, -62, 76, -18);
        ctx.quadraticCurveTo(56, -2, 48, 8);
        ctx.quadraticCurveTo(32, -8, 14, -6);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
      ctx.strokeStyle = '#fef08a';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.ellipse(0, -68, 22, 6, 0, 0, Math.PI * 2);
      ctx.stroke();
    } else if (skinId === 'crimson_reaper') {
      // Demon Bat Wings + Rotating Blood Moon Magic Circle!
      const flap = Math.sin(t * 6) * 0.12;
      for (const side of [-1, 1]) {
        ctx.save();
        ctx.scale(side, 1);
        ctx.rotate(flap);
        ctx.fillStyle = 'rgba(225, 29, 72, 0.48)';
        ctx.strokeStyle = '#fb7185';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(12, -16);
        ctx.lineTo(66, -54);
        ctx.lineTo(54, -22);
        ctx.lineTo(72, -12);
        ctx.lineTo(42, 6);
        ctx.lineTo(14, -4);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
      ctx.save();
      ctx.translate(0, 32);
      ctx.rotate(t * 1.6);
      ctx.strokeStyle = 'rgba(255, 46, 76, 0.72)';
      ctx.lineWidth = 1.8;
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI) / 3;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * 44, Math.sin(a) * 18);
        ctx.lineTo(Math.cos(a + 2.1) * 44, Math.sin(a + 2.1) * 18);
        ctx.stroke();
      }
      ctx.restore();
    } else if (skinId === 'cyber_phantom') {
      // Dual PROJECT Shoulder Holo-Cannons!
      for (const side of [-1, 1]) {
        ctx.fillStyle = 'rgba(192, 132, 252, 0.4)';
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.roundRect(side * 36 - 8, -44 + Math.sin(t * 8 + side) * 3, 16, 28, 4);
        ctx.fill();
        ctx.stroke();
      }
    } else if (skinId === 'void_emperor') {
      // Spinning Cosmic Star Ring + 4 Orbiting Dark-Star Orbs!
      ctx.strokeStyle = 'rgba(168, 85, 247, 0.78)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, -18, 52, 0, Math.PI * 2);
      ctx.stroke();
      for (let i = 0; i < 4; i++) {
        const a = t * 2.8 + (i * Math.PI) / 2;
        const ox = Math.cos(a) * 52;
        const oy = -18 + Math.sin(a) * 52;
        ctx.fillStyle = i % 2 === 0 ? '#ffd43b' : '#e879f9';
        ctx.beginPath();
        ctx.arc(ox, oy, 6, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (skinId === 'frost_queen') {
      // 6-Blade Rotating Crystal Snowflake Wings!
      ctx.save();
      ctx.translate(0, -18);
      ctx.rotate(t * 1.1);
      ctx.fillStyle = 'rgba(125, 211, 252, 0.36)';
      ctx.strokeStyle = '#e0f2fe';
      ctx.lineWidth = 2;
      for (let i = 0; i < 6; i++) {
        ctx.rotate(Math.PI / 3);
        ctx.beginPath();
        ctx.moveTo(0, -14);
        ctx.lineTo(10, -34);
        ctx.lineTo(0, -56);
        ctx.lineTo(-10, -34);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();
    } else if (skinId === 'emerald_viper' || skinId.startsWith('alchemist_')) {
      // Dual Glowing Bio-Acid Booster Tanks!
      for (const side of [-1, 1]) {
        ctx.fillStyle = 'rgba(74, 222, 128, 0.48)';
        ctx.strokeStyle = '#86efac';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.roundRect(side * 28 - 7, -34, 14, 34, 6);
        ctx.fill();
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  private drawBullet(ctx: CanvasRenderingContext2D, b: Bullet): void {
    ctx.save();
    ctx.translate(b.x, b.y);
    ctx.rotate(b.angle);

    if (b.kind === 'normal') {
      ctx.globalCompositeOperation = 'lighter';
      const skin = this.getCurrentSkin();
      if (skin.id === 'crimson_reaper') {
        // Blood Moon Crescent Slash Wave!
        ctx.strokeStyle = '#ff2e4c';
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.arc(-4, 0, 14, -1.1, 1.1);
        ctx.stroke();
        ctx.strokeStyle = '#ffe4e6';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(-3, 0, 13, -0.85, 0.85);
        ctx.stroke();
      } else if (skin.id === 'emerald_viper' || skin.id.startsWith('alchemist_')) {
        // Spinning Bio-Shuriken!
        ctx.rotate(this.elapsed * 20);
        ctx.fillStyle = '#4ade80';
        ctx.beginPath();
        for (let k = 0; k < 4; k++) {
          ctx.rotate(Math.PI / 2);
          ctx.moveTo(0, 0);
          ctx.lineTo(13, 3);
          ctx.lineTo(4, -3);
        }
        ctx.fill();
      } else if (skin.id === 'frost_queen' || skin.id === 'void_emperor') {
        // Sharp Crystal / Void Star Spear!
        ctx.fillStyle = skin.id === 'frost_queen' ? '#7dd3fc' : '#c084fc';
        ctx.beginPath();
        ctx.moveTo(16, 0);
        ctx.lineTo(-4, 7);
        ctx.lineTo(-16, 0);
        ctx.lineTo(-4, -7);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.moveTo(12, 0);
        ctx.lineTo(-2, 3);
        ctx.lineTo(-10, 0);
        ctx.lineTo(-2, -3);
        ctx.closePath();
        ctx.fill();
      } else if (this.save.selectedHero === 'swordlord') {
        // Qinglian Flying Sword Energy Blade!
        ctx.fillStyle = '#38bdf8';
        ctx.beginPath();
        ctx.moveTo(22, 0);
        ctx.lineTo(-4, 5.5);
        ctx.lineTo(-16, 0);
        ctx.lineTo(-4, -5.5);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#fef08a';
        ctx.fillRect(-10, -7, 3, 14);
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.moveTo(18, 0);
        ctx.lineTo(-4, 2);
        ctx.lineTo(-12, 0);
        ctx.lineTo(-4, -2);
        ctx.closePath();
        ctx.fill();
      } else {
        const wepId = this.save.equippedWeapon;
        const isCollector = skin.tier === 'collector';
        const outerCol = b.incendiary
          ? '#ff5500'
          : isCollector
            ? '#facc15'
            : b.weaponColor || (skin.id !== 'default' ? skin.bulletColor : '#38bdf8');
        const tailLen = wepId === 'sniper' ? -44 : wepId === 'gatling' ? -30 : wepId === 'shotgun' ? -18 : -26;
        const grad = ctx.createLinearGradient(tailLen, 0, 12, 0);
        grad.addColorStop(0, 'rgba(0,0,0,0)');
        grad.addColorStop(0.55, outerCol);
        grad.addColorStop(1, '#ffffff');
        ctx.strokeStyle = grad;
        ctx.lineWidth = b.incendiary ? 9 : wepId === 'sniper' ? 8.5 : wepId === 'shotgun' ? 6 : 7;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(tailLen, 0);
        ctx.lineTo(11, 0);
        ctx.stroke();

        ctx.strokeStyle = isCollector ? '#fef9c3' : '#ffffff';
        ctx.lineWidth = wepId === 'sniper' ? 3.5 : 2.8;
        ctx.beginPath();
        ctx.moveTo(tailLen * 0.55, 0);
        ctx.lineTo(11, 0);
        ctx.stroke();
      }
    } else if (b.kind === 'split') {
      ctx.globalCompositeOperation = 'lighter';
      ctx.rotate(this.elapsed * 18);
      ctx.fillStyle = '#ff9f1c';
      ctx.beginPath();
      ctx.moveTo(11, 0);
      ctx.lineTo(0, 6);
      ctx.lineTo(-11, 0);
      ctx.lineTo(0, -6);
      ctx.closePath();
      ctx.fill();
    } else if (b.kind === 'thermo') {
      const rocketImg = this.images.vfx_rocket_thermo;
      if (rocketImg && rocketImg.complete && rocketImg.naturalWidth > 0) {
        ctx.rotate(Math.PI / 2);
        ctx.drawImage(rocketImg, -24, -24, 48, 48);
      } else {
        ctx.fillStyle = '#dc2626';
        ctx.strokeStyle = '#141824';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.roundRect(-14, -7, 26, 14, 6);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#ffd43b';
        ctx.beginPath();
        ctx.moveTo(12, -7);
        ctx.lineTo(22, 0);
        ctx.lineTo(12, 7);
        ctx.closePath();
        ctx.fill();
      }
    } else if (b.kind === 'cryo') {
      const iceImg = this.images.vfx_ice_spear;
      if (iceImg && iceImg.complete && iceImg.naturalWidth > 0) {
        ctx.rotate(Math.PI / 2);
        ctx.drawImage(iceImg, -25, -25, 50, 50);
      } else {
        ctx.globalCompositeOperation = 'lighter';
        ctx.fillStyle = '#7dd3fc';
        ctx.beginPath();
        ctx.moveTo(22, 0);
        ctx.lineTo(-10, 10);
        ctx.lineTo(-16, 0);
        ctx.lineTo(-10, -10);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.moveTo(18, 0);
        ctx.lineTo(-6, 4);
        ctx.lineTo(-6, -4);
        ctx.closePath();
        ctx.fill();
      }
    } else if (b.kind === 'acid') {
      const isMortar = b.radius >= 16;
      ctx.fillStyle = isMortar ? '#ff3b5c' : '#a3e635';
      ctx.strokeStyle = isMortar ? '#fef08a' : '#365314';
      ctx.lineWidth = isMortar ? 3 : 2;
      ctx.beginPath();
      ctx.arc(0, 0, isMortar ? 14 : 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    ctx.restore();
  }

  private drawLasersAndLightning(ctx: CanvasRenderingContext2D): void {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';

    for (const l of this.lasers) {
      const a = l.life / l.maxLife;
      ctx.strokeStyle = `rgba(56, 189, 248, ${0.75 * a})`;
      ctx.lineWidth = l.width * (0.7 + a * 0.5);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(l.x1, l.y1);
      ctx.lineTo(l.x2, l.y2);
      ctx.stroke();

      ctx.strokeStyle = `rgba(255, 255, 255, ${a})`;
      ctx.lineWidth = l.width * 0.35;
      ctx.beginPath();
      ctx.moveTo(l.x1, l.y1);
      ctx.lineTo(l.x2, l.y2);
      ctx.stroke();
    }

    for (const bolt of this.lightnings) {
      const a = bolt.life / bolt.maxLife;
      ctx.strokeStyle = bolt.color;
      ctx.globalAlpha = a * 0.85;
      ctx.lineWidth = 9;
      ctx.lineCap = 'round';
      ctx.beginPath();
      bolt.segments.forEach((s) => {
        ctx.moveTo(s.x1, s.y1);
        ctx.lineTo(s.x2, s.y2);
      });
      ctx.stroke();

      ctx.strokeStyle = '#ffffff';
      ctx.globalAlpha = a;
      ctx.lineWidth = 3;
      ctx.stroke();

      const lRing = this.images.vfx_lightning_ring;
      const tip = bolt.segments[bolt.segments.length - 1];
      if (tip && lRing && lRing.complete && lRing.naturalWidth > 0) {
        const rSz = 62 + (1 - a) * 28;
        ctx.save();
        ctx.translate(tip.x2, tip.y2);
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = a * 0.72;
        ctx.rotate((1 - a) * 1.6);
        ctx.drawImage(lRing, -rSz / 2, -rSz / 2, rSz, rSz);
        ctx.restore();
      }
    }

    ctx.restore();
  }

  private drawParticles(ctx: CanvasRenderingContext2D): void {
    for (const p of this.particles) {
      const ratio = p.life / p.maxLife;
      ctx.save();
      if (p.additive) ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = ratio * p.alpha;

      if (p.kind === 'ring') {
        ctx.strokeStyle = p.color;
        ctx.lineWidth = 4 * ratio + 1;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.stroke();
      } else if (p.kind === 'star') {
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot || 0);
        ctx.fillStyle = p.color;
        const s = p.size * (0.6 + (1 - ratio) * 0.7);
        ctx.fillRect(-s / 2, -2.5, s, 5);
        ctx.fillRect(-2.5, -s / 2, 5, s);
      } else if (p.kind === 'shell') {
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot || 0);
        ctx.fillStyle = p.color;
        ctx.fillRect(-3, -1.5, 6, 3);
      } else if (p.kind === 'frost') {
        ctx.translate(p.x, p.y);
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.moveTo(0, -p.size);
        ctx.lineTo(p.size * 0.7, 0);
        ctx.lineTo(0, p.size);
        ctx.lineTo(-p.size * 0.7, 0);
        ctx.closePath();
        ctx.fill();
      } else {
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * (p.kind === 'smoke' ? 1.5 - ratio * 0.5 : ratio), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  private emitHud(): void {
    const boss = this.zombies.find((z) => z.isBoss);
    const cdMap: Record<string, { cur: number; max: number }> = {
      skill_thermobaric: { cur: this.thermoTimer, max: this.thermoMaxCd },
      skill_cryo: { cur: this.cryoTimer, max: this.cryoMaxCd },
      skill_lightning: { cur: this.lightningTimer, max: this.lightningMaxCd },
      skill_truck: { cur: this.truckTimer, max: this.truckMaxCd },
      skill_tornado: { cur: this.tornadoTimer, max: this.tornadoMaxCd },
      skill_beam: { cur: this.beamTimer, max: this.beamMaxCd },
      skill_orbital: { cur: this.orbitalTimer, max: this.orbitalMaxCd },
      skill_mines: { cur: this.mineTimer, max: this.mineMaxCd },
      skill_sawblade: { cur: this.sawTimer, max: this.sawMaxCd },
      skill_blackhole: { cur: this.bhTimer, max: this.bhMaxCd },
      skill_meteor: { cur: this.meteorTimer, max: this.meteorMaxCd },
      skill_chainblade: { cur: this.chainTimer, max: this.chainMaxCd }
    };

    const activeSkills = UPGRADE_POOL.filter((u) => (this.upgrades[u.id] || 0) > 0).map((u) => {
      const cd = cdMap[u.id];
      return {
        id: u.id,
        icon: u.icon,
        name: u.name,
        level: this.upgrades[u.id],
        cooldownRatio: cd ? Math.max(0, Math.min(1, 1 - cd.cur / cd.max)) : undefined
      };
    });

    const activeSynergies = this.getActiveSynergies();

    this.callbacks.onHudUpdate({
      state: this.state,
      wallHp: Math.ceil(this.wallHp),
      wallMaxHp: this.wallMaxHp,
      xp: this.xp,
      xpToNext: this.xpToNext,
      level: this.level,
      wave: this.wave,
      waveTimeLeft: Math.max(0, Math.ceil(this.waveTimer)),
      score: this.score,
      goldEarned: this.goldEarned,
      creditsEarned: this.creditsEarned,
      kills: this.kills,
      combo: this.combo,
      speedMultiplier: this.speedMultiplier,
      airstrikeCharge: Math.floor(this.airstrikeCharge),
      airstrikeFreeLeft: this.airstrikeFreeLeft,
      airstrikeCost: this.getNextAirstrikeCost(),
      airstrikeCdLeft: Math.ceil(this.airstrikeCd),
      empShieldRatio:
        this.empShieldCd <= 0
          ? 1
          : Math.max(0, 1 - this.empShieldCd / (this.empShieldMaxCd * this.getCooldownFactor())),
      wallInvuln: this.wallInvulnTimer > 0,
      boss: boss
        ? {
            name: boss.bossName || 'BOSS',
            hp: Math.max(0, Math.ceil(boss.hp)),
            maxHp: boss.maxHp,
            phase: boss.hp < boss.maxHp * 0.5 ? 2 : 1,
            traits: [
              ...(boss.shieldHp && boss.shieldHp > 0 ? ['🛡️ 能量盾'] : []),
              ...(boss.bossSkill === 'laser_beam' ? ['☄️ 蓄力激光'] : []),
              ...(boss.bossSkill === 'portal_summon' ? ['🌀 虚空召唤'] : []),
              ...(boss.bossSkill === 'hazard_zone' ? ['☣️ 污染领域'] : []),
              ...(boss.bossSkill === 'rage_dash' ? ['🔥 狂暴冲锋'] : [])
            ]
          }
        : null,
      activeSkills,
      activeSynergies,
      bannerText: this.bannerText
    });
  }

  public getActiveSynergies(): { icon: string; name: string }[] {
    const activeSynergies: { icon: string; name: string }[] = [];
    if ((this.upgrades.skill_thermobaric || 0) > 0 && (this.upgrades.gun_volley || 0) > 0) {
      activeSynergies.push({ icon: '🔥', name: '火焰子弹' });
    }
    if ((this.upgrades.skill_cryo || 0) > 0 && (this.upgrades.skill_lightning || 0) > 0) {
      activeSynergies.push({ icon: '⚡❄️', name: '超导冰雷' });
    }
    if ((this.upgrades.skill_truck || 0) >= 3) {
      activeSynergies.push({ icon: '🚛', name: '双重装甲车' });
    }
    if ((this.upgrades.skill_orbital || 0) > 0 && (this.upgrades.skill_lightning || 0) > 0) {
      activeSynergies.push({ icon: '🛰️⚡', name: '天基雷暴' });
    }
    if ((this.upgrades.skill_mines || 0) > 0 && (this.upgrades.skill_thermobaric || 0) > 0) {
      activeSynergies.push({ icon: '💣🔥', name: '烈焰雷区' });
    }
    if ((this.upgrades.skill_tornado || 0) > 0 && (this.upgrades.skill_thermobaric || 0) > 0) {
      activeSynergies.push({ icon: '🌪️🔥', name: '烈焰风暴' });
    }
    if ((this.upgrades.skill_beam || 0) > 0 && (this.upgrades.skill_cryo || 0) > 0) {
      activeSynergies.push({ icon: '☄️❄️', name: '极寒射线' });
    }
    if ((this.upgrades.skill_sawblade || 0) > 0 && (this.upgrades.skill_thermobaric || 0) > 0) {
      activeSynergies.push({ icon: '🌀🔥', name: '烈焰电锯' });
    }
    if ((this.upgrades.skill_blackhole || 0) > 0 && (this.upgrades.skill_lightning || 0) > 0) {
      activeSynergies.push({ icon: '🌌⚡', name: '虚空雷暴' });
    }
    if ((this.upgrades.skill_meteor || 0) > 0 && (this.upgrades.skill_blackhole || 0) > 0) {
      activeSynergies.push({ icon: '☄️🌌', name: '灭世陨星' });
    }
    if ((this.upgrades.skill_chainblade || 0) > 0 && (this.upgrades.skill_cryo || 0) > 0) {
      activeSynergies.push({ icon: '⚡❄️', name: '极光瞬刃' });
    }
    if ((this.upgrades.skill_beam || 0) > 0 && (this.upgrades.skill_orbital || 0) > 0) {
      activeSynergies.push({ icon: '☄️🛰️', name: '歼星轨道炮' });
    }
    if ((this.upgrades.skill_truck || 0) > 0 && (this.upgrades.skill_mines || 0) > 0) {
      activeSynergies.push({ icon: '🚛💣', name: '爆破战车' });
    }
    return activeSynergies;
  }

  public destroy(): void {
    cancelAnimationFrame(this.rafId);
    if (typeof window !== 'undefined' && typeof this.canvas.removeEventListener === 'function') {
      window.removeEventListener('keydown', this.boundKeyDown);
      this.canvas.removeEventListener('pointerdown', this.boundPointerDown);
      window.removeEventListener('pointermove', this.boundPointerMove);
      window.removeEventListener('pointerup', this.boundPointerUp);
      window.removeEventListener('pointercancel', this.boundPointerUp);
    }
  }
}
