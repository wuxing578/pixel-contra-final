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
  return 120 + lv * 95 + lv * lv * 10;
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
    bonusGold += 500;
    bonusDia += 15;
  }
  if (leveledUp > 0) {
    data.gold += bonusGold;
    data.credits += bonusDia;
  }
  return { leveledUp, bonusGold, bonusDia };
}

export function createDefaultSave(): SaveData {
  return {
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
    gear: { ...DEFAULT_GEAR },
    gearEnchants: {},
    skillMastery: {},
    unlockedSkins: ['default'],
    equippedSkin: 'default',
    unlockedPets: ['drone_spark'],
    equippedPet: 'drone_spark',
    petLevels: { drone_spark: 1 },
    petGear: { ...DEFAULT_PET_GEAR },
    petGearEnchants: {},
    petTalents: {},
    unlockedWeapons: ['rifle'],
    equippedWeapon: 'rifle',
    unlockedDrones: ['drone_pulse'],
    equippedDrone: 'drone_pulse',
    droneLevels: { drone_pulse: 1 },
    sweepLeft: 5,
    defeatedBosses: [],
    bestScore: 0,
    bestWave: 1,
    totalKills: 0,
    selectedMode: 'campaign',
    selectedDifficulty: 'normal',
    selectedHero: 'vanguard',
    selectedStage: 'highway',
    unlockedHeroes: ['vanguard'],
    clearedStages: {},
    talents: {},
    dailyQuests: createFreshDailyQuests(),
    bestBossDamage: 0,
    gems: [
      {
        uid: 'gem_starter_1',
        name: '稀有·狂怒红宝石',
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
    gear: { ...DEFAULT_GEAR, ...(parsed.gear || {}) },
    gearEnchants:
      parsed.gearEnchants && typeof parsed.gearEnchants === 'object' ? { ...parsed.gearEnchants } : {},
    skillMastery:
      parsed.skillMastery && typeof parsed.skillMastery === 'object' ? { ...parsed.skillMastery } : {},
    unlockedSkins:
      Array.isArray(parsed.unlockedSkins) && parsed.unlockedSkins.length > 0
        ? parsed.unlockedSkins
        : ['default'],
    equippedSkin: typeof parsed.equippedSkin === 'string' ? parsed.equippedSkin : 'default',
    unlockedPets:
      Array.isArray(parsed.unlockedPets) && parsed.unlockedPets.length > 0
        ? parsed.unlockedPets
        : ['drone_spark'],
    equippedPet: typeof parsed.equippedPet === 'string' ? parsed.equippedPet : 'drone_spark',
    petLevels:
      parsed.petLevels && typeof parsed.petLevels === 'object'
        ? { drone_spark: 1, ...parsed.petLevels }
        : { drone_spark: 1 },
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
    sweepDate: typeof parsed.sweepDate === 'string' ? parsed.sweepDate : undefined,
    sweepLeft:
      typeof parsed.sweepLeft === 'number' && Number.isFinite(parsed.sweepLeft)
        ? Math.max(0, Math.min(5, Math.round(parsed.sweepLeft)))
        : 5,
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
    doubleClaimDate: typeof parsed.doubleClaimDate === 'string' ? parsed.doubleClaimDate : undefined,
    doubleClaimLeft:
      typeof parsed.doubleClaimLeft === 'number' && Number.isFinite(parsed.doubleClaimLeft)
        ? Math.max(0, Math.min(3, Math.round(parsed.doubleClaimLeft)))
        : 3,
    marketDate: typeof parsed.marketDate === 'string' ? parsed.marketDate : undefined,
    marketBought: Array.isArray(parsed.marketBought) ? parsed.marketBought : [],
    claimedPacks: Array.isArray(parsed.claimedPacks) ? parsed.claimedPacks : [],
    redeemedCodes: Array.isArray(parsed.redeemedCodes) ? parsed.redeemedCodes : [],
    meta: { ...def.meta, ...(parsed.meta || {}) },
    leaderboard: Array.isArray(parsed.leaderboard) ? parsed.leaderboard.slice(0, 10) : [],
    settings: { ...def.settings, ...(parsed.settings || {}) }
  };
}

export function loadSave(): SaveData {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createDefaultSave();
    return sanitizeSave(JSON.parse(raw) as Partial<SaveData>);
  } catch {
    return createDefaultSave();
  }
}

export function persistSave(data: SaveData): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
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
  goldEarned: number
): SaveData {
  data.gold += goldEarned;
  data.credits += creditsEarned;
  data.totalKills += kills;
  data.passXp += Math.round(wave * 28 + kills * 0.15);
  addCommanderXp(data, Math.round(wave * 32 + kills * 0.2));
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
