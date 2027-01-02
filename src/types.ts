export type GameState = 'menu' | 'playing' | 'levelup' | 'paused' | 'gameover';

export type ZombieKind =
  | 'walker'
  | 'runner'
  | 'bucket'
  | 'boomer'
  | 'spitter'
  | 'shieldbearer'
  | 'healer'
  | 'assassin'
  | 'juggernaut'
  | 'frostling'
  | 'necro'
  | 'splitter'
  | 'stalker'
  | 'acidbug'
  | 'bannerman'
  | 'reflector'
  | 'jammer'
  | 'bat'
  | 'drone_enemy'
  | 'wyvern'
  | 'boss_tyrant'
  | 'boss_butcher';

export type UpgradeRarity = 'common' | 'rare' | 'epic' | 'legendary' | 'mythic';

export type HeroId =
  | 'vanguard'
  | 'pyro'
  | 'frost'
  | 'void'
  | 'valkyrie'
  | 'alchemist'
  | 'sakura'
  | 'stella'
  | 'swordlord'
  | 'feitian'
  | 'wukong'
  | 'change';
export type WeaponId = 'rifle' | 'shotgun' | 'gatling' | 'sniper';
export type DroneId =
  | 'drone_pulse'
  | 'drone_missile'
  | 'drone_frost'
  | 'drone_rail'
  | 'drone_suzaku'
  | 'drone_taiji'
  | 'drone_thunder'
  | 'drone_aegis';
export type DroneChipId = 'hunter' | 'swarm' | 'guardian';
export type PetGearSlotId = 'collar' | 'core' | 'wing';
export type StageId = string;
export type GameMode = 'campaign' | 'endless' | 'daily' | 'bossrush';
export type DifficultyId = 'normal' | 'hard' | 'nightmare';

export interface TalentDef {
  id: string;
  branch: 'offense' | 'control' | 'fortress';
  name: string;
  icon: string;
  maxLevel: number;
  desc: (lv: number) => string;
}

export interface DailyQuestState {
  date: string;
  kills: number;
  runs: number;
  upgrades: number;
  draws: number;
  claimed: string[];
}

export interface RelicDef {
  id: string;
  name: string;
  icon: string;
  clue: string;
  effectDesc: string;
  isUnlocked: (save: SaveData) => boolean;
}

export interface DailyModifier {
  id: string;
  name: string;
  desc: string;
  zombieHpMult: number;
  zombieSpdMult: number;
  cdMult: number;
  critBonus: number;
  startBonusSkills: number;
  creditMult: number;
}

export interface HeroDef {
  id: HeroId;
  name: string;
  title: string;
  icon: string;
  sprite: string;
  startSkill: string;
  passiveDesc: string;
  tintHex: number;
  ringColor: number;
  unlockCost: number;
  unlockStageIndex: number; // 0 = free, 1 = clear stage 1, etc.
  unlockCmdLv: number;
}

export interface StageDef {
  id: StageId;
  index: number;
  name: string;
  subtitle: string;
  icon: string;
  skyColor: number;
  fogColor: number;
  groundColor: number;
  roadTint: number;
  hpMult: number;
  spawnRateMult: number;
  creditMult: number;
  firstClearReward: number;
}

export type GemStatType =
  | 'gunDmg'
  | 'critRate'
  | 'cooldown'
  | 'bossDmg'
  | 'wallKillHeal'
  | 'startPierce'
  | 'wallArmor'
  | 'armorBreak'
  | 'trueSight';

export interface GemItem {
  uid: string;
  name: string;
  rarity: UpgradeRarity;
  stat: GemStatType;
  value: number;
  desc: string;
  stars?: number;
}

export interface UpgradeDef {
  id: string;
  name: string;
  category: 'gun' | 'skill' | 'wall';
  rarity: UpgradeRarity;
  icon: string;
  maxLevel: number;
  desc: (nextLevel: number) => string;
}

export type MetaUpgradeId = 'wallHp' | 'gunDmg' | 'crit' | 'cooldown' | 'wallArmor' | 'greed';

export interface MetaUpgradeDef {
  id: MetaUpgradeId;
  name: string;
  icon: string;
  desc: string;
  maxLevel: number;
  baseCost: number;
  costStep: number;
}

export interface LeaderboardEntry {
  score: number;
  wave: number;
  kills: number;
  level: number;
  date: string;
}

export interface BountyDef {
  id: string;
  title: string;
  desc: string;
  reward: number;
  check: (save: SaveData) => { cur: number; target: number };
}

export interface BattlePassTier {
  tier: number;
  xpRequired: number;
  label: string;
  gold?: number;
  diamonds?: number;
  gemRarity?: UpgradeRarity;
}

export type GearSlotId = 'weapon' | 'helmet' | 'armor' | 'gloves' | 'boots' | 'core';

export interface GearDef {
  id: GearSlotId;
  name: string;
  icon: string;
  statLabel: (lv: number) => string;
}

export interface LoginRewardDef {
  day: number;
  icon: string;
  label: string;
  gold?: number;
  diamonds?: number;
  smeltFire?: number;
  passXp?: number;
  gemRarity?: UpgradeRarity;
}

export type EnchantKind = 'fire' | 'frost' | 'thunder' | 'vamp' | 'execute' | 'crit';

export interface GearEnchant {
  kind: EnchantKind;
  rarity: 'rare' | 'epic' | 'legendary';
  name: string;
  icon: string;
  value: number;
  desc: string;
}

export interface HeroSkinDef {
  id: string;
  heroId: HeroId;
  name: string;
  icon: string;
  tier?: 'classic' | 'epic' | 'legendary' | 'mythic' | 'collector';
  unlockCmdLv?: number;
  fullPoster?: string;
  sprite?: string;
  battleBackSprite?: string;
  cost: number;
  bonusDesc: string;
  cssFilter: string;
  haloColor: string;
  bulletColor: string;
  dmgBonus: number;
  critBonus: number;
  cdBonus: number;
  wallBonus: number;
}

export interface WeaponDef {
  id: WeaponId;
  name: string;
  icon: string;
  costGold: number;
  costDiamonds: number;
  unlockCmdLv: number;
  tag: string;
  desc: string;
  fireRateMult: number;
  dmgMult: number;
  pellets: number;
  spread: number;
  pierceBonus: number;
  critBonus: number;
  knockback: number;
  color: string;
  recommendedHero: HeroId;
}

export interface PetSkinDef {
  id: string;
  petId: string;
  name: string;
  icon: string;
  tier?: 'classic' | 'epic' | 'legendary' | 'mythic' | 'collector';
  fullPoster?: string;
  sprite: string;
  cost: number;
  unlockCmdLv?: number;
  bonusDesc: string;
  petDmgBonus?: number;
  dmgBonus: number;
  critBonus: number;
  ringColor: string;
}

export interface PetGearDef {
  id: PetGearSlotId;
  name: string;
  icon: string;
  statLabel: (lv: number) => string;
}

export interface PetTalentDef {
  id: string;
  name: string;
  icon: string;
  maxLevel: number;
  baseCost: number;
  costStep: number;
  desc: (lv: number) => string;
}

export interface DroneDef {
  id: DroneId;
  name: string;
  icon: string;
  color: string;
  costGold: number;
  costDiamonds: number;
  unlockCmdLv: number;
  skillName: string;
  skillDesc: string;
  bonusDesc: string;
  dmgBonus: number;
  cdBonus: number;
}

export interface PetDef {
  id: string;
  name: string;
  icon: string;
  sprite?: string;
  cost: number;
  unlockCmdLv?: number;
  color: string;
  skillName: string;
  skillDesc: string;
  bonusDesc: string;
  dmgBonus: number;
  critBonus: number;
}

export interface SaveData {
  schemaVersion: number;
  updatedAt: number;
  commanderLevel: number;
  commanderXp: number;
  gold: number;
  credits: number;
  gachaPity: number;
  smeltCharge: number;
  lastPatrolTime: number;
  passXp: number;
  claimedPassTiers: number[];
  loginDaysClaimed: number;
  monthlyLoginDay: number;
  gear: Record<GearSlotId, number>;
  gearEnchants: Partial<Record<GearSlotId, GearEnchant>>;
  skillMastery: Record<string, number>;
  unlockedSkins: string[];
  equippedSkin: string;
  equippedSkinsByHero: Record<HeroId, string>;
  unlockedPets: string[];
  equippedPet: string;
  petLevels: Record<string, number>;
  unlockedPetSkins?: string[];
  equippedPetSkins?: Record<string, string>;
  petGear: Record<PetGearSlotId, number>;
  petGearEnchants: Partial<Record<PetGearSlotId, GearEnchant>>;
  petTalents: Record<string, number>;
  unlockedWeapons: WeaponId[];
  equippedWeapon: WeaponId;
  unlockedDrones: DroneId[];
  equippedDrone: DroneId | 'none';
  droneLevels: Record<string, number>;
  droneChip?: DroneChipId;
  sweepDate?: string;
  sweepLeft: number;
  monthlyCardExpiry?: number;
  monthlyCardLastClaim?: string;
  defeatedBosses: string[];
  bestScore: number;
  bestWave: number;
  totalKills: number;
  selectedMode: GameMode;
  selectedDifficulty: DifficultyId;
  selectedHero: HeroId;
  selectedAlly?: HeroId | 'none';
  selectedStage: StageId;
  unlockedHeroes: HeroId[];
  clearedStages: Record<string, number>; // stageKey -> best stars (1..3)
  talents: Record<string, number>;
  dailyQuests: DailyQuestState;
  bestBossDamage: number;
  gems: GemItem[];
  equippedGemIds: string[];
  lockedGemIds: string[];
  claimedBounties: string[];
  lastDailyDate?: string;
  freeGemDrawDate?: string;
  doubleClaimDate?: string;
  doubleClaimLeft: number;
  marketDate?: string;
  marketBought: string[];
  claimedPacks: string[];
  redeemedCodes: string[];
  onboardingDone?: boolean;
  meta: Record<MetaUpgradeId, number>;
  leaderboard: LeaderboardEntry[];
  settings: {
    bgm: boolean;
    sfx: boolean;
    bloom: boolean;
    autoAim: boolean;
    autoAirstrike?: boolean;
    autoPick?: boolean;
  };
}

export interface HudSnapshot {
  state: GameState;
  wallHp: number;
  wallMaxHp: number;
  xp: number;
  xpToNext: number;
  level: number;
  wave: number;
  waveTimeLeft: number;
  score: number;
  goldEarned: number;
  creditsEarned: number;
  kills: number;
  combo: number;
  speedMultiplier: 1 | 2 | 10 | 20 | 50;
  airstrikeCharge: number; // 0..100
  airstrikeFreeLeft: number; // Free airstrike charges remaining this run (1 free per run, then escalating gold)
  airstrikeCost: number; // Current paid gold cost for next airstrike
  airstrikeCdLeft: number; // Independent cooldown seconds remaining (0 = ready)
  empShieldRatio: number; // 0..1 (1 = ready)
  wallInvuln: boolean;
  boss: {
    name: string;
    hp: number;
    maxHp: number;
    phase: number;
    traits?: string[];
  } | null;
  activeSkills: {
    id: string;
    icon: string;
    name: string;
    level: number;
    cooldownRatio?: number;
  }[];
  activeSynergies: { icon: string; name: string }[];
  bannerText: string | null;
}

export interface FloatingDamage {
  id: number;
  x: number;
  y: number;
  text: string;
  color: string;
  scale: number;
  life: number;
  maxLife: number;
}
