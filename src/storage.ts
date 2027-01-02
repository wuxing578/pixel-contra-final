import {
  clampGemValue,
  DRONE_MAX_LEVEL,
  DRONES,
  formatGemDesc,
  GEAR_MAX_LEVEL,
  META_UPGRADES,
  PET_GEAR_MAX_LEVEL,
  PET_MAX_LEVEL,
  SKILL_MASTERY_MAX
} from './constants';
import { platformStorageGet, platformStorageSet } from './platform';
import type {
  DailyQuestState,
  DifficultyId,
  DroneId,
  GearSlotId,
  GemItem,
  GemStatType,
  LeaderboardEntry,
  MetaUpgradeId,
  PetGearSlotId,
  SaveData,
  UpgradeRarity,
  WeaponId
} from './types';

function createFreshDailyQuests(): DailyQuestState {
  return {
    date: new Date().toISOString().slice(0, 10),
    kills: 0,
    runs: 0,
    upgrades: 0,
    draws: 0,
    claimed: []
  };
}

const STORAGE_KEY = 'bangbang_zombie_3d_save_v2';
const ACCOUNTS_KEY = 'bangbang_accounts_v1';
const ACTIVE_ACCOUNT_KEY = 'bangbang_active_account_v1';

export interface LocalAccount {
  id: string;
  uid: number;
  username: string;
  password: string;
  nickname: string;
  createdAt: string;
}

export function listAccounts(): LocalAccount[] {
  try {
    const raw = localStorage.getItem(ACCOUNTS_KEY);
    const arr = raw ? (JSON.parse(raw) as LocalAccount[]) : [];
    if (Array.isArray(arr) && arr.length > 0) return arr;
  } catch {
    // ignore
  }
  const guest: LocalAccount = {
    id: 'guest_default',
    uid: 10001,
    username: 'guest',
    password: '',
    nickname: '防线指挥官',
    createdAt: new Date().toISOString().slice(0, 10)
  };
  try {
    localStorage.setItem(ACCOUNTS_KEY, JSON.stringify([guest]));
    localStorage.setItem(ACTIVE_ACCOUNT_KEY, guest.id);
  } catch {
    // ignore
  }
  return [guest];
}

export function getActiveAccount(): LocalAccount {
  const list = listAccounts();
  const activeId = localStorage.getItem(ACTIVE_ACCOUNT_KEY) || list[0].id;
  return list.find((a) => a.id === activeId) || list[0];
}

export function setActiveAccount(accountId: string): LocalAccount {
  const list = listAccounts();
  const found = list.find((a) => a.id === accountId) || list[0];
  try {
    localStorage.setItem(ACTIVE_ACCOUNT_KEY, found.id);
  } catch {
    // ignore
  }
  return found;
}

export function registerLocalAccount(
  username: string,
  password: string,
  nickname: string
): { ok: true; account: LocalAccount } | { ok: false; error: string } {
  const cleanUser = username.trim().toLowerCase();
  if (cleanUser.length < 3) return { ok: false, error: '账号名至少需要 3 个字符' };
  const list = listAccounts();
  if (list.some((a) => a.username === cleanUser)) return { ok: false, error: '该账号名已存在，请直接登录或换一个' };
  const maxUid = list.reduce((m, a) => Math.max(m, a.uid || 10000), 10000);
  const acc: LocalAccount = {
    id: `acc_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    uid: maxUid + 1,
    username: cleanUser,
    password: password.trim(),
    nickname: nickname.trim() || `指挥官${maxUid + 1}`,
    createdAt: new Date().toISOString().slice(0, 10)
  };
  list.push(acc);
  try {
    localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(list));
    localStorage.setItem(ACTIVE_ACCOUNT_KEY, acc.id);
  } catch {
    // ignore
  }
  return { ok: true, account: acc };
}

export function loginLocalAccount(
  username: string,
  password: string
): { ok: true; account: LocalAccount } | { ok: false; error: string } {
  const cleanUser = username.trim().toLowerCase();
  const list = listAccounts();
  const found = list.find((a) => a.username === cleanUser);
  if (!found) return { ok: false, error: '未找到该本地账号，请先注册' };
  if (found.password && found.password !== password.trim()) return { ok: false, error: '密码不正确' };
  setActiveAccount(found.id);
  return { ok: true, account: found };
}

export function updateAccountNickname(accountId: string, nickname: string): void {
  const list = listAccounts();
  const target = list.find((a) => a.id === accountId);
  if (!target) return;
  target.nickname = nickname.trim().slice(0, 12) || target.nickname;
  try {
    localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(list));
  } catch {
    // ignore
  }
}

function getSaveStorageKey(): string {
  const acc = getActiveAccount();
  return acc.id === 'guest_default' ? STORAGE_KEY : `${STORAGE_KEY}_${acc.id}`;
}

const DEFAULT_META: Record<MetaUpgradeId, number> = {
  wallHp: 0,
  gunDmg: 0,
  crit: 0,
  cooldown: 0,
  wallArmor: 0,
  greed: 0
};

const DEFAULT_GEAR: Record<GearSlotId, number> = {
  weapon: 1,
  helmet: 1,
  armor: 1,
  gloves: 1,
  boots: 1,
  core: 1
};

const DEFAULT_PET_GEAR: Record<PetGearSlotId, number> = {
  collar: 1,
  core: 1,
  wing: 1
};

export const COMMANDER_MAX_LEVEL = 50;

export function getCommanderXpNeeded(lv: number): number {
  return Math.round(240 + lv * 110 + lv * lv * 12);
}

export function addCommanderXp(
  data: SaveData,
  xpGain: number
): { leveledUp: number; bonusGold: number; bonusDia: number } {
  let leveledUp = 0;
  let bonusGold = 0;
  let bonusDia = 0;
  if (!data.commanderLevel || data.commanderLevel < 1) data.commanderLevel = 1;
  if (!data.commanderXp || data.commanderXp < 0) data.commanderXp = 0;
  if (data.commanderLevel >= COMMANDER_MAX_LEVEL) return { leveledUp, bonusGold, bonusDia };

  data.commanderXp += Math.max(0, Math.round(xpGain));
  while (data.commanderLevel < COMMANDER_MAX_LEVEL) {
    const need = getCommanderXpNeeded(data.commanderLevel);
    if (data.commanderXp < need) break;
    data.commanderXp -= need;
    data.commanderLevel++;
    leveledUp++;
    bonusGold += 400 + data.commanderLevel * 60;
    bonusDia += 15 + Math.floor(data.commanderLevel / 5) * 5;
  }
  if (leveledUp > 0) {
    data.gold += bonusGold;
    data.credits += bonusDia;
  }
  return { leveledUp, bonusGold, bonusDia };
}

export function createDefaultSave(): SaveData {
  return {
    schemaVersion: 3,
    updatedAt: Date.now(),
    commanderLevel: 1,
    commanderXp: 0,
    gold: 600,
    credits: 150, // Starter diamonds so player can immediately try Gem Gacha!
    gachaPity: 0,
    smeltCharge: 0,
    lastPatrolTime: Date.now() - 10 * 60 * 1000, // 10 min initial patrol loot ready
    passXp: 0,
    claimedPassTiers: [],
    loginDaysClaimed: 0,
    monthlyLoginDay: 0,
    gear: { ...DEFAULT_GEAR },
    gearEnchants: {},
    skillMastery: {},
    unlockedSkins: [
      'default',
      'vanguard_default',
      'pyro_default',
      'frost_default',
      'void_default',
      'valkyrie_default',
      'alchemist_default',
      'sakura_default',
      'stella_default',
      'swordlord_default',
      'feitian_default',
      'wukong_default',
      'change_default'
    ],
    equippedSkin: 'vanguard_default',
    equippedSkinsByHero: {
      vanguard: 'vanguard_default',
      pyro: 'pyro_default',
      frost: 'frost_default',
      void: 'void_default',
      valkyrie: 'valkyrie_default',
      alchemist: 'alchemist_default',
      sakura: 'sakura_default',
      stella: 'stella_default',
      swordlord: 'swordlord_default',
      feitian: 'feitian_default',
      wukong: 'wukong_default',
      change: 'change_default'
    },
    unlockedPets: ['drone_spark'],
    equippedPet: 'drone_spark',
    petLevels: { drone_spark: 1 },
    unlockedPetSkins: [],
    equippedPetSkins: {},
    petGear: { ...DEFAULT_PET_GEAR },
    petGearEnchants: {},
    petTalents: {},
    unlockedWeapons: ['rifle'],
    equippedWeapon: 'rifle',
    unlockedDrones: ['drone_pulse'],
    equippedDrone: 'drone_pulse',
    droneLevels: { drone_pulse: 1 },
    droneChip: 'hunter',
    sweepLeft: 5,
    defeatedBosses: [],
    bestScore: 0,
    bestWave: 1,
    totalKills: 0,
    selectedMode: 'campaign',
    selectedDifficulty: 'normal',
    selectedHero: 'vanguard',
    selectedAlly: 'frost',
    selectedStage: 'highway',
    unlockedHeroes: ['vanguard'],
    clearedStages: {},
    talents: {},
    dailyQuests: createFreshDailyQuests(),
    bestBossDamage: 0,
    gems: [
      {
        uid: 'gem_starter_1',
        name: '史诗·狂怒红宝石',
        rarity: 'rare',
        stat: 'gunDmg',
        value: 13,
        desc: '全武器与技能伤害 +13%'
      }
    ],
    equippedGemIds: ['gem_starter_1'],
    lockedGemIds: [],
    claimedBounties: [],
    doubleClaimLeft: 3,
    marketBought: [],
    claimedPacks: [],
    redeemedCodes: [],
    onboardingDone: false,
    meta: { ...DEFAULT_META },
    leaderboard: [],
    settings: {
      bgm: true,
      sfx: true,
      bloom: true,
      autoAim: true
    }
  };
}

function clampInt(v: unknown, min: number, max: number, fallback: number): number {
  if (typeof v !== 'number' || !Number.isFinite(v)) return fallback;
  return Math.max(min, Math.min(max, Math.round(v)));
}

const VALID_DRONE_IDS = new Set<string>(DRONES.map((d) => d.id));
const VALID_GEM_STATS = new Set<GemStatType>([
  'gunDmg',
  'critRate',
  'cooldown',
  'bossDmg',
  'wallKillHeal',
  'wallArmor',
  'startPierce',
  'armorBreak',
  'trueSight'
]);
const VALID_GEM_RARITIES = new Set<UpgradeRarity>(['common', 'rare', 'epic', 'legendary', 'mythic']);

export function sanitizeSave(parsed: Partial<SaveData>): SaveData {
  const def = createDefaultSave();
  const rawGear = (parsed.gear && typeof parsed.gear === 'object' ? parsed.gear : {}) as Partial<Record<GearSlotId, number>>;
  const cleanGear: Record<GearSlotId, number> = {
    weapon: clampInt(rawGear.weapon, 1, GEAR_MAX_LEVEL, DEFAULT_GEAR.weapon),
    helmet: clampInt(rawGear.helmet, 1, GEAR_MAX_LEVEL, DEFAULT_GEAR.helmet),
    armor: clampInt(rawGear.armor, 1, GEAR_MAX_LEVEL, DEFAULT_GEAR.armor),
    gloves: clampInt(rawGear.gloves, 1, GEAR_MAX_LEVEL, DEFAULT_GEAR.gloves),
    boots: clampInt(rawGear.boots, 1, GEAR_MAX_LEVEL, DEFAULT_GEAR.boots),
    core: clampInt(rawGear.core, 1, GEAR_MAX_LEVEL, DEFAULT_GEAR.core)
  };
  const rawMeta = (parsed.meta && typeof parsed.meta === 'object' ? parsed.meta : {}) as Partial<Record<MetaUpgradeId, number>>;
  const metaMaxMap = Object.fromEntries(META_UPGRADES.map((m) => [m.id, m.maxLevel])) as Record<MetaUpgradeId, number>;
  const cleanMeta: Record<MetaUpgradeId, number> = {
    wallHp: clampInt(rawMeta.wallHp, 0, metaMaxMap.wallHp || 20, 0),
    gunDmg: clampInt(rawMeta.gunDmg, 0, metaMaxMap.gunDmg || 20, 0),
    crit: clampInt(rawMeta.crit, 0, metaMaxMap.crit || 20, 0),
    cooldown: clampInt(rawMeta.cooldown, 0, metaMaxMap.cooldown || 20, 0),
    wallArmor: clampInt(rawMeta.wallArmor, 0, metaMaxMap.wallArmor || 20, 0),
    greed: clampInt(rawMeta.greed, 0, metaMaxMap.greed || 20, 0)
  };
  const rawPetGear = (parsed.petGear && typeof parsed.petGear === 'object' ? parsed.petGear : {}) as Partial<Record<PetGearSlotId, number>>;
  const cleanPetGear: Record<PetGearSlotId, number> = {
    collar: clampInt(rawPetGear.collar, 1, PET_GEAR_MAX_LEVEL, DEFAULT_PET_GEAR.collar),
    core: clampInt(rawPetGear.core, 1, PET_GEAR_MAX_LEVEL, DEFAULT_PET_GEAR.core),
    wing: clampInt(rawPetGear.wing, 1, PET_GEAR_MAX_LEVEL, DEFAULT_PET_GEAR.wing)
  };
  const clampMap = (obj: unknown, min: number, max: number): Record<string, number> => {
    const out: Record<string, number> = {};
    if (obj && typeof obj === 'object') {
      for (const [k, v] of Object.entries(obj as Record<string, unknown>)) {
        out[k] = clampInt(v, min, max, min);
      }
    }
    return out;
  };
  const maxGearLv = Math.max(1, ...Object.values(cleanGear));
  const inferredCmdLv = Math.min(
    COMMANDER_MAX_LEVEL,
    Math.max(1, maxGearLv, Math.floor(((typeof parsed.bestWave === 'number' && Number.isFinite(parsed.bestWave) ? parsed.bestWave : 1)) / 3) + 1)
  );
  const now = Date.now();
  const monthlyActive =
    typeof parsed.monthlyCardExpiry === 'number' && Number.isFinite(parsed.monthlyCardExpiry) && parsed.monthlyCardExpiry > now;
  const maxDoubleClaims = monthlyActive ? 5 : 3;

  // Sanitize gems & enforce <=6 slots, <=2 same-stat, no duplicates, no dangling UIDs
  const cleanGems: GemItem[] = Array.isArray(parsed.gems)
    ? parsed.gems
        .filter((g): g is GemItem => Boolean(g && typeof g === 'object' && typeof g.uid === 'string' && VALID_GEM_STATS.has(g.stat) && VALID_GEM_RARITIES.has(g.rarity)))
        .map((g) => {
          const val = clampGemValue(g.stat, g.value);
          const stars = g.rarity === 'mythic' ? clampInt(g.stars, 0, 5, 0) : 0;
          const desc = stars > 0 ? `${formatGemDesc(g.stat, val)}（★${stars}突破）` : formatGemDesc(g.stat, val);
          return {
            uid: g.uid,
            name: typeof g.name === 'string' && g.name.trim() ? g.name : '核心宝石',
            rarity: g.rarity,
            stat: g.stat,
            value: val,
            desc,
            ...(stars > 0 ? { stars } : {})
          };
        })
    : def.gems;
  const gemByUid = new Map<string, GemItem>(cleanGems.map((g) => [g.uid, g]));
  const rawEqIds = Array.isArray(parsed.equippedGemIds) ? parsed.equippedGemIds : def.equippedGemIds;
  const cleanEquippedGemIds: string[] = [];
  const seenEq = new Set<string>();
  const statCount = new Map<GemStatType, number>();
  for (const id of rawEqIds) {
    if (cleanEquippedGemIds.length >= 6) break;
    if (typeof id !== 'string' || seenEq.has(id)) continue;
    const g = gemByUid.get(id);
    if (!g) continue;
    const sc = statCount.get(g.stat) || 0;
    if (sc >= 2) continue;
    seenEq.add(id);
    statCount.set(g.stat, sc + 1);
    cleanEquippedGemIds.push(id);
  }
  const cleanUnlockedDrones: DroneId[] =
    Array.isArray(parsed.unlockedDrones) && parsed.unlockedDrones.length > 0
      ? (Array.from(new Set(parsed.unlockedDrones.filter((id) => typeof id === 'string' && VALID_DRONE_IDS.has(id)))) as DroneId[])
      : ['drone_pulse'];
  if (cleanUnlockedDrones.length === 0) cleanUnlockedDrones.push('drone_pulse');
  const cleanEquippedDrone: DroneId =
    typeof parsed.equippedDrone === 'string' && VALID_DRONE_IDS.has(parsed.equippedDrone)
      ? (parsed.equippedDrone as DroneId)
      : 'drone_pulse';

  return {
    schemaVersion: 3,
    updatedAt: typeof parsed.updatedAt === 'number' && Number.isFinite(parsed.updatedAt) ? parsed.updatedAt : now,
    commanderLevel: clampInt(parsed.commanderLevel, 1, COMMANDER_MAX_LEVEL, inferredCmdLv),
    commanderXp: clampInt(parsed.commanderXp, 0, 10_000_000, 0),
    gold:
      typeof parsed.gold === 'number' && Number.isFinite(parsed.gold)
        ? Math.max(0, Math.round(parsed.gold))
        : 600 + Math.min(25000, Math.round((typeof parsed.credits === 'number' && Number.isFinite(parsed.credits) ? Math.max(0, parsed.credits) : 0) * 0.4)),
    credits: clampInt(parsed.credits, 0, 9_999_999_999, def.credits),
    gachaPity: clampInt(parsed.gachaPity, 0, 30, 0),
    smeltCharge: clampInt(parsed.smeltCharge, 0, 999999, 0),
    lastPatrolTime:
      typeof parsed.lastPatrolTime === 'number' && Number.isFinite(parsed.lastPatrolTime)
        ? Math.min(now, Math.max(0, parsed.lastPatrolTime))
        : now - 15 * 60 * 1000,
    passXp: clampInt(parsed.passXp, 0, 9_999_999, 0),
    claimedPassTiers: Array.isArray(parsed.claimedPassTiers) ? parsed.claimedPassTiers : [],
    loginDaysClaimed: clampInt(parsed.loginDaysClaimed, 0, 7, 0),
    monthlyLoginDay: clampInt(parsed.monthlyLoginDay, 0, 28, 0),
    gear: cleanGear,
    gearEnchants:
      parsed.gearEnchants && typeof parsed.gearEnchants === 'object' ? { ...parsed.gearEnchants } : {},
    skillMastery: clampMap(parsed.skillMastery, 0, SKILL_MASTERY_MAX),
    unlockedSkins: Array.from(
      new Set([
        'default',
        'vanguard_default',
        'pyro_default',
        'frost_default',
        'void_default',
        'valkyrie_default',
        'alchemist_default',
        'sakura_default',
        'stella_default',
        'swordlord_default',
        'feitian_default',
        'wukong_default',
        'change_default',
        ...(Array.isArray(parsed.unlockedSkins) ? parsed.unlockedSkins : [])
      ])
    ),
    equippedSkin: typeof parsed.equippedSkin === 'string' ? parsed.equippedSkin : 'vanguard_default',
    equippedSkinsByHero: {
      vanguard: 'vanguard_default',
      pyro: 'pyro_default',
      frost: 'frost_default',
      void: 'void_default',
      valkyrie: 'valkyrie_default',
      alchemist: 'alchemist_default',
      sakura: 'sakura_default',
      stella: 'stella_default',
      swordlord: 'swordlord_default',
      feitian: 'feitian_default',
      wukong: 'wukong_default',
      change: 'change_default',
      ...(parsed.equippedSkinsByHero || {})
    },
    unlockedPets:
      Array.isArray(parsed.unlockedPets) && parsed.unlockedPets.length > 0
        ? parsed.unlockedPets
        : ['drone_spark'],
    equippedPet: typeof parsed.equippedPet === 'string' ? parsed.equippedPet : 'drone_spark',
    petLevels: { drone_spark: 1, ...clampMap(parsed.petLevels, 1, PET_MAX_LEVEL) },
    unlockedPetSkins: Array.isArray(parsed.unlockedPetSkins) ? parsed.unlockedPetSkins : [],
    equippedPetSkins:
      parsed.equippedPetSkins && typeof parsed.equippedPetSkins === 'object'
        ? { ...parsed.equippedPetSkins }
        : {},
    petGear: cleanPetGear,
    petGearEnchants:
      parsed.petGearEnchants && typeof parsed.petGearEnchants === 'object'
        ? { ...parsed.petGearEnchants }
        : {},
    petTalents: clampMap(parsed.petTalents, 0, 20),
    unlockedWeapons:
      Array.isArray(parsed.unlockedWeapons) && parsed.unlockedWeapons.length > 0
        ? (parsed.unlockedWeapons as WeaponId[])
        : ['rifle'],
    equippedWeapon:
      parsed.equippedWeapon === 'shotgun' ||
      parsed.equippedWeapon === 'gatling' ||
      parsed.equippedWeapon === 'sniper'
        ? parsed.equippedWeapon
        : 'rifle',
    unlockedDrones: cleanUnlockedDrones,
    equippedDrone: cleanEquippedDrone,
    droneLevels: { drone_pulse: 1, ...clampMap(parsed.droneLevels, 1, DRONE_MAX_LEVEL) },
    droneChip:
      parsed.droneChip === 'swarm' || parsed.droneChip === 'guardian' ? parsed.droneChip : 'hunter',
    sweepDate: typeof parsed.sweepDate === 'string' ? parsed.sweepDate : undefined,
    sweepLeft: clampInt(parsed.sweepLeft, 0, 10, 5),
    monthlyCardExpiry:
      typeof parsed.monthlyCardExpiry === 'number' && Number.isFinite(parsed.monthlyCardExpiry)
        ? parsed.monthlyCardExpiry
        : undefined,
    monthlyCardLastClaim:
      typeof parsed.monthlyCardLastClaim === 'string' ? parsed.monthlyCardLastClaim : undefined,
    defeatedBosses: Array.isArray(parsed.defeatedBosses) ? parsed.defeatedBosses : [],
    bestScore: clampInt(parsed.bestScore, 0, 999_999_999_999, 0),
    bestWave: clampInt(parsed.bestWave, 1, 99999, 1),
    totalKills: clampInt(parsed.totalKills, 0, 999_999_999, 0),
    selectedMode:
      parsed.selectedMode === 'endless' ||
      parsed.selectedMode === 'daily' ||
      parsed.selectedMode === 'bossrush'
        ? parsed.selectedMode
        : 'campaign',
    selectedDifficulty:
      parsed.selectedDifficulty === 'hard' || parsed.selectedDifficulty === 'nightmare'
        ? (parsed.selectedDifficulty as DifficultyId)
        : 'normal',
    selectedHero: parsed.selectedHero || 'vanguard',
    selectedAlly: parsed.selectedAlly !== undefined ? parsed.selectedAlly : 'frost',
    selectedStage: parsed.selectedStage || 'highway',
    unlockedHeroes: Array.isArray(parsed.unlockedHeroes) && parsed.unlockedHeroes.length > 0 ? parsed.unlockedHeroes : ['vanguard'],
    clearedStages: parsed.clearedStages && typeof parsed.clearedStages === 'object' ? parsed.clearedStages : {},
    talents: clampMap(parsed.talents, 0, 25),
    dailyQuests: (() => {
      const today = new Date().toISOString().slice(0, 10);
      const dq = parsed.dailyQuests;
      if (dq && dq.date === today) {
        return {
          date: today,
          kills: clampInt(dq.kills, 0, 999_999_999, 0),
          runs: clampInt(dq.runs, 0, 999_999, 0),
          upgrades: clampInt(dq.upgrades, 0, 999_999, 0),
          draws: clampInt(dq.draws, 0, 999_999, 0),
          claimed: Array.isArray(dq.claimed) ? dq.claimed : []
        };
      }
      return createFreshDailyQuests();
    })(),
    bestBossDamage: clampInt(parsed.bestBossDamage, 0, 999_999_999_999, 0),
    gems: cleanGems,
    equippedGemIds: cleanEquippedGemIds,
    lockedGemIds: Array.isArray(parsed.lockedGemIds)
      ? parsed.lockedGemIds.filter((id) => typeof id === 'string' && gemByUid.has(id))
      : [],
    claimedBounties: Array.isArray(parsed.claimedBounties) ? parsed.claimedBounties : [],
    lastDailyDate: typeof parsed.lastDailyDate === 'string' ? parsed.lastDailyDate : undefined,
    freeGemDrawDate: typeof parsed.freeGemDrawDate === 'string' ? parsed.freeGemDrawDate : undefined,
    doubleClaimDate: typeof parsed.doubleClaimDate === 'string' ? parsed.doubleClaimDate : undefined,
    doubleClaimLeft: clampInt(parsed.doubleClaimLeft, 0, maxDoubleClaims, 3),
    marketDate: typeof parsed.marketDate === 'string' ? parsed.marketDate : undefined,
    marketBought: Array.isArray(parsed.marketBought) ? parsed.marketBought : [],
    claimedPacks: Array.isArray(parsed.claimedPacks) ? parsed.claimedPacks : [],
    redeemedCodes: Array.isArray(parsed.redeemedCodes) ? parsed.redeemedCodes : [],
    onboardingDone: Boolean(parsed.onboardingDone || (parsed.totalKills || 0) > 0),
    meta: cleanMeta,
    leaderboard: Array.isArray(parsed.leaderboard) ? parsed.leaderboard.slice(0, 10) : [],
    settings: { ...def.settings, ...(parsed.settings || {}) }
  };
}

export function loadSave(): SaveData {
  try {
    const raw = platformStorageGet(getSaveStorageKey());
    if (!raw) return createDefaultSave();
    return sanitizeSave(JSON.parse(raw) as Partial<SaveData>);
  } catch {
    return createDefaultSave();
  }
}

export function persistSave(data: SaveData): void {
  try {
    data.schemaVersion = 3;
    data.updatedAt = Date.now();
    platformStorageSet(getSaveStorageKey(), JSON.stringify(data));
  } catch {
    // ignore
  }
}

export function recordRunResult(
  data: SaveData,
  score: number,
  wave: number,
  kills: number,
  level: number,
  creditsEarned: number,
  goldEarned: number,
  stageIndex = 1,
  difficulty: DifficultyId = 'normal'
): SaveData {
  data.gold += goldEarned;
  data.credits += creditsEarned;
  data.totalKills += kills;
  const cappedKills = Math.min(kills, 1200);
  const stageXpMult = 1 + Math.max(0, stageIndex - 1) * 0.14;
  const diffXpMult = difficulty === 'nightmare' ? 2.1 : difficulty === 'hard' ? 1.45 : 1.0;
  data.passXp += Math.round((wave * 14 + cappedKills * 0.08) * (1 + Math.max(0, stageIndex - 1) * 0.04));
  addCommanderXp(data, Math.round((wave * 11 + cappedKills * 0.08) * stageXpMult * diffXpMult));
  const today = new Date().toISOString().slice(0, 10);
  if (!data.dailyQuests || data.dailyQuests.date !== today) {
    data.dailyQuests = createFreshDailyQuests();
  }
  data.dailyQuests.kills += kills;
  data.dailyQuests.runs += 1;
  if (score > data.bestScore) data.bestScore = score;
  if (wave > data.bestWave) data.bestWave = wave;

  const entry: LeaderboardEntry = {
    score,
    wave,
    kills,
    level,
    date: new Date().toLocaleDateString('zh-CN', { month: '2-digit', day: '2-digit' })
  };

  data.leaderboard = [...data.leaderboard, entry]
    .sort((a, b) => b.score - a.score)
    .slice(0, 10);

  persistSave(data);
  return data;
}
