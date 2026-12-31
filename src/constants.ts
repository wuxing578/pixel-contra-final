import type {
  BattlePassTier,
  BountyDef,
  DailyModifier,
  EnchantKind,
  GearDef,
  GearEnchant,
  GearSlotId,
  GemItem,
  GemStatType,
  HeroDef,
  HeroSkinDef,
  LoginRewardDef,
  MetaUpgradeDef,
  PetDef,
  RelicDef,
  StageDef,
  UpgradeDef,
  UpgradeRarity
} from './types';

// Highway battlefield dimensions (X: lane width, Z: -24 spawn top -> +15 fortress wall bottom)
export const LANE_HALF_WIDTH = 13.5;
export const SPAWN_Z = -25;
export const WALL_Z = 14.5;
export const HERO_Z = 16.5;

export const HEROES: HeroDef[] = [
  {
    id: 'vanguard',
    name: '雷霆先锋',
    title: '全能突击',
    icon: '🛡️',
    startSkill: 'gun_volley',
    passiveDesc: '开局自带【枪械齐射 Lv.1】，防线最大血量 +150',
    tintHex: 0xffffff,
    ringColor: 0x38bdf8,
    unlockCost: 0,
    unlockStageIndex: 0
  },
  {
    id: 'pyro',
    name: '烈焰重炮',
    title: '爆破专家',
    icon: '🔥',
    startSkill: 'skill_thermobaric',
    passiveDesc: '开局自带【温压燃烧弹 Lv.1】，火焰与爆炸伤害 +25%',
    tintHex: 0xffd1b3,
    ringColor: 0xff7b00,
    unlockCost: 600,
    unlockStageIndex: 1
  },
  {
    id: 'frost',
    name: '极寒狙击',
    title: '控场大师',
    icon: '❄️',
    startSkill: 'skill_cryo',
    passiveDesc: '开局自带【干冰急冻弹 Lv.1】，暴击率 +12%，冰冻延长 35%',
    tintHex: 0xc2f0ff,
    ringColor: 0x7dd3fc,
    unlockCost: 1200,
    unlockStageIndex: 2
  }
];

export const STAGES: StageDef[] = [
  {
    id: 'highway',
    index: 1,
    name: '1·废弃公路',
    subtitle: '难度 1.0x',
    icon: '🛣️',
    skyColor: 0x3b82d6,
    fogColor: 0x5da4e8,
    groundColor: 0x26353d,
    roadTint: 0xffffff,
    hpMult: 1.0,
    spawnRateMult: 1.0,
    creditMult: 1.0,
    firstClearReward: 250
  },
  {
    id: 'sunset',
    index: 2,
    name: '2·黄昏立交',
    subtitle: '难度 1.8x',
    icon: '🌇',
    skyColor: 0xb4533c,
    fogColor: 0xd97746,
    groundColor: 0x3b2626,
    roadTint: 0xffdfc4,
    hpMult: 1.8,
    spawnRateMult: 1.15,
    creditMult: 1.35,
    firstClearReward: 400
  },
  {
    id: 'bloodmoon',
    index: 3,
    name: '3·血月禁区',
    subtitle: '难度 3.2x',
    icon: '🌑',
    skyColor: 0x1c1233,
    fogColor: 0x311847,
    groundColor: 0x171024,
    roadTint: 0xd4bfff,
    hpMult: 3.2,
    spawnRateMult: 1.3,
    creditMult: 1.8,
    firstClearReward: 650
  },
  {
    id: 'toxic',
    index: 4,
    name: '4·毒雾深渊',
    subtitle: '难度 5.5x',
    icon: '☣️',
    skyColor: 0x112b1f,
    fogColor: 0x1e4d36,
    groundColor: 0x102119,
    roadTint: 0xd9f99d,
    hpMult: 5.5,
    spawnRateMult: 1.45,
    creditMult: 2.4,
    firstClearReward: 1000
  },
  {
    id: 'apocalypse',
    index: 5,
    name: '5·终焉尸城',
    subtitle: '难度 9.5x',
    icon: '🌋',
    skyColor: 0x2b0b12,
    fogColor: 0x521220,
    groundColor: 0x1f0a0f,
    roadTint: 0xffc2c2,
    hpMult: 9.5,
    spawnRateMult: 1.6,
    creditMult: 3.2,
    firstClearReward: 1800
  }
];

export const GEAR_SLOTS: GearDef[] = [
  { id: 'weapon', name: '脉冲步枪', icon: '🔫', statLabel: (lv) => `全伤 +${lv * 6}%` },
  { id: 'helmet', name: '战术头盔', icon: '⛑️', statLabel: (lv) => `暴伤 +${lv * 10}%` },
  { id: 'armor', name: '外骨骼甲', icon: '🦺', statLabel: (lv) => `防线 +${lv * 90}` },
  { id: 'gloves', name: '瞄准护臂', icon: '🧤', statLabel: (lv) => `暴击 +${lv * 2}%` },
  { id: 'boots', name: '推进战靴', icon: '🥾', statLabel: (lv) => `冷却 -${Math.min(25, lv * 1.5).toFixed(1)}%` },
  { id: 'core', name: '聚变核心', icon: '⚛️', statLabel: (lv) => `首领伤 +${lv * 8}%` }
];

export const GEAR_MAX_LEVEL = 20;

export function getGearUpgradeCost(lv: number): number {
  return 180 + lv * 140 + lv * lv * 18;
}

export function getGearRarity(lv: number): UpgradeRarity {
  if (lv >= 15) return 'mythic';
  if (lv >= 10) return 'legendary';
  if (lv >= 6) return 'epic';
  if (lv >= 3) return 'rare';
  return 'common';
}

export function getGearSetTier(gear: Record<GearSlotId, number>): number {
  const minLv = Math.min(
    gear.weapon || 0,
    gear.helmet || 0,
    gear.armor || 0,
    gear.gloves || 0,
    gear.boots || 0,
    gear.core || 0
  );
  if (minLv >= 15) return 3;
  if (minLv >= 10) return 2;
  if (minLv >= 5) return 1;
  return 0;
}

export const LOGIN_REWARDS_7D: LoginRewardDef[] = [
  { day: 1, icon: '💰', label: '800金币', gold: 800 },
  { day: 2, icon: '💎', label: '150钻石', diamonds: 150 },
  { day: 3, icon: '💜', label: '史诗宝石', gemRarity: 'epic' },
  { day: 4, icon: '💰', label: '1800金币', gold: 1800 },
  { day: 5, icon: '💎', label: '300钻石', diamonds: 300 },
  { day: 6, icon: '🧡', label: '传说宝石', gemRarity: 'legendary' },
  { day: 7, icon: '❤️', label: '神话红宝', gemRarity: 'mythic' }
];

export const SKILL_MASTERY_LIST = [
  { id: 'skill_thermobaric', name: '温压燃烧弹', icon: '🔥', label: '🔥 温压燃烧弹' },
  { id: 'skill_cryo', name: '干冰急冻弹', icon: '❄️', label: '❄️ 干冰急冻弹' },
  { id: 'skill_lightning', name: '电磁雷击', icon: '🌩️', label: '🌩️ 电磁雷击' },
  { id: 'skill_truck', name: '装甲车碾压', icon: '🚛', label: '🚛 装甲车碾压' },
  { id: 'skill_tornado', name: '旋风加农', icon: '🌪️', label: '🌪️ 旋风加农' },
  { id: 'skill_beam', name: '高能射线', icon: '☄️', label: '☄️ 高能射线' },
  { id: 'skill_orbital', name: '卫星离子炮', icon: '🛰️', label: '🛰️ 卫星离子炮' },
  { id: 'skill_mines', name: '集束地雷阵', icon: '💣', label: '💣 集束地雷阵' }
] as const;

export const SKILL_MASTERY_MAX = 10;

export function getSkillMasteryCost(lv: number): number {
  return 240 + lv * 220;
}

export function createGemByStatAndRarity(stat: GemStatType, rarity: UpgradeRarity): GemItem {
  const multMap: Record<UpgradeRarity, number> = {
    common: 1,
    rare: 1.35,
    epic: 1.85,
    legendary: 2.6,
    mythic: 3.8
  };
  const mult = multMap[rarity];
  const templates: { stat: GemStatType; name: string; base: number; fmt: (v: number) => string }[] = [
    { stat: 'gunDmg', name: '狂怒红宝石', base: 10, fmt: (v) => `全武器与技能伤害 +${v}%` },
    { stat: 'critRate', name: '鹰眼黄宝石', base: 5, fmt: (v) => `暴击率 +${v}%` },
    { stat: 'cooldown', name: '时空蓝宝石', base: 6, fmt: (v) => `所有大招冷却缩短 -${v}%` },
    { stat: 'bossDmg', name: '弑君紫宝石', base: 18, fmt: (v) => `对尸王 BOSS 伤害 +${v}%` },
    { stat: 'wallKillHeal', name: '生命绿宝石', base: 2, fmt: (v) => `每击杀僵尸回复防线血量 +${v}` },
    { stat: 'wallArmor', name: '泰坦青宝石', base: 7, fmt: (v) => `防线受到的僵尸伤害 -${v}%` },
    { stat: 'startPierce', name: '破甲棱晶', base: 1, fmt: (v) => `主枪初始穿透 +${v}` }
  ];
  const tpl = templates.find((t) => t.stat === stat) || templates[0];
  const val =
    tpl.stat === 'startPierce'
      ? rarity === 'mythic'
        ? 3
        : rarity === 'legendary'
          ? 2
          : 1
      : Math.max(1, Math.round(tpl.base * mult));
  const prefix: Record<UpgradeRarity, string> = {
    common: '普通',
    rare: '稀有',
    epic: '史诗',
    legendary: '传说',
    mythic: '神话'
  };
  return {
    uid: `gem_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    name: `${prefix[rarity]}·${tpl.name}`,
    rarity,
    stat: tpl.stat,
    value: val,
    desc: tpl.fmt(val)
  };
}

export const GEAR_ENCHANT_COST = 260;

export function rollGearEnchant(): GearEnchant {
  const r = Math.random();
  const rarity: 'rare' | 'epic' | 'legendary' = r > 0.85 ? 'legendary' : r > 0.45 ? 'epic' : 'rare';
  const mult = rarity === 'legendary' ? 2.1 : rarity === 'epic' ? 1.45 : 1;
  const pool: { kind: EnchantKind; icon: string; name: string; base: number; fmt: (v: number) => string }[] = [
    { kind: 'fire', icon: '🔥', name: '炽焰', base: 10, fmt: (v) => `全伤 +${v}%` },
    { kind: 'frost', icon: '❄️', name: '寒霜', base: 12, fmt: (v) => `控场/冰伤 +${v}%` },
    { kind: 'thunder', icon: '⚡', name: '雷霆', base: 4, fmt: (v) => `冷却 -${v}%` },
    { kind: 'vamp', icon: '🩸', name: '嗜血', base: 1, fmt: (v) => `击杀回血 +${v}` },
    { kind: 'execute', icon: '👑', name: '处决', base: 12, fmt: (v) => `首领伤 +${v}%` },
    { kind: 'crit', icon: '🎯', name: '致命', base: 4, fmt: (v) => `暴击 +${v}%` }
  ];
  const tpl = pool[Math.floor(Math.random() * pool.length)];
  const val = Math.max(1, Math.round(tpl.base * mult));
  return {
    kind: tpl.kind,
    rarity,
    icon: tpl.icon,
    name: tpl.name,
    value: val,
    desc: tpl.fmt(val)
  };
}

export const HERO_SKINS: HeroSkinDef[] = [
  {
    id: 'default',
    name: '经典防线蓝',
    icon: '🛡️',
    cost: 0,
    bonusDesc: '标准先锋涂装',
    cssFilter: 'none',
    haloColor: '#38bdf8',
    bulletColor: '#38bdf8',
    dmgBonus: 0,
    critBonus: 0,
    cdBonus: 0,
    wallBonus: 0
  },
  {
    id: 'golden_valkyrie',
    name: '黄金女武神',
    icon: '👑',
    cost: 400,
    bonusDesc: '全武器与技能伤害 +12% · 黄金弹道',
    cssFilter: 'sepia(0.85) saturate(2.6) hue-rotate(-8deg) brightness(1.12)',
    haloColor: '#ffd43b',
    bulletColor: '#ffd43b',
    dmgBonus: 0.12,
    critBonus: 0,
    cdBonus: 0,
    wallBonus: 0
  },
  {
    id: 'crimson_reaper',
    name: '猩红死神',
    icon: '🩸',
    cost: 650,
    bonusDesc: '暴击率 +8% · 全伤 +8% · 猩红弹道',
    cssFilter: 'hue-rotate(140deg) saturate(2.2) contrast(1.1)',
    haloColor: '#ff2e4c',
    bulletColor: '#ff4757',
    dmgBonus: 0.08,
    critBonus: 0.08,
    cdBonus: 0,
    wallBonus: 0
  },
  {
    id: 'cyber_phantom',
    name: '霓虹幻影',
    icon: '⚡',
    cost: 900,
    bonusDesc: '全技能冷却 -10% · 暴击 +5% · 霓虹弹道',
    cssFilter: 'hue-rotate(75deg) saturate(2.1) brightness(1.1)',
    haloColor: '#c084fc',
    bulletColor: '#e879f9',
    dmgBonus: 0,
    critBonus: 0.05,
    cdBonus: 0.1,
    wallBonus: 0
  },
  {
    id: 'void_emperor',
    name: '虚空机甲皇',
    icon: '🌌',
    cost: 1500,
    bonusDesc: '全伤 +18% · 防线 +300 · 虚空紫金光环',
    cssFilter: 'hue-rotate(255deg) saturate(2.4) contrast(1.15) brightness(1.08)',
    haloColor: '#a855f7',
    bulletColor: '#c084fc',
    dmgBonus: 0.18,
    critBonus: 0.05,
    cdBonus: 0.06,
    wallBonus: 300
  }
];

export const PETS: PetDef[] = [
  {
    id: 'drone_spark',
    name: '雷霆猎犬',
    icon: '🐶',
    cost: 0,
    color: '#38bdf8',
    skillDesc: '每 2.4 秒发射高压电弧攻击最近僵尸',
    bonusDesc: '全伤 +4%',
    dmgBonus: 0.04,
    critBonus: 0
  },
  {
    id: 'pet_phoenix',
    name: '烈焰雏凤',
    icon: '🐦‍🔥',
    cost: 500,
    color: '#ff7b00',
    skillDesc: '每 2.6 秒发射爆裂火球灼烧成群尸潮',
    bonusDesc: '全伤 +10%',
    dmgBonus: 0.1,
    critBonus: 0
  },
  {
    id: 'pet_frostowl',
    name: '极寒雪鸮',
    icon: '🦉',
    cost: 800,
    color: '#7dd3fc',
    skillDesc: '每 2.8 秒发射冰霜羽箭冰冻前排僵尸 1.8 秒',
    bonusDesc: '暴击率 +6%',
    dmgBonus: 0.05,
    critBonus: 0.06
  },
  {
    id: 'pet_mechadragon',
    name: '虚空机甲龙',
    icon: '🐉',
    cost: 1400,
    color: '#c084fc',
    skillDesc: '每 2.1 秒喷射双发虚空雷电穿透清场',
    bonusDesc: '全伤 +16% · 暴击 +4%',
    dmgBonus: 0.16,
    critBonus: 0.04
  }
];

export const PET_MAX_LEVEL = 10;

export function getPetUpgradeCost(lv: number): number {
  return 260 + lv * 240;
}

export const GEM_DRAW_COST = 50;
export const GEM_DRAW10_COST = 450;
export const GACHA_PITY_MAX = 30;

export const BATTLE_PASS_TIERS: BattlePassTier[] = [
  { tier: 1, xpRequired: 100, label: '💰 600 金币', gold: 600 },
  { tier: 2, xpRequired: 250, label: '💎 80 钻石', diamonds: 80 },
  { tier: 3, xpRequired: 450, label: '💰 1,200 金币', gold: 1200 },
  { tier: 4, xpRequired: 700, label: '💎 随机史诗宝石', gemRarity: 'epic' },
  { tier: 5, xpRequired: 1000, label: '💎 150 钻石', diamonds: 150 },
  { tier: 6, xpRequired: 1400, label: '💰 2,200 金币', gold: 2200 },
  { tier: 7, xpRequired: 1900, label: '💎 220 钻石', diamonds: 220 },
  { tier: 8, xpRequired: 2500, label: '🧡 随机传说宝石', gemRarity: 'legendary' },
  { tier: 9, xpRequired: 3200, label: '💰 4,000 金币 + 💎 250', gold: 4000, diamonds: 250 },
  { tier: 10, xpRequired: 4000, label: '❤️ 保底神话红宝石', gemRarity: 'mythic' }
];

export function createGemByRarity(rarity: UpgradeRarity): GemItem {
  const multMap: Record<UpgradeRarity, number> = {
    common: 1,
    rare: 1.35,
    epic: 1.85,
    legendary: 2.6,
    mythic: 3.8
  };
  const mult = multMap[rarity];

  const templates: { stat: GemStatType; name: string; base: number; fmt: (v: number) => string }[] = [
    { stat: 'gunDmg', name: '狂怒红宝石', base: 10, fmt: (v) => `全武器与技能伤害 +${v}%` },
    { stat: 'critRate', name: '鹰眼黄宝石', base: 5, fmt: (v) => `暴击率 +${v}%` },
    { stat: 'cooldown', name: '时空蓝宝石', base: 6, fmt: (v) => `所有大招冷却缩短 -${v}%` },
    { stat: 'bossDmg', name: '弑君紫宝石', base: 18, fmt: (v) => `对尸王 BOSS 伤害 +${v}%` },
    { stat: 'wallKillHeal', name: '生命绿宝石', base: 2, fmt: (v) => `每击杀僵尸回复防线血量 +${v}` },
    { stat: 'wallArmor', name: '泰坦青宝石', base: 7, fmt: (v) => `防线受到的僵尸伤害 -${v}%` },
    { stat: 'startPierce', name: '破甲棱晶', base: 1, fmt: (v) => `主枪初始穿透 +${v}` }
  ];

  const tpl = templates[Math.floor(Math.random() * templates.length)];
  const val =
    tpl.stat === 'startPierce'
      ? rarity === 'mythic'
        ? 3
        : rarity === 'legendary'
          ? 2
          : 1
      : Math.max(1, Math.round(tpl.base * mult));
  const prefix: Record<UpgradeRarity, string> = {
    common: '普通',
    rare: '稀有',
    epic: '史诗',
    legendary: '传说',
    mythic: '神话'
  };

  return {
    uid: `gem_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    name: `${prefix[rarity]}·${tpl.name}`,
    rarity,
    stat: tpl.stat,
    value: val,
    desc: tpl.fmt(val)
  };
}

export function rollRandomGem(): GemItem {
  const r = Math.random();
  let rarity: UpgradeRarity = 'common';
  if (r > 0.985) rarity = 'mythic';
  else if (r > 0.91) rarity = 'legendary';
  else if (r > 0.72) rarity = 'epic';
  else if (r > 0.4) rarity = 'rare';
  return createGemByRarity(rarity);
}

export const COLORS = {
  sky: 0x3b82d6,
  cyan: 0x38bdf8,
  gold: 0xffd43b,
  orange: 0xff7b00,
  crimson: 0xff3b5c,
  lime: 0x2ed573,
  purple: 0xa855f7,
  ice: 0x7dd3fc,
  white: 0xffffff
} as const;

export const UPGRADE_POOL: UpgradeDef[] = [
  {
    id: 'gun_volley',
    name: '枪械齐射',
    category: 'gun',
    rarity: 'rare',
    icon: '🔫',
    maxLevel: 5,
    desc: (lv) => `主枪每次开火额外增加 +1 发平行子弹（Lv.${lv}）`
  },
  {
    id: 'gun_split',
    name: '分裂子弹',
    category: 'gun',
    rarity: 'epic',
    icon: '💥',
    maxLevel: 4,
    desc: (lv) => `子弹命中僵尸后向四周分裂出 ${lv + 1} 发次级弹片（Lv.${lv}）`
  },
  {
    id: 'gun_pierce',
    name: '穿甲弹头',
    category: 'gun',
    rarity: 'rare',
    icon: '🔩',
    maxLevel: 5,
    desc: (lv) => `主枪子弹穿透僵尸 +1 次，伤害 +18%（Lv.${lv}）`
  },
  {
    id: 'gun_rapid',
    name: '狂暴连射',
    category: 'gun',
    rarity: 'common',
    icon: '⚡',
    maxLevel: 6,
    desc: (lv) => `主枪射速 +20%，暴击率 +5%（Lv.${lv}）`
  },
  {
    id: 'skill_thermobaric',
    name: '温压燃烧弹',
    category: 'skill',
    rarity: 'epic',
    icon: '🔥',
    maxLevel: 5,
    desc: (lv) =>
      lv === 1
        ? '周期性轰出温压弹，落地炸裂并留下持续燃烧的火海！'
        : `温压弹爆炸范围 +20%、火海灼烧伤害大幅提升（Lv.${lv}）`
  },
  {
    id: 'skill_cryo',
    name: '干冰急冻弹',
    category: 'skill',
    rarity: 'epic',
    icon: '❄️',
    maxLevel: 5,
    desc: (lv) =>
      lv === 1
        ? '发射穿透冰霜弹，命中僵尸造成高伤并冰冻定身！'
        : `干冰弹数量 +1，冰冻时长与冰爆伤害提升（Lv.${lv}）`
  },
  {
    id: 'skill_lightning',
    name: '电磁雷击',
    category: 'skill',
    rarity: 'epic',
    icon: '🌩️',
    maxLevel: 5,
    desc: (lv) =>
      lv === 1
        ? '召唤高压雷电劈向尸潮，引发范围麻痹与连锁电弧！'
        : `雷击次数 +1，感电麻痹与雷暴伤害大幅飙升（Lv.${lv}）`
  },
  {
    id: 'skill_truck',
    name: '装甲车碾压',
    category: 'skill',
    rarity: 'legendary',
    icon: '🚛',
    maxLevel: 5,
    desc: (lv) =>
      lv === 1
        ? '召唤重型卡通装甲车冲出防线，一路碾压并击退整列僵尸！'
        : `装甲车撞击伤害与击退飙升，出车冷却大幅缩短（Lv.${lv}）`
  },
  {
    id: 'skill_tornado',
    name: '旋风加农',
    category: 'skill',
    rarity: 'legendary',
    icon: '🌪️',
    maxLevel: 5,
    desc: (lv) =>
      lv === 1
        ? '在尸潮中释放巨型龙卷风，强力吸附周围僵尸并持续绞杀！'
        : `龙卷风持续时间、吸力范围与绞杀伤害大幅提升（Lv.${lv}）`
  },
  {
    id: 'skill_beam',
    name: '高能射线',
    category: 'skill',
    rarity: 'legendary',
    icon: '☄️',
    maxLevel: 4,
    desc: (lv) =>
      lv === 1
        ? '锁定血量最高目标，轰出贯穿整条公路的超高能激光束！'
        : `高能射线宽度与爆发伤害大幅提升，冷却缩短（Lv.${lv}）`
  },
  {
    id: 'skill_orbital',
    name: '卫星离子炮',
    category: 'skill',
    rarity: 'legendary',
    icon: '🛰️',
    maxLevel: 5,
    desc: (lv) =>
      lv === 1
        ? '召唤天基卫星离子光柱轰击尸潮密集区，造成毁灭性范围伤害！'
        : `离子光柱范围与爆发伤害大幅飙升，满级双柱连轰（Lv.${lv}）`
  },
  {
    id: 'skill_mines',
    name: '集束地雷阵',
    category: 'skill',
    rarity: 'epic',
    icon: '💣',
    maxLevel: 5,
    desc: (lv) =>
      lv === 1
        ? '在防线前方公路布设 3 枚高爆感应地雷，僵尸踩中引发连环爆炸！'
        : `每次布雷数量 +1，爆炸伤害与范围大幅提升（Lv.${lv}）`
  },
  {
    id: 'wall_repair',
    name: '防线加固修复',
    category: 'wall',
    rarity: 'common',
    icon: '🧱',
    maxLevel: 5,
    desc: (lv) => `防线最大血量 +150 并立即修复 35% 血量（Lv.${lv}）`
  },
  {
    id: 'wall_tesla',
    name: '高压电网防线',
    category: 'wall',
    rarity: 'rare',
    icon: '🛡️',
    maxLevel: 4,
    desc: (lv) => `僵尸攻击城墙时触发高压反伤电击并小幅击退（Lv.${lv}）`
  }
];

export const META_UPGRADES: MetaUpgradeDef[] = [
  {
    id: 'gunDmg',
    name: '重型枪管强化',
    icon: '🔫',
    desc: '每级永久增加 +12% 全武器与技能伤害',
    maxLevel: 12,
    baseCost: 80,
    costStep: 75
  },
  {
    id: 'wallHp',
    name: '钢筋混凝土城墙',
    icon: '🧱',
    desc: '每级永久增加 +120 防线最大血量',
    maxLevel: 12,
    baseCost: 70,
    costStep: 65
  },
  {
    id: 'crit',
    name: '爆头弱点瞄准镜',
    icon: '🎯',
    desc: '每级永久增加 +4% 暴击率与 +15% 暴击伤害',
    maxLevel: 10,
    baseCost: 100,
    costStep: 85
  },
  {
    id: 'cooldown',
    name: '战术技能充能',
    icon: '⏱️',
    desc: '每级永久缩短 -5% 所有大招冷却时间',
    maxLevel: 10,
    baseCost: 110,
    costStep: 95
  },
  {
    id: 'wallArmor',
    name: '防线减伤装甲',
    icon: '🛡️',
    desc: '每级永久减少僵尸对防线造成的 6% 伤害',
    maxLevel: 10,
    baseCost: 90,
    costStep: 80
  },
  {
    id: 'greed',
    name: '战利品回收无人机',
    icon: '💎',
    desc: '每级永久增加 +15% 战斗金币获取',
    maxLevel: 10,
    baseCost: 100,
    costStep: 90
  }
];

export function getMetaUpgradeCost(def: MetaUpgradeDef, currentLevel: number): number {
  return (def.baseCost + currentLevel * def.costStep) * 3;
}

export const BOUNTIES: BountyDef[] = [
  {
    id: 'kill_100',
    title: '初战告捷',
    desc: '累计击杀 100 只僵尸',
    reward: 120,
    check: (s) => ({ cur: s.totalKills, target: 100 })
  },
  {
    id: 'kill_1000',
    title: '尸潮收割者',
    desc: '累计击杀 1,000 只僵尸',
    reward: 350,
    check: (s) => ({ cur: s.totalKills, target: 1000 })
  },
  {
    id: 'kill_5000',
    title: '无双战神',
    desc: '累计击杀 5,000 只僵尸',
    reward: 800,
    check: (s) => ({ cur: s.totalKills, target: 5000 })
  },
  {
    id: 'wave_6',
    title: '防线守卫专家',
    desc: '单局守住第 6 波',
    reward: 250,
    check: (s) => ({ cur: s.bestWave, target: 6 })
  },
  {
    id: 'wave_15',
    title: '无尽征服者',
    desc: '单局守住第 15 波',
    reward: 600,
    check: (s) => ({ cur: s.bestWave, target: 15 })
  },
  {
    id: 'gems_5',
    title: '宝石收藏家',
    desc: '拥有 5 颗核心宝石',
    reward: 200,
    check: (s) => ({ cur: s.gems.length, target: 5 })
  },
  {
    id: 'gem_mythic',
    title: '神话降临',
    desc: '合成或抽中 1 颗神话红宝石',
    reward: 1000,
    check: (s) => ({ cur: s.gems.filter((g) => g.rarity === 'mythic').length, target: 1 })
  }
];

export const RELICS: RelicDef[] = [
  {
    id: 'blood_emblem',
    name: '嗜血徽章',
    icon: '🩸',
    clue: '累计击杀 500 只僵尸解锁',
    effectDesc: '每达成 25 连杀，自动回复 3% 防线血量',
    isUnlocked: (s) => s.totalKills >= 500
  },
  {
    id: 'lucky_dice',
    name: '幸运战术骰',
    icon: '🎲',
    clue: '拥有 5 颗以上核心宝石解锁',
    effectDesc: '每局升级免费刷新词条次数额外 +2 次',
    isUnlocked: (s) => s.gems.length >= 5
  },
  {
    id: 'overcharge_cell',
    name: '过载核电池',
    icon: '🔋',
    clue: '通关第 1 关（废弃公路）解锁',
    effectDesc: '每局开局自带 50% 战术轰炸充能',
    isUnlocked: (s) => (s.clearedStages.highway || 0) > 0
  },
  {
    id: 'permafrost_core',
    name: '永冻裂冰核',
    icon: '❄️',
    clue: '通关第 2 关（黄昏立交）解锁',
    effectDesc: '僵尸被冰冻期间承受的所有伤害额外 +25%',
    isUnlocked: (s) => (s.clearedStages.sunset || 0) > 0
  },
  {
    id: 'scorched_earth',
    name: '焦土协议',
    icon: '🔥',
    clue: '通关第 3 关（血月禁区）解锁',
    effectDesc: '温压弹与烈焰雷区的火海持续时间延长 +40%',
    isUnlocked: (s) => (s.clearedStages.bloodmoon || 0) > 0
  },
  {
    id: 'aegis_protocol',
    name: '绝对壁垒芯片',
    icon: '🛡️',
    clue: '通关第 4 关（毒雾深渊）解锁',
    effectDesc: '每局防线首次跌破 30% 时自动触发 4 秒无敌护盾并震退全场僵尸',
    isUnlocked: (s) => (s.clearedStages.toxic || 0) > 0
  },
  {
    id: 'kingslayer_crown',
    name: '弑王荆棘冠',
    icon: '👑',
    clue: '通关第 5 关（终焉尸城）解锁',
    effectDesc: '对精英突变体与尸王 BOSS 伤害永久 +25%',
    isUnlocked: (s) => (s.clearedStages.apocalypse || 0) > 0
  },
  {
    id: 'golden_compass',
    name: '黄金补给罗盘',
    icon: '🧭',
    clue: '拥有 1 颗神话红宝石解锁',
    effectDesc: '战中空投补给箱掉落频率提升 +35%',
    isUnlocked: (s) => s.gems.some((g) => g.rarity === 'mythic')
  }
];

export const DAILY_MODIFIERS: DailyModifier[] = [
  {
    id: 'hyper_cd',
    name: '极速超频日',
    desc: '我方全大招冷却 -35%，但僵尸移速 +25% · 收益 2.2x',
    zombieHpMult: 1.25,
    zombieSpdMult: 1.25,
    cdMult: 0.65,
    critBonus: 0,
    startBonusSkills: 1,
    creditMult: 2.2
  },
  {
    id: 'double_ult',
    name: '神装空降日',
    desc: '开局随机白送 2 项大招技能，但僵尸血量 +50% · 收益 2.2x',
    zombieHpMult: 1.5,
    zombieSpdMult: 1.05,
    cdMult: 0.9,
    critBonus: 0.05,
    startBonusSkills: 2,
    creditMult: 2.2
  },
  {
    id: 'crit_feast',
    name: '暴击狂欢日',
    desc: '全武器暴击率 +30%，僵尸蜂拥加速 +20% · 收益 2.2x',
    zombieHpMult: 1.35,
    zombieSpdMult: 1.2,
    cdMult: 0.85,
    critBonus: 0.3,
    startBonusSkills: 1,
    creditMult: 2.2
  }
];

export function getTodayDailyModifier(): DailyModifier {
  const dayNum = Math.floor(Date.now() / 86400000);
  return DAILY_MODIFIERS[dayNum % DAILY_MODIFIERS.length];
}
