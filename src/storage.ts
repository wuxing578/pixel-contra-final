import { platformStorageGet, platformStorageSet } from './platform';
import type {
  DailyQuestState,
  DifficultyId,
  DroneId,
  GearSlotId,
  LeaderboardEntry,
  MetaUpgradeId,
  PetGearSlotId,
  SaveData,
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

export function sanitizeSave(parsed: Partial<SaveData>): SaveData {
  const def = createDefaultSave();
  const mergedGear = { ...DEFAULT_GEAR, ...(parsed.gear || {}) };
  const maxGearLv = Math.max(1, ...Object.values(mergedGear));
  const inferredCmdLv = Math.min(
    COMMANDER_MAX_LEVEL,
    Math.max(1, maxGearLv, Math.floor(((parsed.bestWave || 1) as number) / 3) + 1)
  );
  return {
    schemaVersion: 3,
    updatedAt: typeof parsed.updatedAt === 'number' ? parsed.updatedAt : Date.now(),
    commanderLevel:
      typeof parsed.commanderLevel === 'number' && Number.isFinite(parsed.commanderLevel)
        ? Math.max(1, Math.min(COMMANDER_MAX_LEVEL, Math.round(parsed.commanderLevel)))
        : inferredCmdLv,
    commanderXp:
      typeof parsed.commanderXp === 'number' && Number.isFinite(parsed.commanderXp)
        ? Math.max(0, Math.round(parsed.commanderXp))
        : 0,
    gold:
      typeof parsed.gold === 'number' && Number.isFinite(parsed.gold)
        ? Math.max(0, Math.round(parsed.gold))
        : 600 + Math.min(25000, Math.round((parsed.credits || 0) * 0.4)),
    credits:
      typeof parsed.credits === 'number' && Number.isFinite(parsed.credits)
        ? Math.max(0, Math.round(parsed.credits))
        : def.credits,
    gachaPity:
      typeof parsed.gachaPity === 'number' && Number.isFinite(parsed.gachaPity)
        ? Math.max(0, Math.round(parsed.gachaPity))
        : 0,
    smeltCharge:
      typeof parsed.smeltCharge === 'number' && Number.isFinite(parsed.smeltCharge)
        ? Math.max(0, Math.round(parsed.smeltCharge))
        : 0,
    lastPatrolTime:
      typeof parsed.lastPatrolTime === 'number' && Number.isFinite(parsed.lastPatrolTime)
        ? parsed.lastPatrolTime
        : Date.now() - 15 * 60 * 1000,
    passXp:
      typeof parsed.passXp === 'number' && Number.isFinite(parsed.passXp)
        ? Math.max(0, Math.round(parsed.passXp))
        : 0,
    claimedPassTiers: Array.isArray(parsed.claimedPassTiers) ? parsed.claimedPassTiers : [],
    loginDaysClaimed:
      typeof parsed.loginDaysClaimed === 'number' && Number.isFinite(parsed.loginDaysClaimed)
        ? Math.max(0, Math.min(7, Math.round(parsed.loginDaysClaimed)))
        : 0,
    monthlyLoginDay:
      typeof parsed.monthlyLoginDay === 'number' && Number.isFinite(parsed.monthlyLoginDay)
        ? Math.max(0, Math.min(28, Math.round(parsed.monthlyLoginDay)))
        : 0,
    gear: { ...DEFAULT_GEAR, ...(parsed.gear || {}) },
    gearEnchants:
      parsed.gearEnchants && typeof parsed.gearEnchants === 'object' ? { ...parsed.gearEnchants } : {},
    skillMastery:
      parsed.skillMastery && typeof parsed.skillMastery === 'object' ? { ...parsed.skillMastery } : {},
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
    petLevels:
      parsed.petLevels && typeof parsed.petLevels === 'object'
        ? { drone_spark: 1, ...parsed.petLevels }
        : { drone_spark: 1 },
    unlockedPetSkins: Array.isArray(parsed.unlockedPetSkins) ? parsed.unlockedPetSkins : [],
    equippedPetSkins:
      parsed.equippedPetSkins && typeof parsed.equippedPetSkins === 'object'
        ? { ...parsed.equippedPetSkins }
        : {},
    petGear: { ...DEFAULT_PET_GEAR, ...(parsed.petGear || {}) },
    petGearEnchants:
      parsed.petGearEnchants && typeof parsed.petGearEnchants === 'object'
        ? { ...parsed.petGearEnchants }
        : {},
    petTalents:
      parsed.petTalents && typeof parsed.petTalents === 'object' ? { ...parsed.petTalents } : {},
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
    unlockedDrones:
      Array.isArray(parsed.unlockedDrones) && parsed.unlockedDrones.length > 0
        ? (parsed.unlockedDrones as DroneId[])
        : ['drone_pulse'],
    equippedDrone:
      parsed.equippedDrone === 'drone_missile' ||
      parsed.equippedDrone === 'drone_frost' ||
      parsed.equippedDrone === 'drone_rail'
        ? parsed.equippedDrone
        : 'drone_pulse',
    droneLevels:
      parsed.droneLevels && typeof parsed.droneLevels === 'object'
        ? { drone_pulse: 1, ...parsed.droneLevels }
        : { drone_pulse: 1 },
    droneChip:
      parsed.droneChip === 'swarm' || parsed.droneChip === 'guardian' ? parsed.droneChip : 'hunter',
    sweepDate: typeof parsed.sweepDate === 'string' ? parsed.sweepDate : undefined,
    sweepLeft:
      typeof parsed.sweepLeft === 'number' && Number.isFinite(parsed.sweepLeft)
        ? Math.max(0, Math.min(10, Math.round(parsed.sweepLeft)))
        : 5,
    monthlyCardExpiry:
      typeof parsed.monthlyCardExpiry === 'number' && Number.isFinite(parsed.monthlyCardExpiry)
        ? parsed.monthlyCardExpiry
        : undefined,
    monthlyCardLastClaim:
      typeof parsed.monthlyCardLastClaim === 'string' ? parsed.monthlyCardLastClaim : undefined,
    defeatedBosses: Array.isArray(parsed.defeatedBosses) ? parsed.defeatedBosses : [],
    bestScore: typeof parsed.bestScore === 'number' ? parsed.bestScore : 0,
    bestWave: typeof parsed.bestWave === 'number' ? parsed.bestWave : 1,
    totalKills: typeof parsed.totalKills === 'number' ? parsed.totalKills : 0,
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
    talents: parsed.talents && typeof parsed.talents === 'object' ? { ...parsed.talents } : {},
    dailyQuests: (() => {
      const today = new Date().toISOString().slice(0, 10);
      const dq = parsed.dailyQuests;
      if (dq && dq.date === today) {
        return {
          date: today,
          kills: Number(dq.kills) || 0,
          runs: Number(dq.runs) || 0,
          upgrades: Number(dq.upgrades) || 0,
          draws: Number(dq.draws) || 0,
          claimed: Array.isArray(dq.claimed) ? dq.claimed : []
        };
      }
      return createFreshDailyQuests();
    })(),
    bestBossDamage: typeof parsed.bestBossDamage === 'number' ? parsed.bestBossDamage : 0,
    gems: Array.isArray(parsed.gems) ? parsed.gems : def.gems,
    equippedGemIds: Array.isArray(parsed.equippedGemIds) ? parsed.equippedGemIds.slice(0, 3) : def.equippedGemIds,
    lockedGemIds: Array.isArray(parsed.lockedGemIds) ? parsed.lockedGemIds : [],
    claimedBounties: Array.isArray(parsed.claimedBounties) ? parsed.claimedBounties : [],
    lastDailyDate: typeof parsed.lastDailyDate === 'string' ? parsed.lastDailyDate : undefined,
    freeGemDrawDate: typeof parsed.freeGemDrawDate === 'string' ? parsed.freeGemDrawDate : undefined,
    doubleClaimDate: typeof parsed.doubleClaimDate === 'string' ? parsed.doubleClaimDate : undefined,
    doubleClaimLeft:
      typeof parsed.doubleClaimLeft === 'number' && Number.isFinite(parsed.doubleClaimLeft)
        ? Math.max(0, Math.min(3, Math.round(parsed.doubleClaimLeft)))
        : 3,
    marketDate: typeof parsed.marketDate === 'string' ? parsed.marketDate : undefined,
    marketBought: Array.isArray(parsed.marketBought) ? parsed.marketBought : [],
    claimedPacks: Array.isArray(parsed.claimedPacks) ? parsed.claimedPacks : [],
    redeemedCodes: Array.isArray(parsed.redeemedCodes) ? parsed.redeemedCodes : [],
    onboardingDone: Boolean(parsed.onboardingDone || (parsed.totalKills || 0) > 0),
    meta: { ...def.meta, ...(parsed.meta || {}) },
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
