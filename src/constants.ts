import type {
  BattlePassTier,
  BountyDef,
  DailyModifier,
  DifficultyId,
  DroneDef,
  EnchantKind,
  GearDef,
  GearEnchant,
  GearSlotId,
  GemItem,
  GemStatType,
  HeroDef,
  HeroId,
  HeroSkinDef,
  LoginRewardDef,
  MetaUpgradeDef,
  PetDef,
  PetGearDef,
  PetSkinDef,
  PetTalentDef,
  RelicDef,
  StageDef,
  TalentDef,
  UpgradeDef,
  UpgradeRarity,
  WeaponDef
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
    sprite: 'assets/hero.webp',
    startSkill: 'gun_volley',
    passiveDesc: '开局自带【枪械齐射 Lv.1】，防线最大血量 +150',
    tintHex: 0xffffff,
    ringColor: 0x38bdf8,
    unlockCost: 0,
    unlockStageIndex: 0,
    unlockCmdLv: 1
  },
  {
    id: 'pyro',
    name: '烈焰行者',
    title: '爆破专家',
    icon: '🔥',
    sprite: 'assets/hero_pyro.webp',
    startSkill: 'skill_thermobaric',
    passiveDesc: '开局自带【温压燃烧弹 Lv.1】，火焰与爆炸伤害 +25%',
    tintHex: 0xffd1b3,
    ringColor: 0xff7b00,
    unlockCost: 880,
    unlockStageIndex: 1,
    unlockCmdLv: 3
  },
  {
    id: 'frost',
    name: '极寒魅影',
    title: '控场大师',
    icon: '❄️',
    sprite: 'assets/hero_frost.webp',
    startSkill: 'skill_cryo',
    passiveDesc: '开局自带【干冰急冻弹 Lv.1】，暴击率 +12%，冰冻延长 35%',
    tintHex: 0xc2f0ff,
    ringColor: 0x7dd3fc,
    unlockCost: 1680,
    unlockStageIndex: 2,
    unlockCmdLv: 7
  },
  {
    id: 'void',
    name: '虚空游侠',
    title: '激光统帅',
    icon: '🌌',
    sprite: 'assets/hero_void.webp',
    startSkill: 'skill_beam',
    passiveDesc: '开局自带【高能射线 Lv.1】，全技能冷却 -12%，暴击伤害 +35%',
    tintHex: 0xe9d5ff,
    ringColor: 0xc084fc,
    unlockCost: 2680,
    unlockStageIndex: 4,
    unlockCmdLv: 12
  },
  {
    id: 'valkyrie',
    name: '圣翼女武神',
    title: '天基裁决',
    icon: '⚡',
    sprite: 'assets/skin_valkyrie.webp',
    startSkill: 'skill_orbital',
    passiveDesc: '开局自带【卫星离子炮 Lv.1】，暴击率 +14%，主枪穿透 +1，光束伤害 +30%',
    tintHex: 0xfef08a,
    ringColor: 0xfacc15,
    unlockCost: 3280,
    unlockStageIndex: 6,
    unlockCmdLv: 17
  },
  {
    id: 'alchemist',
    name: '剧毒生化师',
    title: '腐蚀领主',
    icon: '☣️',
    sprite: 'assets/skin_viper.webp',
    startSkill: 'skill_sawblade',
    passiveDesc: '开局自带【回旋锯刃 Lv.1】，命中附加3秒剧毒破甲（受击易伤 +18%）',
    tintHex: 0x86efac,
    ringColor: 0x4ade80,
    unlockCost: 3880,
    unlockStageIndex: 8,
    unlockCmdLv: 22
  },
  {
    id: 'sakura',
    name: '绯樱剑姬',
    title: '瞬刃武神',
    icon: '🌸',
    sprite: 'assets/hero_sakura.webp',
    startSkill: 'skill_chainblade',
    passiveDesc: '开局自带【链式光刃 Lv.1】，主枪射速 +18%，暴击率 +10%，光刃伤害 +30%',
    tintHex: 0xfda4af,
    ringColor: 0xfb7185,
    unlockCost: 4280,
    unlockStageIndex: 10,
    unlockCmdLv: 28
  },
  {
    id: 'stella',
    name: '星海歌姬',
    title: '奇点主宰',
    icon: '🔮',
    sprite: 'assets/hero_stella.webp',
    startSkill: 'skill_blackhole',
    passiveDesc: '开局自带【黑洞奇点 Lv.1】，全技能伤害 +16%，技能冷却 -10%',
    tintHex: 0xd8b4fe,
    ringColor: 0xa855f7,
    unlockCost: 4680,
    unlockStageIndex: 12,
    unlockCmdLv: 35
  },
  {
    id: 'swordlord',
    name: '青冥墨姬',
    title: '水墨剑侠',
    icon: '🎋',
    sprite: 'assets/hero_swordlord.webp',
    startSkill: 'skill_chainblade',
    passiveDesc: '开局自带【链式光刃 Lv.1】，主枪穿透 +2，光刃伤害 +35%',
    tintHex: 0x6ee7b7,
    ringColor: 0x10b981,
    unlockCost: 5280,
    unlockStageIndex: 14,
    unlockCmdLv: 36
  },
  {
    id: 'feitian',
    name: '九天霓裳',
    title: '敦煌神女',
    icon: '🦋',
    sprite: 'assets/hero_feitian.webp',
    startSkill: 'skill_orbital',
    passiveDesc: '开局自带【卫星离子炮 Lv.1】，全武器与技能伤害 +16%，光束伤害 +35%',
    tintHex: 0xfef08a,
    ringColor: 0xf59e0b,
    unlockCost: 5680,
    unlockStageIndex: 16,
    unlockCmdLv: 39
  },
  {
    id: 'wukong',
    name: '镇岳木兰',
    title: '玄甲女将',
    icon: '🔥',
    sprite: 'assets/hero_wukong.webp',
    startSkill: 'skill_meteor',
    passiveDesc: '开局自带【天火陨石雨 Lv.1】，暴击率 +16%，陨石与火焰伤害 +35%',
    tintHex: 0xfdba74,
    ringColor: 0xf97316,
    unlockCost: 6280,
    unlockStageIndex: 18,
    unlockCmdLv: 42
  },
  {
    id: 'change',
    name: '广寒月神',
    title: '月宫仙子',
    icon: '🌙',
    sprite: 'assets/hero_change.webp',
    startSkill: 'skill_cryo',
    passiveDesc: '开局自带【干冰急冻弹 Lv.1】，全技能冷却 -14%，冰霜与暴击伤害 +35%',
    tintHex: 0xe0f2fe,
    ringColor: 0x7dd3fc,
    unlockCost: 6880,
    unlockStageIndex: 20,
    unlockCmdLv: 45
  }
];

export const HERO_POSTERS: Record<HeroId, string> = {
  vanguard: 'assets/poster_vanguard.webp',
  pyro: 'assets/poster_pyro.webp',
  frost: 'assets/poster_frost.webp',
  void: 'assets/poster_void.webp',
  valkyrie: 'assets/poster_valkyrie.webp',
  alchemist: 'assets/poster_alchemist.webp',
  sakura: 'assets/poster_sakura.webp',
  stella: 'assets/poster_stella.webp',
  swordlord: 'assets/poster_swordlord.webp',
  feitian: 'assets/poster_feitian.webp',
  wukong: 'assets/poster_wukong.webp',
  change: 'assets/poster_change.webp'
};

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
    firstClearReward: 20
  },
  {
    id: 'sunset',
    index: 2,
    name: '2·黄昏立交',
    subtitle: '难度 1.35x',
    icon: '🌇',
    skyColor: 0xb4533c,
    fogColor: 0xd97746,
    groundColor: 0x3b2626,
    roadTint: 0xffdfc4,
    hpMult: 1.35,
    spawnRateMult: 1.06,
    creditMult: 1.25,
    firstClearReward: 22
  },
  {
    id: 'bloodmoon',
    index: 3,
    name: '3·血月禁区',
    subtitle: '难度 1.85x',
    icon: '🌑',
    skyColor: 0x1c1233,
    fogColor: 0x311847,
    groundColor: 0x171024,
    roadTint: 0xd4bfff,
    hpMult: 1.85,
    spawnRateMult: 1.12,
    creditMult: 1.55,
    firstClearReward: 25
  },
  {
    id: 'toxic',
    index: 4,
    name: '4·毒雾深渊',
    subtitle: '难度 2.55x',
    icon: '☣️',
    skyColor: 0x112b1f,
    fogColor: 0x1e4d36,
    groundColor: 0x102119,
    roadTint: 0xd9f99d,
    hpMult: 2.55,
    spawnRateMult: 1.18,
    creditMult: 1.9,
    firstClearReward: 28
  },
  {
    id: 'apocalypse',
    index: 5,
    name: '5·终焉尸城',
    subtitle: '难度 3.5x',
    icon: '🌋',
    skyColor: 0x2b0b12,
    fogColor: 0x521220,
    groundColor: 0x1f0a0f,
    roadTint: 0xffc2c2,
    hpMult: 3.5,
    spawnRateMult: 1.24,
    creditMult: 2.3,
    firstClearReward: 30
  },
  {
    id: 'frostland',
    index: 6,
    name: '6·极地冰原',
    subtitle: '难度 4.9x',
    icon: '🏔️',
    skyColor: 0x0c243c,
    fogColor: 0x1d4e78,
    groundColor: 0x0f2a42,
    roadTint: 0xe0f2fe,
    hpMult: 4.9,
    spawnRateMult: 1.3,
    creditMult: 2.8,
    firstClearReward: 32
  },
  {
    id: 'cybercity',
    index: 7,
    name: '7·霓虹废都',
    subtitle: '难度 6.8x',
    icon: '🌃',
    skyColor: 0x1f0c3a,
    fogColor: 0x3b126b,
    groundColor: 0x15082b,
    roadTint: 0xf5d0fe,
    hpMult: 6.8,
    spawnRateMult: 1.35,
    creditMult: 3.4,
    firstClearReward: 35
  },
  {
    id: 'voidrift',
    index: 8,
    name: '8·虚空裂隙',
    subtitle: '难度 9.5x',
    icon: '🌌',
    skyColor: 0x090514,
    fogColor: 0x1e0b36,
    groundColor: 0x06030d,
    roadTint: 0xddd6fe,
    hpMult: 9.5,
    spawnRateMult: 1.4,
    creditMult: 4.2,
    firstClearReward: 40
  }
];

export const CHAPTERS = [
  { id: 1, name: '第1章 · 废土防线', theme: 'highway' },
  { id: 2, name: '第2章 · 极寒炼狱', theme: 'frostland' },
  { id: 3, name: '第3章 · 生化深渊', theme: 'toxic' },
  { id: 4, name: '第4章 · 星际虚空', theme: 'voidrift' },
  { id: 5, name: '第5章 · 机械废墟', theme: 'cybercity' },
  { id: 6, name: '第6章 · 创世星穹', theme: 'apocalypse' },
  { id: 7, name: '第7章 · 熔岩地心', theme: 'sunset' },
  { id: 8, name: '第8章 · 维度终极', theme: 'bloodmoon' }
] as const;

// Auto-generate Chapters 2..6 (Stages 9..48) cleanly with distinct names, icons & scaling!
const EXTRA_STAGE_SPECS: [string, string, string][] = [
  ['ch2_1', '9·冰封大桥', '❄️'],
  ['ch2_2', '10·雪崩隧道', '🏔️'],
  ['ch2_3', '11·极光哨所', '🌌'],
  ['ch2_4', '12·冰川裂谷', '❄️'],
  ['ch2_5', '13·暴雪机场', '✈️'],
  ['ch2_6', '14·冻土核站', '☢️'],
  ['ch2_7', '15·零度堡垒', '🏰'],
  ['ch2_8', '16·霜龙王座', '🐉'],
  ['ch3_1', '17·毒气街区', '☣️'],
  ['ch3_2', '18·酸液工厂', '🏭'],
  ['ch3_3', '19·变异地铁', '🚇'],
  ['ch3_4', '20·瘟疫病院', '🏥'],
  ['ch3_5', '21·孢子森林', '🍄'],
  ['ch3_6', '22·辐射港口', '⚓'],
  ['ch3_7', '23·母巢核心', '🧬'],
  ['ch3_8', '24·深渊王座', '👑'],
  ['ch4_1', '25·霓虹外环', '🌃'],
  ['ch4_2', '26·量子高架', '⚡'],
  ['ch4_3', '27·轨道电梯', '🛰️'],
  ['ch4_4', '28·暗星前哨', '🌑'],
  ['ch4_5', '29·陨石长廊', '☄️'],
  ['ch4_6', '30·星门遗址', '🌀'],
  ['ch4_7', '31·虚空神殿', '🏛️'],
  ['ch4_8', '32·终焉古神', '🔥'],
  ['ch5_1', '33·铁锈船坞', '⚙️'],
  ['ch5_2', '34·熔炉车间', '🔥'],
  ['ch5_3', '35·超导隧道', '🔋'],
  ['ch5_4', '36·机甲坟场', '🤖'],
  ['ch5_5', '37·磁暴高塔', '🌩️'],
  ['ch5_6', '38·核心反应堆', '☢️'],
  ['ch5_7', '39·天网中枢', '🖥️'],
  ['ch5_8', '40·机械主宰', '🤖'],
  ['ch6_1', '41·星云长桥', '✨'],
  ['ch6_2', '42·碎星裂谷', '🌠'],
  ['ch6_3', '43·脉冲灯塔', '🔭'],
  ['ch6_4', '44·时空回廊', '⏳'],
  ['ch6_5', '45·黑洞视界', '🕳️'],
  ['ch6_6', '46·太阳圣殿', '☀️'],
  ['ch6_7', '47·创世之门', '⛩️'],
  ['ch6_8', '48·星穹原初神', '👑'],
  ['ch7_1', '49·地热裂谷', '🌋'],
  ['ch7_2', '50·黑曜石桥', '⛰️'],
  ['ch7_3', '51·岩浆海湾', '🔥'],
  ['ch7_4', '52·地心锻炉', '⚒️'],
  ['ch7_5', '53·硫磺火山口', '💨'],
  ['ch7_6', '54·炽焰祭坛', '🕯️'],
  ['ch7_7', '55·地核通道', '💥'],
  ['ch7_8', '56·炎魔古皇', '👹'],
  ['ch8_1', '57·镜像走廊', '🔮'],
  ['ch8_2', '58·量子海潮', '🌊'],
  ['ch8_3', '59·因果断层', '⚡'],
  ['ch8_4', '60·熵寂废土', '🌑'],
  ['ch8_5', '61·超维方尖碑', '🗿'],
  ['ch8_6', '62·永恒星环', '💫'],
  ['ch8_7', '63·宇宙尽头', '🌌'],
  ['ch8_8', '64·多元吞噬者', '👑']
];

EXTRA_STAGE_SPECS.forEach(([id, name, icon], i) => {
  const idx = 9 + i;
  // Calibrated playable S-curve across Stages 9..64 (10.4x -> 1,550x matching capped 5.5x crit Lv.10..Lv.50 DPS!)
  const hpMult = Math.round(9.5 * Math.pow(1.095, i + 1) * 10) / 10;
  STAGES.push({
    id,
    index: idx,
    name,
    subtitle: `难度 ${hpMult >= 1000 ? `${(hpMult / 1000).toFixed(1)}kx` : `${hpMult >= 100 ? Math.round(hpMult) : hpMult}x`}`,
    icon,
    skyColor: idx <= 16 ? 0x0c243c : idx <= 24 ? 0x112b1f : 0x090514,
    fogColor: idx <= 16 ? 0x1d4e78 : idx <= 24 ? 0x1e4d36 : 0x1e0b36,
    groundColor: 0x101828,
    roadTint: 0xffffff,
    hpMult,
    spawnRateMult: Math.min(1.65, Number((1.4 + (i + 1) * 0.0045).toFixed(2))),
    creditMult: Number((4.6 + i * 0.45).toFixed(1)),
    firstClearReward: Math.min(60, 40 + Math.floor(i / 3))
  });
});

// Progressive 20-enemy stage unlock table (inspired by 《向僵尸开炮》 gradual tactical escalation!)
export interface StageEnemyUnlockEntry {
  kind:
    | 'walker'
    | 'runner'
    | 'bucket'
    | 'bat'
    | 'splitter'
    | 'spitter'
    | 'boomer'
    | 'shieldbearer'
    | 'frostling'
    | 'healer'
    | 'acidbug'
    | 'drone_enemy'
    | 'stalker'
    | 'bannerman'
    | 'assassin'
    | 'reflector'
    | 'jammer'
    | 'wyvern'
    | 'necro'
    | 'juggernaut';
  unlockStage: number;
  minWave: number;
  weight: number;
  isEliteCandidate?: boolean;
}

export const STAGE_ENEMY_ROSTER: StageEnemyUnlockEntry[] = [
  { kind: 'walker', unlockStage: 1, minWave: 1, weight: 32 },
  { kind: 'runner', unlockStage: 1, minWave: 2, weight: 14 },
  { kind: 'bucket', unlockStage: 1, minWave: 3, weight: 10, isEliteCandidate: true },
  { kind: 'bat', unlockStage: 2, minWave: 2, weight: 11 },
  { kind: 'splitter', unlockStage: 2, minWave: 3, weight: 8, isEliteCandidate: true },
  { kind: 'spitter', unlockStage: 3, minWave: 3, weight: 7 },
  { kind: 'boomer', unlockStage: 3, minWave: 4, weight: 7, isEliteCandidate: true },
  { kind: 'shieldbearer', unlockStage: 4, minWave: 3, weight: 7, isEliteCandidate: true },
  { kind: 'frostling', unlockStage: 4, minWave: 4, weight: 6 },
  { kind: 'healer', unlockStage: 5, minWave: 4, weight: 5 },
  { kind: 'acidbug', unlockStage: 5, minWave: 3, weight: 6 },
  { kind: 'drone_enemy', unlockStage: 6, minWave: 4, weight: 6 },
  { kind: 'stalker', unlockStage: 6, minWave: 4, weight: 6 },
  { kind: 'bannerman', unlockStage: 7, minWave: 5, weight: 4.5, isEliteCandidate: true },
  { kind: 'assassin', unlockStage: 7, minWave: 5, weight: 4.5 },
  { kind: 'reflector', unlockStage: 8, minWave: 5, weight: 4, isEliteCandidate: true },
  { kind: 'jammer', unlockStage: 8, minWave: 5, weight: 4, isEliteCandidate: true },
  { kind: 'wyvern', unlockStage: 9, minWave: 5, weight: 3.5, isEliteCandidate: true },
  { kind: 'necro', unlockStage: 9, minWave: 6, weight: 3 },
  { kind: 'juggernaut', unlockStage: 10, minWave: 6, weight: 3, isEliteCandidate: true }
];

export function getStageEnemyIntel(stageIndex: number): { badge: string; summary: string; tip: string } {
  const map: Record<number, { badge: string; summary: string; tip: string }> = {
    1: { badge: '新手教学', summary: '地面尸潮（行尸 · 疾跑 · 铁桶）', tip: '推荐穿透与群体 AOE' },
    2: { badge: '🆕 空军首现', summary: '✈️夜翼蝠群 · 分裂软泥', tip: '必带对空(电磁/旋风/加特林)' },
    3: { badge: '🆕 远程自爆', summary: '酸液喷吐 · 自爆胖子(火免)', tip: '优先点杀胖子防炸防线' },
    4: { badge: '🆕 盾兵冰免', summary: '重盾兵 · ✈️极寒冰尸(冰免)', tip: '火/电破盾 · 冰伤对冰尸无效' },
    5: { badge: '🆕 治疗毒虫', summary: '医疗尸医 · 酸液毒虫(毒免)', tip: '狙击/射线优先切后排奶妈' },
    6: { badge: '🆕 空袭隐身', summary: '✈️自爆无人机 · 隐身潜行', tip: '范围技能/真视宝石克隐身' },
    7: { badge: '🆕 战旗刺客', summary: '战旗督军(狂暴) · 闪现刺客', tip: '备好冰冻/电击控场防切线' },
    8: { badge: '🆕 章节大考', summary: '光盾反伤 · ✈️电磁干扰(减射速)', tip: '技能破盾 · 优先清理干扰者' },
    9: { badge: '🆕 翼龙死灵', summary: '✈️深渊翼龙(空盾) · ✈️死灵召唤', tip: '强化对空爆发压制召唤海' },
    10: { badge: '🆕 全20怪齐聚', summary: '重甲泰坦(霸体免控) 登场！', tip: '高额破甲与元素融合决胜' }
  };
  if (map[stageIndex]) return map[stageIndex];
  if (stageIndex <= 16) return { badge: '❄️ 极寒战区', summary: '全20种空地混编 · 冰免频繁', tip: '推荐烈焰+电磁双体系' };
  if (stageIndex <= 24) return { badge: '☣️ 生化深渊', summary: '全20种混编 · 毒免/医疗密集', tip: '推荐穿透狙击与破甲宝石' };
  if (stageIndex <= 32) return { badge: '🌌 虚空裂隙', summary: '隐身/反伤/干扰高压突袭', tip: '推荐融合大招+真视/冷却' };
  return { badge: '👑 终极战区', summary: '全20种高阶空地精英联合进攻', tip: '满配融合流与高星宝石决胜' };
}

export const BOSS_ROSTER_16 = [
  { name: '🔥 暴君尸王 · 火抗35%', trait: 'fire_res', shield: 0.15, orbs: 2, spd: 195 },
  { name: '💢 狂暴屠夫 · 弱雷电', trait: 'elec_weak', shield: 0.1, orbs: 2, spd: 200 },
  { name: '⚡ 雷霆机甲尸王 · 高能护盾', trait: 'shield', shield: 0.35, orbs: 3, spd: 245 },
  { name: '👑 终焉尸王 · 全能统领', trait: 'none', shield: 0.25, orbs: 3, spd: 220 },
  { name: '❄️ 极地霜龙 · 冰抗35%', trait: 'ice_res', shield: 0.25, orbs: 3, spd: 215 },
  { name: '❄️ 冰甲巨像 · 极厚护盾', trait: 'shield', shield: 0.45, orbs: 2, spd: 190 },
  { name: '🔥 霜火魔导 · 双元素弹幕', trait: 'fire_res', shield: 0.2, orbs: 3, spd: 230 },
  { name: '👑 零度领主 · 极寒霸主', trait: 'ice_res', shield: 0.3, orbs: 3, spd: 225 },
  { name: '☣️ 剧毒母皇 · 酸液狂潮', trait: 'none', shield: 0.2, orbs: 3, spd: 210 },
  { name: '🦖 腐蚀巨兽 · 弱雷电', trait: 'elec_weak', shield: 0.25, orbs: 2, spd: 215 },
  { name: '☠️ 瘟疫领主 · 极速突袭', trait: 'none', shield: 0.2, orbs: 3, spd: 240 },
  { name: '👑 深渊暴君 · 终极变异', trait: 'fire_res', shield: 0.35, orbs: 3, spd: 230 },
  { name: '🌑 暗星收割者 · 弱雷电', trait: 'elec_weak', shield: 0.3, orbs: 3, spd: 250 },
  { name: '🌀 虚空行者 · 高能护盾', trait: 'shield', shield: 0.48, orbs: 3, spd: 245 },
  { name: '🤖 灭世机神 · 四连弹幕', trait: 'shield', shield: 0.4, orbs: 4, spd: 255 },
  { name: '🌌 终焉古神 · 灭世之主', trait: 'none', shield: 0.5, orbs: 4, spd: 260 },
  { name: '⚙️ 炼狱锻造者 · 火抗35%', trait: 'fire_res', shield: 0.42, orbs: 3, spd: 235 },
  { name: '🌩️ 磁暴巨神 · 高能护盾', trait: 'shield', shield: 0.55, orbs: 4, spd: 250 },
  { name: '🖥️ 天网核心 · 弱雷电', trait: 'elec_weak', shield: 0.45, orbs: 4, spd: 265 },
  { name: '🤖 机械霸主 · 装甲狂潮', trait: 'shield', shield: 0.52, orbs: 4, spd: 245 },
  { name: '🌠 碎星魔龙 · 冰抗35%', trait: 'ice_res', shield: 0.48, orbs: 4, spd: 255 },
  { name: '🕳️ 奇点吞噬者 · 虚空弹幕', trait: 'none', shield: 0.55, orbs: 5, spd: 265 },
  { name: '☀️ 烈阳裁决者 · 火抗35%', trait: 'fire_res', shield: 0.58, orbs: 5, spd: 260 },
  { name: '👑 星穹原初神 · 创世终焉', trait: 'shield', shield: 0.65, orbs: 5, spd: 275 },
  { name: '🌋 熔岩泰坦 · 火抗35%', trait: 'fire_res', shield: 0.55, orbs: 4, spd: 240 },
  { name: '⚒️ 地核铁匠 · 高能护盾', trait: 'shield', shield: 0.6, orbs: 4, spd: 245 },
  { name: '🔥 炼狱炎龙 · 双倍弹幕', trait: 'fire_res', shield: 0.52, orbs: 5, spd: 260 },
  { name: '👹 炎魔古皇 · 终极焚灭', trait: 'fire_res', shield: 0.62, orbs: 5, spd: 265 },
  { name: '🔮 镜像幻影 · 弱雷电', trait: 'elec_weak', shield: 0.58, orbs: 5, spd: 275 },
  { name: '🗿 方尖碑守卫 · 绝对护盾', trait: 'shield', shield: 0.7, orbs: 5, spd: 250 },
  { name: '💫 永恒星皇 · 冰抗35%', trait: 'ice_res', shield: 0.65, orbs: 5, spd: 275 },
  { name: '👑 多元吞噬者 · 维度霸主', trait: 'shield', shield: 0.72, orbs: 6, spd: 285 }
] as const;

export const GEAR_SLOTS: GearDef[] = [
  { id: 'weapon', name: '脉冲步枪', icon: '🔫', statLabel: (lv) => `全伤 +${lv * 6}%` },
  { id: 'helmet', name: '战术头盔', icon: '⛑️', statLabel: (lv) => `暴伤 +${(lv * 4.5).toFixed(0)}%` },
  { id: 'armor', name: '外骨骼甲', icon: '🛡️', statLabel: (lv) => `防线 +${lv * 90}` },
  { id: 'gloves', name: '瞄准护臂', icon: '🧤', statLabel: (lv) => `暴击 +${lv}%` },
  { id: 'boots', name: '推进战靴', icon: '⚡', statLabel: (lv) => `冷却 -${Math.min(25, lv * 0.5).toFixed(1)}%` },
  { id: 'core', name: '聚变核心', icon: '⚛️', statLabel: (lv) => `首领伤 +${lv * 8}%` }
];

export const GEAR_MAX_LEVEL = 50;

export function getGearUpgradeCost(lv: number): number {
  return 180 + lv * 140 + lv * lv * 18;
}

export interface FiveTierMeta {
  tierIndex: number; // 0..4
  prefix: string;
  tierLabel: string;
  rarityClass: string;
}

export function getFiveTierMeta(lv: number, maxLv: number): FiveTierMeta {
  if (lv <= 0) {
    return { tierIndex: 0, prefix: '制式', tierLabel: '🔷经典', rarityClass: '' };
  }
  const ratio = lv / Math.max(1, maxLv);
  if (ratio > 0.8) {
    return { tierIndex: 4, prefix: '创世', tierLabel: '👑典藏', rarityClass: 'rarity-collector' };
  }
  if (ratio > 0.6) {
    return { tierIndex: 3, prefix: '星陨', tierLabel: '❤️神话', rarityClass: 'rarity-mythic' };
  }
  if (ratio > 0.4) {
    return { tierIndex: 2, prefix: '苍穹', tierLabel: '🧡传说', rarityClass: 'rarity-legendary' };
  }
  if (ratio > 0.2) {
    return { tierIndex: 1, prefix: '精工', tierLabel: '💜史诗', rarityClass: 'rarity-epic' };
  }
  return { tierIndex: 0, prefix: '制式', tierLabel: '🔷经典', rarityClass: 'rarity-rare' };
}

export function getGearRarity(lv: number): UpgradeRarity {
  if (lv > 40) return 'mythic';
  if (lv > 30) return 'mythic';
  if (lv > 20) return 'legendary';
  if (lv > 10) return 'epic';
  return 'rare';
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
  if (minLv >= 50) return 5;
  if (minLv >= 40) return 4;
  if (minLv >= 30) return 3;
  if (minLv >= 20) return 2;
  if (minLv >= 10) return 1;
  return 0;
}

export const LOGIN_REWARDS_7D: LoginRewardDef[] = [
  { day: 1, icon: '💰', label: '1,200金币', gold: 1200 },
  { day: 2, icon: '💎', label: '60钻石', diamonds: 60 },
  { day: 3, icon: '🧡', label: '传说宝石', gemRarity: 'epic' },
  { day: 4, icon: '💰', label: '2,800金币', gold: 2800 },
  { day: 5, icon: '💎', label: '120钻石', diamonds: 120 },
  { day: 6, icon: '❤️', label: '神话宝石', gemRarity: 'legendary' },
  { day: 7, icon: '👑', label: '典藏星核', gemRarity: 'mythic' }
];

export const LOGIN_REWARDS_28D: LoginRewardDef[] = Array.from({ length: 28 }, (_, idx) => {
  const day = idx + 1;
  if (day === 7) return { day, icon: '🧡', label: '传说+80钻', diamonds: 80, gemRarity: 'epic' };
  if (day === 14) return { day, icon: '❤️', label: '神话+120钻', diamonds: 120, gemRarity: 'legendary' };
  if (day === 21) return { day, icon: '🔥', label: '50炉+160钻', diamonds: 160, smeltFire: 50 };
  if (day === 28) return { day, icon: '👑', label: '典藏+260钻', diamonds: 260, gemRarity: 'mythic' };
  if (day % 4 === 1) return { day, icon: '💰', label: `${1200 + idx * 45}金`, gold: 1200 + idx * 45 };
  if (day % 4 === 2) return { day, icon: '🔥', label: '20炉火', smeltFire: 20 };
  if (day % 4 === 3) return { day, icon: '🎖️', label: '200战令', passXp: 200 };
  return { day, icon: '💎', label: '25钻石', diamonds: 25 };
});

export const SKILL_MASTERY_LIST = [
  { id: 'skill_thermobaric', name: '温压燃烧弹', icon: '🔥', label: '🔥 温压燃烧弹' },
  { id: 'skill_cryo', name: '干冰急冻弹', icon: '❄️', label: '❄️ 干冰急冻弹' },
  { id: 'skill_lightning', name: '电磁雷击', icon: '🌩️', label: '🌩️ 电磁雷击' },
  { id: 'skill_truck', name: '装甲车碾压', icon: '🚛', label: '🚛 装甲车碾压' },
  { id: 'skill_tornado', name: '旋风加农', icon: '🌪️', label: '🌪️ 旋风加农' },
  { id: 'skill_beam', name: '高能射线', icon: '☄️', label: '☄️ 高能射线' },
  { id: 'skill_orbital', name: '卫星离子炮', icon: '🛰️', label: '🛰️ 卫星离子炮' },
  { id: 'skill_mines', name: '集束地雷阵', icon: '💣', label: '💣 集束地雷阵' },
  { id: 'skill_sawblade', name: '回旋锯刃', icon: '🌀', label: '🌀 回旋锯刃' },
  { id: 'skill_blackhole', name: '黑洞奇点', icon: '🌌', label: '🌌 黑洞奇点' },
  { id: 'skill_meteor', name: '天火陨石雨', icon: '☄️', label: '☄️ 天火陨石雨' },
  { id: 'skill_chainblade', name: '链式光刃', icon: '⚡', label: '⚡ 链式光刃' }
] as const;

export const SKILL_MASTERY_MAX = 25;

export function getSkillMasteryCost(lv: number): number {
  return 260 + lv * 220 + lv * lv * 16;
}

export function createGemByStatAndRarity(stat: GemStatType, rarity: UpgradeRarity): GemItem {
  const multMap: Record<UpgradeRarity, number> = {
    common: 1,
    rare: 1.45,
    epic: 2.0,
    legendary: 2.8,
    mythic: 3.8
  };
  const mult = multMap[rarity];
  const templates: { stat: GemStatType; name: string; base: number; fmt: (v: number) => string }[] = [
    { stat: 'gunDmg', name: '狂怒红宝石', base: 10, fmt: (v) => `全武器与技能伤害 +${v}%` },
    { stat: 'critRate', name: '鹰眼黄宝石', base: 5, fmt: (v) => `暴击率 +${v}%` },
    { stat: 'cooldown', name: '时空蓝宝石', base: 6, fmt: (v) => `全大招冷却缩短 -${v}%` },
    { stat: 'bossDmg', name: '弑君紫宝石', base: 18, fmt: (v) => `对尸王BOSS伤害 +${v}%` },
    { stat: 'wallKillHeal', name: '生命绿宝石', base: 2, fmt: (v) => `击杀僵尸回防线血量 +${v}` },
    { stat: 'wallArmor', name: '泰坦青宝石', base: 7, fmt: (v) => `防线受击伤害减免 -${v}%` },
    { stat: 'startPierce', name: '破甲棱晶', base: 1, fmt: (v) => `主枪初始穿透 +${v}` },
    { stat: 'armorBreak', name: '裂盾琥珀晶', base: 12, fmt: (v) => `无视护甲与元素抗性 +${v}%` },
    { stat: 'trueSight', name: '真视星瞳晶', base: 15, fmt: (v) => `无视闪避 +${v}%（克刺客）` }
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
    common: '经典',
    rare: '史诗',
    epic: '传说',
    legendary: '神话',
    mythic: '典藏'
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
    { kind: 'vamp', icon: '❤️', name: '嗜血', base: 1, fmt: (v) => `击杀回血 +${v}` },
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
  // ===== 🛡️ 雷霆先锋 专属皮肤 =====
  {
    id: 'vanguard_default',
    heroId: 'vanguard',
    name: '标准先锋甲',
    icon: '🛡️',
    sprite: 'assets/hero.webp',
    cost: 0,
    bonusDesc: '雷霆先锋经典制式战甲',
    cssFilter: 'none',
    haloColor: '#38bdf8',
    bulletColor: '#38bdf8',
    dmgBonus: 0,
    critBonus: 0,
    cdBonus: 0,
    wallBonus: 0
  },
  {
    id: 'vanguard_classic',
    heroId: 'vanguard',
    name: '苍穹先锋',
    icon: '🔷',
    tier: 'classic',
    unlockCmdLv: 2,
    sprite: 'assets/skin_vanguard_classic.webp',
    battleBackSprite: 'assets/skin_vanguard_classic_back.webp',
    cost: 680,
    bonusDesc: '【苍穹星装】全伤 +8% · 暴击 +2% · 防线 +80',
    cssFilter: 'none',
    haloColor: '#38bdf8',
    bulletColor: '#7dd3fc',
    dmgBonus: 0.08,
    critBonus: 0.02,
    cdBonus: 0,
    wallBonus: 80
  },
  {
    id: 'golden_valkyrie',
    heroId: 'vanguard',
    name: '圣殿骑士长',
    icon: '⚔️',
    tier: 'epic',
    unlockCmdLv: 5,
    sprite: 'assets/skin_vanguard_knight.webp',
    battleBackSprite: 'assets/skin_vanguard_knight_back.webp',
    cost: 1280,
    bonusDesc: '全武器与技能伤害 +14% · 圣殿十字能源弹道',
    cssFilter: 'none',
    haloColor: '#ffd43b',
    bulletColor: '#ffd43b',
    dmgBonus: 0.14,
    critBonus: 0.03,
    cdBonus: 0,
    wallBonus: 120
  },
  {
    id: 'cyber_phantom',
    heroId: 'vanguard',
    name: '霓虹幻影',
    icon: '⚡',
    tier: 'legendary',
    unlockCmdLv: 10,
    sprite: 'assets/skin_phantom.webp',
    battleBackSprite: 'assets/skin_phantom_back.webp',
    cost: 2280,
    bonusDesc: '全伤 +18% · 冷却 -10% · 暴击 +5% · 赛博霓虹弹道',
    cssFilter: 'none',
    haloColor: '#c084fc',
    bulletColor: '#e879f9',
    dmgBonus: 0.18,
    critBonus: 0.05,
    cdBonus: 0.1,
    wallBonus: 150
  },
  {
    id: 'vanguard_mythic_red',
    heroId: 'vanguard',
    name: '赤霄天将',
    icon: '❤️',
    tier: 'mythic',
    unlockCmdLv: 18,
    sprite: 'assets/skin_vanguard_mythic_red.webp',
    battleBackSprite: 'assets/skin_vanguard_mythic_red_back.webp',
    cost: 4680,
    bonusDesc: '【星穹赤金神话】全伤 +21% · 暴击 +6% · 冷却 -7% · 防线 +260',
    cssFilter: 'none',
    haloColor: '#f43f5e',
    bulletColor: '#fb7185',
    dmgBonus: 0.21,
    critBonus: 0.06,
    cdBonus: 0.07,
    wallBonus: 260
  },
  {
    id: 'vanguard_mythic',
    heroId: 'vanguard',
    name: '星穹统帅·典藏',
    icon: '👑',
    tier: 'collector',
    unlockCmdLv: 25,
    fullPoster: 'assets/poster_vanguard.webp',
    sprite: 'assets/poster_vanguard.webp',
    battleBackSprite: 'assets/skin_vanguard_mythic_back.webp',
    cost: 6880,
    bonusDesc: '【2.5D真人至臻典藏】全伤 +26% · 暴击 +8% · 冷却 -8% · 防线 +380',
    cssFilter: 'none',
    haloColor: '#ffd43b',
    bulletColor: '#38bdf8',
    dmgBonus: 0.26,
    critBonus: 0.08,
    cdBonus: 0.08,
    wallBonus: 380
  },

  // ===== 🔥 烈焰行者 专属皮肤 =====
  {
    id: 'pyro_default',
    heroId: 'pyro',
    name: '赤焰爆破甲',
    icon: '🔥',
    sprite: 'assets/hero_pyro.webp',
    cost: 0,
    bonusDesc: '烈焰行者经典爆破战甲',
    cssFilter: 'none',
    haloColor: '#ff7b00',
    bulletColor: '#fb923c',
    dmgBonus: 0,
    critBonus: 0,
    cdBonus: 0,
    wallBonus: 0
  },
  {
    id: 'pyro_classic',
    heroId: 'pyro',
    name: '苍穹爆破',
    icon: '🔷',
    tier: 'classic',
    unlockCmdLv: 4,
    sprite: 'assets/skin_pyro_classic.webp',
    battleBackSprite: 'assets/skin_pyro_classic_back.webp',
    cost: 780,
    bonusDesc: '【苍穹星装】全伤 +8% · 暴击 +2% · 防线 +80',
    cssFilter: 'none',
    haloColor: '#38bdf8',
    bulletColor: '#7dd3fc',
    dmgBonus: 0.08,
    critBonus: 0.02,
    cdBonus: 0,
    wallBonus: 80
  },
  {
    id: 'crimson_reaper',
    heroId: 'pyro',
    name: '猩红死神',
    icon: '❤️',
    tier: 'epic',
    unlockCmdLv: 6,
    sprite: 'assets/skin_reaper.webp',
    battleBackSprite: 'assets/skin_reaper_back.webp',
    cost: 1480,
    bonusDesc: '全伤 +12% · 暴击 +4% · 猩红恶魔翼弹道',
    cssFilter: 'none',
    haloColor: '#ff2e4c',
    bulletColor: '#ff4757',
    dmgBonus: 0.12,
    critBonus: 0.04,
    cdBonus: 0,
    wallBonus: 120
  },
  {
    id: 'pyro_inferno_lord',
    heroId: 'pyro',
    name: '熔岩魔神',
    icon: '🌋',
    tier: 'legendary',
    unlockCmdLv: 12,
    sprite: 'assets/skin_pyro_demon.webp',
    battleBackSprite: 'assets/skin_pyro_demon_back.webp',
    cost: 2680,
    bonusDesc: '全伤 +18% · 暴击 +6% · 熔岩恶魔双炮形态',
    cssFilter: 'none',
    haloColor: '#f59e0b',
    bulletColor: '#fbbf24',
    dmgBonus: 0.18,
    critBonus: 0.06,
    cdBonus: 0,
    wallBonus: 180
  },
  {
    id: 'pyro_mythic_red',
    heroId: 'pyro',
    name: '祝融炎帝',
    icon: '❤️',
    tier: 'mythic',
    unlockCmdLv: 20,
    sprite: 'assets/skin_pyro_mythic_red.webp',
    battleBackSprite: 'assets/skin_pyro_mythic_red_back.webp',
    cost: 4880,
    bonusDesc: '【星穹赤金神话】全伤 +21% · 暴击 +6% · 冷却 -7% · 防线 +270',
    cssFilter: 'none',
    haloColor: '#f43f5e',
    bulletColor: '#fb7185',
    dmgBonus: 0.21,
    critBonus: 0.06,
    cdBonus: 0.07,
    wallBonus: 270
  },
  {
    id: 'pyro_mythic',
    heroId: 'pyro',
    name: '焚天炎帝·典藏',
    icon: '👑',
    tier: 'collector',
    unlockCmdLv: 28,
    fullPoster: 'assets/poster_pyro.webp',
    sprite: 'assets/poster_pyro.webp',
    battleBackSprite: 'assets/skin_pyro_mythic_back.webp',
    cost: 6880,
    bonusDesc: '【2.5D真人至臻典藏】全伤 +26% · 暴击 +8% · 冷却 -8% · 防线 +380',
    cssFilter: 'none',
    haloColor: '#ff7b00',
    bulletColor: '#fb923c',
    dmgBonus: 0.26,
    critBonus: 0.08,
    cdBonus: 0.08,
    wallBonus: 380
  },

  // ===== ❄️ 极寒魅影 专属皮肤 =====
  {
    id: 'frost_default',
    heroId: 'frost',
    name: '冰霜潜行装',
    icon: '❄️',
    sprite: 'assets/hero_frost.webp',
    cost: 0,
    bonusDesc: '极寒魅影经典冰晶战甲',
    cssFilter: 'none',
    haloColor: '#7dd3fc',
    bulletColor: '#7dd3fc',
    dmgBonus: 0,
    critBonus: 0,
    cdBonus: 0,
    wallBonus: 0
  },
  {
    id: 'frost_classic',
    heroId: 'frost',
    name: '苍穹冰姬',
    icon: '🔷',
    tier: 'classic',
    unlockCmdLv: 8,
    sprite: 'assets/skin_frost_classic.webp',
    battleBackSprite: 'assets/skin_frost_classic_back.webp',
    cost: 880,
    bonusDesc: '【苍穹星装】全伤 +9% · 暴击 +2% · 防线 +90',
    cssFilter: 'none',
    haloColor: '#38bdf8',
    bulletColor: '#7dd3fc',
    dmgBonus: 0.09,
    critBonus: 0.02,
    cdBonus: 0,
    wallBonus: 90
  },
  {
    id: 'frost_queen',
    heroId: 'frost',
    name: '极地冰皇',
    icon: '👑',
    tier: 'epic',
    unlockCmdLv: 8,
    sprite: 'assets/skin_frostqueen.webp',
    battleBackSprite: 'assets/skin_frostqueen_back.webp',
    cost: 1680,
    bonusDesc: '全伤 +12% · 暴击 +4% · 冷却 -3% · 六翼晶蓝光环',
    cssFilter: 'none',
    haloColor: '#7dd3fc',
    bulletColor: '#bae6fd',
    dmgBonus: 0.12,
    critBonus: 0.04,
    cdBonus: 0.03,
    wallBonus: 120
  },
  {
    id: 'frost_aurora',
    heroId: 'frost',
    name: '星夜冰魔女',
    icon: '🔮',
    tier: 'legendary',
    unlockCmdLv: 14,
    sprite: 'assets/skin_frost_witch.webp',
    battleBackSprite: 'assets/skin_frost_witch_back.webp',
    cost: 2980,
    bonusDesc: '全伤 +18% · 暴击 +6% · 冷却 -5% · 星夜冰晶魔导法杖',
    cssFilter: 'none',
    haloColor: '#7dd3fc',
    bulletColor: '#bae6fd',
    dmgBonus: 0.18,
    critBonus: 0.06,
    cdBonus: 0.05,
    wallBonus: 180
  },
  {
    id: 'frost_mythic_red',
    heroId: 'frost',
    name: '玄霜神女',
    icon: '❤️',
    tier: 'mythic',
    unlockCmdLv: 22,
    sprite: 'assets/skin_frost_mythic_red.webp',
    battleBackSprite: 'assets/skin_frost_mythic_red_back.webp',
    cost: 5080,
    bonusDesc: '【星穹赤金神话】全伤 +22% · 暴击 +7% · 冷却 -7% · 防线 +280',
    cssFilter: 'none',
    haloColor: '#f43f5e',
    bulletColor: '#fb7185',
    dmgBonus: 0.22,
    critBonus: 0.07,
    cdBonus: 0.07,
    wallBonus: 280
  },
  {
    id: 'frost_mythic',
    heroId: 'frost',
    name: '极光女皇·典藏',
    icon: '👑',
    tier: 'collector',
    unlockCmdLv: 31,
    fullPoster: 'assets/poster_frost.webp',
    sprite: 'assets/poster_frost.webp',
    battleBackSprite: 'assets/skin_frost_mythic_back.webp',
    cost: 6880,
    bonusDesc: '【2.5D真人至臻典藏】全伤 +26% · 暴击 +10% · 冷却 -10% · 防线 +380',
    cssFilter: 'none',
    haloColor: '#7dd3fc',
    bulletColor: '#bae6fd',
    dmgBonus: 0.26,
    critBonus: 0.1,
    cdBonus: 0.1,
    wallBonus: 380
  },

  // ===== 🌌 虚空游侠 专属皮肤 =====
  {
    id: 'void_default',
    heroId: 'void',
    name: '暗星游侠装',
    icon: '🌌',
    sprite: 'assets/hero_void.webp',
    cost: 0,
    bonusDesc: '虚空游侠经典星穹战甲',
    cssFilter: 'none',
    haloColor: '#c084fc',
    bulletColor: '#c084fc',
    dmgBonus: 0,
    critBonus: 0,
    cdBonus: 0,
    wallBonus: 0
  },
  {
    id: 'void_classic',
    heroId: 'void',
    name: '苍穹星狙',
    icon: '🔷',
    tier: 'classic',
    unlockCmdLv: 13,
    sprite: 'assets/skin_void_classic.webp',
    battleBackSprite: 'assets/skin_void_classic_back.webp',
    cost: 980,
    bonusDesc: '【苍穹星装】全伤 +9% · 暴击 +3% · 防线 +90',
    cssFilter: 'none',
    haloColor: '#38bdf8',
    bulletColor: '#7dd3fc',
    dmgBonus: 0.09,
    critBonus: 0.03,
    cdBonus: 0,
    wallBonus: 90
  },
  {
    id: 'emerald_viper',
    heroId: 'void',
    name: '暗影幽魂',
    icon: '🥷',
    tier: 'epic',
    unlockCmdLv: 15,
    sprite: 'assets/skin_void_assassin.webp',
    battleBackSprite: 'assets/skin_void_assassin_back.webp',
    cost: 1980,
    bonusDesc: '全伤 +16% · 暴击 +5% · 幽冥暗杀狙形态',
    cssFilter: 'none',
    haloColor: '#a855f7',
    bulletColor: '#d8b4fe',
    dmgBonus: 0.16,
    critBonus: 0.05,
    cdBonus: 0.04,
    wallBonus: 180
  },
  {
    id: 'void_emperor',
    heroId: 'void',
    name: '虚空机甲皇',
    icon: '👑',
    tier: 'legendary',
    unlockCmdLv: 16,
    sprite: 'assets/skin_voidemperor.webp',
    battleBackSprite: 'assets/skin_voidemperor_back.webp',
    cost: 3480,
    bonusDesc: '全伤 +20% · 防线 +300 · 虚空紫金星环',
    cssFilter: 'none',
    haloColor: '#a855f7',
    bulletColor: '#c084fc',
    dmgBonus: 0.2,
    critBonus: 0.05,
    cdBonus: 0.06,
    wallBonus: 300
  },
  {
    id: 'void_mythic_red',
    heroId: 'void',
    name: '紫微星君',
    icon: '❤️',
    tier: 'mythic',
    unlockCmdLv: 25,
    sprite: 'assets/skin_void_mythic_red.webp',
    battleBackSprite: 'assets/skin_void_mythic_red_back.webp',
    cost: 5280,
    bonusDesc: '【星穹赤金神话】全伤 +22% · 暴击 +7% · 冷却 -8% · 防线 +290',
    cssFilter: 'none',
    haloColor: '#f43f5e',
    bulletColor: '#fb7185',
    dmgBonus: 0.22,
    critBonus: 0.07,
    cdBonus: 0.08,
    wallBonus: 290
  },
  {
    id: 'void_mythic',
    heroId: 'void',
    name: '暗星神使·典藏',
    icon: '👑',
    tier: 'collector',
    unlockCmdLv: 34,
    fullPoster: 'assets/poster_void.webp',
    sprite: 'assets/poster_void.webp',
    battleBackSprite: 'assets/skin_void_mythic_back.webp',
    cost: 7280,
    bonusDesc: '【2.5D真人至臻典藏】全伤 +28% · 暴击 +8% · 冷却 -10% · 防线 +420',
    cssFilter: 'none',
    haloColor: '#c084fc',
    bulletColor: '#e879f9',
    dmgBonus: 0.28,
    critBonus: 0.08,
    cdBonus: 0.1,
    wallBonus: 420
  },

  // ===== ⚡ 圣翼女武神 专属皮肤 =====
  {
    id: 'valkyrie_default',
    heroId: 'valkyrie',
    name: '圣翼裁决甲',
    icon: '⚡',
    sprite: 'assets/skin_valkyrie.webp',
    cost: 0,
    bonusDesc: '圣翼女武神经典炽金天基翼装',
    cssFilter: 'none',
    haloColor: '#facc15',
    bulletColor: '#fef08a',
    dmgBonus: 0,
    critBonus: 0,
    cdBonus: 0,
    wallBonus: 0
  },
  {
    id: 'valkyrie_classic',
    heroId: 'valkyrie',
    name: '苍穹圣翼',
    icon: '🔷',
    tier: 'classic',
    unlockCmdLv: 18,
    sprite: 'assets/skin_valkyrie_classic.webp',
    battleBackSprite: 'assets/skin_valkyrie_classic_back.webp',
    cost: 1080,
    bonusDesc: '【苍穹星装】全伤 +10% · 暴击 +3% · 防线 +100',
    cssFilter: 'none',
    haloColor: '#38bdf8',
    bulletColor: '#7dd3fc',
    dmgBonus: 0.1,
    critBonus: 0.03,
    cdBonus: 0,
    wallBonus: 100
  },
  {
    id: 'valkyrie_solar',
    heroId: 'valkyrie',
    name: '暗黑堕天使',
    icon: '🖤',
    tier: 'epic',
    unlockCmdLv: 19,
    sprite: 'assets/skin_valkyrie_fallen.webp',
    battleBackSprite: 'assets/skin_valkyrie_fallen_back.webp',
    cost: 2180,
    bonusDesc: '全伤 +16% · 暴击 +6% · 暗黑堕天使羽翼炮',
    cssFilter: 'none',
    haloColor: '#fb7185',
    bulletColor: '#fda4af',
    dmgBonus: 0.16,
    critBonus: 0.06,
    cdBonus: 0.03,
    wallBonus: 160
  },
  {
    id: 'valkyrie_seraph',
    heroId: 'valkyrie',
    name: '苍穹六翼神',
    icon: '👼',
    tier: 'legendary',
    unlockCmdLv: 23,
    sprite: 'assets/skin_valkyrie_seraph.webp',
    battleBackSprite: 'assets/skin_valkyrie_seraph_back.webp',
    cost: 3680,
    bonusDesc: '全伤 +20% · 冷却 -7% · 防线 +260 · 六翼圣光形态',
    cssFilter: 'none',
    haloColor: '#38bdf8',
    bulletColor: '#7dd3fc',
    dmgBonus: 0.2,
    critBonus: 0.06,
    cdBonus: 0.07,
    wallBonus: 260
  },
  {
    id: 'valkyrie_mythic_red',
    heroId: 'valkyrie',
    name: '天命凰神',
    icon: '❤️',
    tier: 'mythic',
    unlockCmdLv: 28,
    sprite: 'assets/skin_valkyrie_mythic_red.webp',
    battleBackSprite: 'assets/skin_valkyrie_mythic_red_back.webp',
    cost: 5480,
    bonusDesc: '【星穹赤金神话】全伤 +23% · 暴击 +7% · 冷却 -8% · 防线 +310',
    cssFilter: 'none',
    haloColor: '#f43f5e',
    bulletColor: '#fb7185',
    dmgBonus: 0.23,
    critBonus: 0.07,
    cdBonus: 0.08,
    wallBonus: 310
  },
  {
    id: 'valkyrie_mythic',
    heroId: 'valkyrie',
    name: '炽天使神谕·典藏',
    icon: '👑',
    tier: 'collector',
    unlockCmdLv: 37,
    fullPoster: 'assets/poster_valkyrie.webp',
    sprite: 'assets/poster_valkyrie.webp',
    battleBackSprite: 'assets/skin_valkyrie_mythic_back.webp',
    cost: 7880,
    bonusDesc: '【2.5D真人至臻典藏】全伤 +30% · 暴击 +10% · 冷却 -10% · 防线 +450',
    cssFilter: 'none',
    haloColor: '#ffd43b',
    bulletColor: '#fef08a',
    dmgBonus: 0.3,
    critBonus: 0.1,
    cdBonus: 0.1,
    wallBonus: 450
  },

  // ===== ☣️ 剧毒生化师 专属皮肤 =====
  {
    id: 'alchemist_default',
    heroId: 'alchemist',
    name: '翡翠生化甲',
    icon: '☣️',
    sprite: 'assets/skin_viper.webp',
    cost: 0,
    bonusDesc: '剧毒生化师经典蚀骨机甲',
    cssFilter: 'none',
    haloColor: '#4ade80',
    bulletColor: '#86efac',
    dmgBonus: 0,
    critBonus: 0,
    cdBonus: 0,
    wallBonus: 0
  },
  {
    id: 'alchemist_classic',
    heroId: 'alchemist',
    name: '苍穹生化',
    icon: '🔷',
    tier: 'classic',
    unlockCmdLv: 23,
    sprite: 'assets/skin_alchemist_classic.webp',
    battleBackSprite: 'assets/skin_alchemist_classic_back.webp',
    cost: 1180,
    bonusDesc: '【苍穹星装】全伤 +10% · 暴击 +3% · 防线 +100',
    cssFilter: 'none',
    haloColor: '#38bdf8',
    bulletColor: '#7dd3fc',
    dmgBonus: 0.1,
    critBonus: 0.03,
    cdBonus: 0,
    wallBonus: 100
  },
  {
    id: 'alchemist_plague',
    heroId: 'alchemist',
    name: '瘟疫鸟嘴医',
    icon: '🧪',
    tier: 'epic',
    unlockCmdLv: 24,
    sprite: 'assets/skin_alchemist_plague.webp',
    battleBackSprite: 'assets/skin_alchemist_plague_back.webp',
    cost: 2280,
    bonusDesc: '全伤 +16% · 防线 +200 · 赛博鸟嘴风衣形态',
    cssFilter: 'none',
    haloColor: '#c084fc',
    bulletColor: '#d8b4fe',
    dmgBonus: 0.16,
    critBonus: 0.04,
    cdBonus: 0.04,
    wallBonus: 200
  },
  {
    id: 'alchemist_cyberbio',
    heroId: 'alchemist',
    name: '核能重装皇',
    icon: '☢️',
    tier: 'legendary',
    unlockCmdLv: 27,
    sprite: 'assets/skin_alchemist_nuke.webp',
    battleBackSprite: 'assets/skin_alchemist_nuke_back.webp',
    cost: 3880,
    bonusDesc: '全伤 +20% · 暴击 +5% · 冷却 -6% · 核聚变重装泰坦',
    cssFilter: 'none',
    haloColor: '#facc15',
    bulletColor: '#fde047',
    dmgBonus: 0.2,
    critBonus: 0.05,
    cdBonus: 0.06,
    wallBonus: 260
  },
  {
    id: 'alchemist_mythic_red',
    heroId: 'alchemist',
    name: '青冥丹尊',
    icon: '❤️',
    tier: 'mythic',
    unlockCmdLv: 31,
    sprite: 'assets/skin_alchemist_mythic_red.webp',
    battleBackSprite: 'assets/skin_alchemist_mythic_red_back.webp',
    cost: 5680,
    bonusDesc: '【星穹赤金神话】全伤 +24% · 暴击 +8% · 冷却 -8% · 防线 +320',
    cssFilter: 'none',
    haloColor: '#f43f5e',
    bulletColor: '#fb7185',
    dmgBonus: 0.24,
    critBonus: 0.08,
    cdBonus: 0.08,
    wallBonus: 320
  },
  {
    id: 'alchemist_mythic',
    heroId: 'alchemist',
    name: '生化领主·典藏',
    icon: '👑',
    tier: 'collector',
    unlockCmdLv: 40,
    fullPoster: 'assets/poster_alchemist.webp',
    sprite: 'assets/poster_alchemist.webp',
    battleBackSprite: 'assets/skin_alchemist_mythic_back.webp',
    cost: 7680,
    bonusDesc: '【2.5D真人至臻典藏】全伤 +28% · 暴击 +8% · 冷却 -10% · 防线 +420',
    cssFilter: 'none',
    haloColor: '#4ade80',
    bulletColor: '#86efac',
    dmgBonus: 0.28,
    critBonus: 0.08,
    cdBonus: 0.1,
    wallBonus: 420
  },

  // ===== 🌸 绯樱剑姬 专属皮肤 =====
  {
    id: 'sakura_default',
    heroId: 'sakura',
    name: '绯樱轻甲',
    icon: '🌸',
    sprite: 'assets/hero_sakura.webp',
    cost: 0,
    bonusDesc: '绯樱剑姬经典高周波武士轻甲',
    cssFilter: 'none',
    haloColor: '#fb7185',
    bulletColor: '#fda4af',
    dmgBonus: 0,
    critBonus: 0,
    cdBonus: 0,
    wallBonus: 0
  },
  {
    id: 'sakura_classic',
    heroId: 'sakura',
    name: '苍穹绯樱',
    icon: '🔷',
    tier: 'classic',
    unlockCmdLv: 29,
    sprite: 'assets/skin_sakura_classic.webp',
    battleBackSprite: 'assets/skin_sakura_classic_back.webp',
    cost: 1280,
    bonusDesc: '【苍穹星装】全伤 +11% · 暴击 +3% · 防线 +110',
    cssFilter: 'none',
    haloColor: '#38bdf8',
    bulletColor: '#7dd3fc',
    dmgBonus: 0.11,
    critBonus: 0.03,
    cdBonus: 0,
    wallBonus: 110
  },
  {
    id: 'sakura_moon',
    heroId: 'sakura',
    name: '暗夜鬼武士',
    icon: '👹',
    tier: 'epic',
    unlockCmdLv: 30,
    sprite: 'assets/skin_sakura_oni.webp',
    battleBackSprite: 'assets/skin_sakura_oni_back.webp',
    cost: 2480,
    bonusDesc: '全伤 +18% · 暴击 +6% · 暗夜鬼面雷光妖刀',
    cssFilter: 'none',
    haloColor: '#c084fc',
    bulletColor: '#e879f9',
    dmgBonus: 0.18,
    critBonus: 0.06,
    cdBonus: 0.04,
    wallBonus: 180
  },
  {
    id: 'sakura_shogun',
    heroId: 'sakura',
    name: '炽金神女将',
    icon: '👑',
    tier: 'legendary',
    unlockCmdLv: 33,
    sprite: 'assets/skin_sakura_shogun.webp',
    battleBackSprite: 'assets/skin_sakura_shogun_back.webp',
    cost: 4180,
    bonusDesc: '全伤 +22% · 暴击 +7% · 冷却 -7% · 炽金十二单太刀形态',
    cssFilter: 'none',
    haloColor: '#facc15',
    bulletColor: '#fef08a',
    dmgBonus: 0.22,
    critBonus: 0.07,
    cdBonus: 0.07,
    wallBonus: 280
  },
  {
    id: 'sakura_mythic_red',
    heroId: 'sakura',
    name: '红莲神姬',
    icon: '❤️',
    tier: 'mythic',
    unlockCmdLv: 36,
    sprite: 'assets/skin_sakura_mythic_red.webp',
    battleBackSprite: 'assets/skin_sakura_mythic_red_back.webp',
    cost: 5880,
    bonusDesc: '【星穹赤金神话】全伤 +25% · 暴击 +8% · 冷却 -9% · 防线 +340',
    cssFilter: 'none',
    haloColor: '#f43f5e',
    bulletColor: '#fb7185',
    dmgBonus: 0.25,
    critBonus: 0.08,
    cdBonus: 0.09,
    wallBonus: 340
  },
  {
    id: 'sakura_mythic',
    heroId: 'sakura',
    name: '绯樱神姬·典藏',
    icon: '👑',
    tier: 'collector',
    unlockCmdLv: 43,
    fullPoster: 'assets/poster_sakura.webp',
    sprite: 'assets/poster_sakura.webp',
    battleBackSprite: 'assets/skin_sakura_mythic_back.webp',
    cost: 8280,
    bonusDesc: '【2.5D真人至臻典藏】全伤 +30% · 暴击 +10% · 冷却 -10% · 防线 +460',
    cssFilter: 'none',
    haloColor: '#fb7185',
    bulletColor: '#fda4af',
    dmgBonus: 0.3,
    critBonus: 0.1,
    cdBonus: 0.1,
    wallBonus: 460
  },

  // ===== 🔮 星海歌姬 专属皮肤 =====
  {
    id: 'stella_default',
    heroId: 'stella',
    name: '星穹歌姬装',
    icon: '🔮',
    sprite: 'assets/hero_stella.webp',
    cost: 0,
    bonusDesc: '星海歌姬经典银河浮游战术甲',
    cssFilter: 'none',
    haloColor: '#a855f7',
    bulletColor: '#d8b4fe',
    dmgBonus: 0,
    critBonus: 0,
    cdBonus: 0,
    wallBonus: 0
  },
  {
    id: 'stella_classic',
    heroId: 'stella',
    name: '苍穹星歌',
    icon: '🔷',
    tier: 'classic',
    unlockCmdLv: 35,
    sprite: 'assets/skin_stella_classic.webp',
    battleBackSprite: 'assets/skin_stella_classic_back.webp',
    cost: 1380,
    bonusDesc: '【苍穹星装】全伤 +11% · 暴击 +4% · 防线 +120',
    cssFilter: 'none',
    haloColor: '#38bdf8',
    bulletColor: '#7dd3fc',
    dmgBonus: 0.11,
    critBonus: 0.04,
    cdBonus: 0,
    wallBonus: 120
  },
  {
    id: 'stella_aurora',
    heroId: 'stella',
    name: '赛博电音女王',
    icon: '🎧',
    tier: 'epic',
    unlockCmdLv: 36,
    sprite: 'assets/skin_stella_dj.webp',
    battleBackSprite: 'assets/skin_stella_dj_back.webp',
    cost: 2680,
    bonusDesc: '全伤 +18% · 冷却 -6% · 荧光猫耳全息音浪炮',
    cssFilter: 'none',
    haloColor: '#38bdf8',
    bulletColor: '#7dd3fc',
    dmgBonus: 0.18,
    critBonus: 0.05,
    cdBonus: 0.06,
    wallBonus: 200
  },
  {
    id: 'stella_empress',
    heroId: 'stella',
    name: '创世星辰女皇',
    icon: '✨',
    tier: 'legendary',
    unlockCmdLv: 40,
    sprite: 'assets/skin_stella_empress.webp',
    battleBackSprite: 'assets/skin_stella_empress_back.webp',
    cost: 4280,
    bonusDesc: '全伤 +22% · 暴击 +6% · 冷却 -8% · 银河礼服星环女皇',
    cssFilter: 'none',
    haloColor: '#fb7185',
    bulletColor: '#fda4af',
    dmgBonus: 0.22,
    critBonus: 0.06,
    cdBonus: 0.08,
    wallBonus: 300
  },
  {
    id: 'stella_mythic_red',
    heroId: 'stella',
    name: '九天乐神',
    icon: '❤️',
    tier: 'mythic',
    unlockCmdLv: 41,
    sprite: 'assets/skin_stella_mythic_red.webp',
    battleBackSprite: 'assets/skin_stella_mythic_red_back.webp',
    cost: 6180,
    bonusDesc: '【星穹赤金神话】全伤 +26% · 暴击 +8% · 冷却 -9% · 防线 +360',
    cssFilter: 'none',
    haloColor: '#f43f5e',
    bulletColor: '#fb7185',
    dmgBonus: 0.26,
    critBonus: 0.08,
    cdBonus: 0.09,
    wallBonus: 360
  },
  {
    id: 'stella_mythic',
    heroId: 'stella',
    name: '星海女神·典藏',
    icon: '👑',
    tier: 'collector',
    unlockCmdLv: 45,
    fullPoster: 'assets/poster_stella.webp',
    sprite: 'assets/poster_stella.webp',
    battleBackSprite: 'assets/skin_stella_mythic_back.webp',
    cost: 8880,
    bonusDesc: '【2.5D真人至臻典藏】全伤 +32% · 暴击 +10% · 冷却 -12% · 防线 +500',
    cssFilter: 'none',
    haloColor: '#a855f7',
    bulletColor: '#e879f9',
    dmgBonus: 0.32,
    critBonus: 0.1,
    cdBonus: 0.12,
    wallBonus: 500
  },

  // ===== 🎋 青冥墨姬 专属皮肤 =====
  {
    id: 'swordlord_default',
    heroId: 'swordlord',
    name: '竹林行者',
    icon: '🎋',
    tier: 'classic',
    sprite: 'assets/hero_swordlord.webp',
    battleBackSprite: 'assets/hero_swordlord_back.webp',
    cost: 0,
    bonusDesc: '青冥墨姬经典素雅青竹侠衣',
    cssFilter: 'none',
    haloColor: '#10b981',
    bulletColor: '#6ee7b7',
    dmgBonus: 0,
    critBonus: 0,
    cdBonus: 0,
    wallBonus: 0
  },
  {
    id: 'swordlord_classic',
    heroId: 'swordlord',
    name: '苍穹青冥',
    icon: '🔷',
    tier: 'classic',
    unlockCmdLv: 37,
    sprite: 'assets/skin_swordlord_classic.webp',
    battleBackSprite: 'assets/skin_swordlord_classic_back.webp',
    cost: 1480,
    bonusDesc: '【苍穹星装】全伤 +12% · 暴击 +4% · 防线 +130',
    cssFilter: 'none',
    haloColor: '#38bdf8',
    bulletColor: '#7dd3fc',
    dmgBonus: 0.12,
    critBonus: 0.04,
    cdBonus: 0,
    wallBonus: 130
  },
  {
    id: 'swordlord_epic',
    heroId: 'swordlord',
    name: '雨夜青衣',
    icon: '💜',
    tier: 'epic',
    unlockCmdLv: 38,
    sprite: 'assets/skin_swordlord_epic.webp',
    battleBackSprite: 'assets/skin_swordlord_epic_back.webp',
    cost: 2880,
    bonusDesc: '全伤 +18% · 暴击 +6% · 翠玉流光夜行侠甲',
    cssFilter: 'none',
    haloColor: '#14b8a6',
    bulletColor: '#5eead4',
    dmgBonus: 0.18,
    critBonus: 0.06,
    cdBonus: 0,
    wallBonus: 180
  },
  {
    id: 'swordlord_leg',
    heroId: 'swordlord',
    name: '山水墨龙',
    icon: '🧡',
    tier: 'legendary',
    unlockCmdLv: 42,
    sprite: 'assets/skin_swordlord_leg.webp',
    battleBackSprite: 'assets/skin_swordlord_leg_back.webp',
    cost: 4880,
    bonusDesc: '全伤 +24% · 暴击 +8% · 冷却 -7% · 防线 +320',
    cssFilter: 'none',
    haloColor: '#34d399',
    bulletColor: '#a7f3d0',
    dmgBonus: 0.24,
    critBonus: 0.08,
    cdBonus: 0.07,
    wallBonus: 320
  },
  {
    id: 'swordlord_mythic_red',
    heroId: 'swordlord',
    name: '青龙玉剑帝',
    icon: '❤️',
    tier: 'mythic',
    unlockCmdLv: 44,
    sprite: 'assets/skin_swordlord_mythic_red.webp',
    battleBackSprite: 'assets/skin_swordlord_mythic_red_back.webp',
    cost: 6480,
    bonusDesc: '【星穹赤金神话】全伤 +27% · 暴击 +9% · 冷却 -9% · 防线 +400',
    cssFilter: 'none',
    haloColor: '#f43f5e',
    bulletColor: '#fb7185',
    dmgBonus: 0.27,
    critBonus: 0.09,
    cdBonus: 0.09,
    wallBonus: 400
  },
  {
    id: 'swordlord_collector',
    heroId: 'swordlord',
    name: '太虚墨仙·典藏',
    icon: '👑',
    tier: 'collector',
    unlockCmdLv: 46,
    fullPoster: 'assets/poster_swordlord.webp',
    sprite: 'assets/poster_swordlord.webp',
    battleBackSprite: 'assets/skin_swordlord_mythic_back.webp',
    cost: 8880,
    bonusDesc: '【2.5D水墨至臻典藏】全伤 +32% · 暴击 +10% · 冷却 -10% · 防线 +520',
    cssFilter: 'none',
    haloColor: '#10b981',
    bulletColor: '#6ee7b7',
    dmgBonus: 0.32,
    critBonus: 0.1,
    cdBonus: 0.1,
    wallBonus: 520
  },

  // ===== 🦋 九天霓裳 专属皮肤 =====
  {
    id: 'feitian_default',
    heroId: 'feitian',
    name: '敦煌霓裳甲',
    icon: '🦋',
    tier: 'classic',
    sprite: 'assets/hero_feitian.webp',
    battleBackSprite: 'assets/hero_feitian_back.webp',
    cost: 0,
    bonusDesc: '九天霓裳经典赤金飞天战袍',
    cssFilter: 'none',
    haloColor: '#f59e0b',
    bulletColor: '#fde047',
    dmgBonus: 0,
    critBonus: 0,
    cdBonus: 0,
    wallBonus: 0
  },
  {
    id: 'feitian_classic',
    heroId: 'feitian',
    name: '苍穹霓裳',
    icon: '🔷',
    tier: 'classic',
    unlockCmdLv: 40,
    sprite: 'assets/skin_feitian_classic.webp',
    battleBackSprite: 'assets/skin_feitian_classic_back.webp',
    cost: 1580,
    bonusDesc: '【苍穹星装】全伤 +12% · 暴击 +4% · 防线 +140',
    cssFilter: 'none',
    haloColor: '#38bdf8',
    bulletColor: '#7dd3fc',
    dmgBonus: 0.12,
    critBonus: 0.04,
    cdBonus: 0,
    wallBonus: 140
  },
  {
    id: 'feitian_epic',
    heroId: 'feitian',
    name: '紫霞仙霓',
    icon: '💜',
    tier: 'epic',
    unlockCmdLv: 41,
    sprite: 'assets/skin_feitian_epic.webp',
    battleBackSprite: 'assets/skin_feitian_epic_back.webp',
    cost: 3080,
    bonusDesc: '全伤 +18% · 暴击 +6% · 紫金星纱飞天甲',
    cssFilter: 'none',
    haloColor: '#c084fc',
    bulletColor: '#e879f9',
    dmgBonus: 0.18,
    critBonus: 0.06,
    cdBonus: 0,
    wallBonus: 190
  },
  {
    id: 'feitian_leg',
    heroId: 'feitian',
    name: '金莲天女',
    icon: '🧡',
    tier: 'legendary',
    unlockCmdLv: 44,
    sprite: 'assets/skin_feitian_leg.webp',
    battleBackSprite: 'assets/skin_feitian_leg_back.webp',
    cost: 5080,
    bonusDesc: '全伤 +24% · 暴击 +8% · 冷却 -8% · 防线 +340',
    cssFilter: 'none',
    haloColor: '#f59e0b',
    bulletColor: '#fef08a',
    dmgBonus: 0.24,
    critBonus: 0.08,
    cdBonus: 0.08,
    wallBonus: 340
  },
  {
    id: 'feitian_mythic_red',
    heroId: 'feitian',
    name: '瑶池圣女',
    icon: '❤️',
    tier: 'mythic',
    unlockCmdLv: 45,
    sprite: 'assets/skin_feitian_mythic_red.webp',
    battleBackSprite: 'assets/skin_feitian_mythic_red_back.webp',
    cost: 6880,
    bonusDesc: '【星穹赤金神话】全伤 +28% · 暴击 +9% · 冷却 -10% · 防线 +420',
    cssFilter: 'none',
    haloColor: '#f43f5e',
    bulletColor: '#fb7185',
    dmgBonus: 0.28,
    critBonus: 0.09,
    cdBonus: 0.1,
    wallBonus: 420
  },
  {
    id: 'feitian_collector',
    heroId: 'feitian',
    name: '九天飞天·典藏',
    icon: '👑',
    tier: 'collector',
    unlockCmdLv: 47,
    fullPoster: 'assets/poster_feitian.webp',
    sprite: 'assets/poster_feitian.webp',
    battleBackSprite: 'assets/skin_feitian_mythic_back.webp',
    cost: 8880,
    bonusDesc: '【2.5D仙风至臻典藏】全伤 +32% · 暴击 +10% · 冷却 -11% · 防线 +540',
    cssFilter: 'none',
    haloColor: '#ffd43b',
    bulletColor: '#fef08a',
    dmgBonus: 0.32,
    critBonus: 0.1,
    cdBonus: 0.11,
    wallBonus: 540
  },

  // ===== 🔥 镇岳木兰 专属皮肤 =====
  {
    id: 'wukong_default',
    heroId: 'wukong',
    name: '边关铁骑',
    icon: '🔥',
    tier: 'classic',
    sprite: 'assets/hero_wukong.webp',
    battleBackSprite: 'assets/hero_wukong_back.webp',
    cost: 0,
    bonusDesc: '镇岳木兰经典玄铁红边轻甲女将',
    cssFilter: 'none',
    haloColor: '#ef4444',
    bulletColor: '#f87171',
    dmgBonus: 0,
    critBonus: 0,
    cdBonus: 0,
    wallBonus: 0
  },
  {
    id: 'wukong_classic',
    heroId: 'wukong',
    name: '苍穹木兰',
    icon: '🔷',
    tier: 'classic',
    unlockCmdLv: 43,
    sprite: 'assets/skin_wukong_classic.webp',
    battleBackSprite: 'assets/skin_wukong_classic_back.webp',
    cost: 1680,
    bonusDesc: '【苍穹星装】全伤 +12% · 暴击 +4% · 防线 +150',
    cssFilter: 'none',
    haloColor: '#38bdf8',
    bulletColor: '#7dd3fc',
    dmgBonus: 0.12,
    critBonus: 0.04,
    cdBonus: 0,
    wallBonus: 150
  },
  {
    id: 'wukong_epic',
    heroId: 'wukong',
    name: '霜雪白袍',
    icon: '💜',
    tier: 'epic',
    unlockCmdLv: 44,
    sprite: 'assets/skin_wukong_epic.webp',
    battleBackSprite: 'assets/skin_wukong_epic_back.webp',
    cost: 3280,
    bonusDesc: '全伤 +19% · 暴击 +7% · 银白虎纹白袍女将甲',
    cssFilter: 'none',
    haloColor: '#e2e8f0',
    bulletColor: '#bae6fd',
    dmgBonus: 0.19,
    critBonus: 0.07,
    cdBonus: 0,
    wallBonus: 200
  },
  {
    id: 'wukong_leg',
    heroId: 'wukong',
    name: '麒麟红铠',
    icon: '🧡',
    tier: 'legendary',
    unlockCmdLv: 46,
    sprite: 'assets/skin_wukong_leg.webp',
    battleBackSprite: 'assets/skin_wukong_leg_back.webp',
    cost: 5280,
    bonusDesc: '全伤 +26% · 暴击 +9% · 冷却 -8% · 防线 +360',
    cssFilter: 'none',
    haloColor: '#f97316',
    bulletColor: '#fdba74',
    dmgBonus: 0.26,
    critBonus: 0.09,
    cdBonus: 0.08,
    wallBonus: 360
  },
  {
    id: 'wukong_mythic_red',
    heroId: 'wukong',
    name: '赤霄圣凰将',
    icon: '❤️',
    tier: 'mythic',
    unlockCmdLv: 47,
    sprite: 'assets/skin_wukong_mythic_red.webp',
    battleBackSprite: 'assets/skin_wukong_mythic_red_back.webp',
    cost: 7080,
    bonusDesc: '【星穹赤金神话】全伤 +29% · 暴击 +10% · 冷却 -9% · 防线 +440',
    cssFilter: 'none',
    haloColor: '#f43f5e',
    bulletColor: '#fb7185',
    dmgBonus: 0.29,
    critBonus: 0.1,
    cdBonus: 0.09,
    wallBonus: 440
  },
  {
    id: 'wukong_collector',
    heroId: 'wukong',
    name: '天命凤神·典藏',
    icon: '👑',
    tier: 'collector',
    unlockCmdLv: 48,
    fullPoster: 'assets/poster_wukong.webp',
    sprite: 'assets/poster_wukong.webp',
    battleBackSprite: 'assets/skin_wukong_mythic_back.webp',
    cost: 9280,
    bonusDesc: '【2.5D国风至臻典藏】全伤 +34% · 暴击 +12% · 冷却 -10% · 防线 +560',
    cssFilter: 'none',
    haloColor: '#f97316',
    bulletColor: '#fdba74',
    dmgBonus: 0.34,
    critBonus: 0.12,
    cdBonus: 0.1,
    wallBonus: 560
  },

  // ===== 🌙 广寒月神 专属皮肤 =====
  {
    id: 'change_default',
    heroId: 'change',
    name: '广寒仙衣甲',
    icon: '🌙',
    tier: 'classic',
    sprite: 'assets/hero_change.webp',
    battleBackSprite: 'assets/hero_change_back.webp',
    cost: 0,
    bonusDesc: '广寒月神经典银白冰蓝月宫轻甲',
    cssFilter: 'none',
    haloColor: '#7dd3fc',
    bulletColor: '#bae6fd',
    dmgBonus: 0,
    critBonus: 0,
    cdBonus: 0,
    wallBonus: 0
  },
  {
    id: 'change_classic',
    heroId: 'change',
    name: '苍穹月影',
    icon: '🔷',
    tier: 'classic',
    unlockCmdLv: 45,
    sprite: 'assets/skin_change_classic.webp',
    battleBackSprite: 'assets/skin_change_classic_back.webp',
    cost: 1780,
    bonusDesc: '【苍穹星装】全伤 +13% · 暴击 +4% · 防线 +160',
    cssFilter: 'none',
    haloColor: '#38bdf8',
    bulletColor: '#7dd3fc',
    dmgBonus: 0.13,
    critBonus: 0.04,
    cdBonus: 0,
    wallBonus: 160
  },
  {
    id: 'change_epic',
    heroId: 'change',
    name: '星月霓裳',
    icon: '💜',
    tier: 'epic',
    unlockCmdLv: 46,
    sprite: 'assets/skin_change_epic.webp',
    battleBackSprite: 'assets/skin_change_epic_back.webp',
    cost: 3480,
    bonusDesc: '全伤 +20% · 暴击 +7% · 紫银星月仙衣',
    cssFilter: 'none',
    haloColor: '#c084fc',
    bulletColor: '#e879f9',
    dmgBonus: 0.2,
    critBonus: 0.07,
    cdBonus: 0,
    wallBonus: 220
  },
  {
    id: 'change_leg',
    heroId: 'change',
    name: '瑶池金月',
    icon: '🧡',
    tier: 'legendary',
    unlockCmdLv: 48,
    sprite: 'assets/skin_change_leg.webp',
    battleBackSprite: 'assets/skin_change_leg_back.webp',
    cost: 5480,
    bonusDesc: '全伤 +26% · 暴击 +9% · 冷却 -9% · 防线 +380',
    cssFilter: 'none',
    haloColor: '#f59e0b',
    bulletColor: '#fde047',
    dmgBonus: 0.26,
    critBonus: 0.09,
    cdBonus: 0.09,
    wallBonus: 380
  },
  {
    id: 'change_mythic_red',
    heroId: 'change',
    name: '太阴赤月神',
    icon: '❤️',
    tier: 'mythic',
    unlockCmdLv: 49,
    sprite: 'assets/skin_change_mythic_red.webp',
    battleBackSprite: 'assets/skin_change_mythic_red_back.webp',
    cost: 7480,
    bonusDesc: '【星穹赤金神话】全伤 +30% · 暴击 +10% · 冷却 -11% · 防线 +460',
    cssFilter: 'none',
    haloColor: '#f43f5e',
    bulletColor: '#fb7185',
    dmgBonus: 0.3,
    critBonus: 0.1,
    cdBonus: 0.11,
    wallBonus: 460
  },
  {
    id: 'change_collector',
    heroId: 'change',
    name: '月宫仙尊·典藏',
    icon: '👑',
    tier: 'collector',
    unlockCmdLv: 50,
    fullPoster: 'assets/poster_change.webp',
    sprite: 'assets/poster_change.webp',
    battleBackSprite: 'assets/skin_change_mythic_back.webp',
    cost: 9680,
    bonusDesc: '【2.5D仙风至臻典藏】全伤 +35% · 暴击 +12% · 冷却 -12% · 防线 +600',
    cssFilter: 'none',
    haloColor: '#bae6fd',
    bulletColor: '#e0f2fe',
    dmgBonus: 0.35,
    critBonus: 0.12,
    cdBonus: 0.12,
    wallBonus: 600
  }
];

export const PET_SKINS: PetSkinDef[] = [
  {
    id: 'pet_skin_whitetiger',
    petId: 'drone_spark',
    name: '圣兽白虎机甲',
    icon: '🐯',
    sprite: 'assets/pet_skin_whitetiger.webp',
    cost: 1680,
    unlockCmdLv: 14,
    bonusDesc: '宠技伤 +25% · 主暴击 +4% · 银白雷电白虎形态',
    petDmgBonus: 0.25,
    dmgBonus: 0.12,
    critBonus: 0.04,
    ringColor: '#38bdf8'
  },
  {
    id: 'pet_skin_goldphoenix',
    petId: 'pet_phoenix',
    name: '九天玄凤',
    icon: '🔥',
    sprite: 'assets/pet_skin_goldphoenix.webp',
    cost: 2280,
    unlockCmdLv: 18,
    bonusDesc: '宠技伤 +30% · 全伤 +14% · 炽金神凰觉醒形态',
    petDmgBonus: 0.3,
    dmgBonus: 0.14,
    critBonus: 0.04,
    ringColor: '#facc15'
  },
  {
    id: 'pet_skin_icephoenix',
    petId: 'pet_frostowl',
    name: '永冻冰凰',
    icon: '❄️',
    sprite: 'assets/pet_skin_icephoenix.webp',
    cost: 1980,
    unlockCmdLv: 22,
    bonusDesc: '宠技伤 +30% · 主暴击 +6% · 极光冰凰觉醒形态',
    petDmgBonus: 0.3,
    dmgBonus: 0.13,
    critBonus: 0.06,
    ringColor: '#7dd3fc'
  },
  {
    id: 'pet_skin_omegabot',
    petId: 'pet_titanbot',
    name: '核能圣裁机神',
    icon: '🤖',
    sprite: 'assets/pet_skin_omegabot.webp',
    cost: 2580,
    unlockCmdLv: 26,
    bonusDesc: '宠技伤 +35% · 全伤 +15% · 黑金圣光重装炮台形态',
    petDmgBonus: 0.35,
    dmgBonus: 0.15,
    critBonus: 0.04,
    ringColor: '#f59e0b'
  },
  {
    id: 'pet_skin_abyssdragon',
    petId: 'pet_mechadragon',
    name: '灭世魔龙',
    icon: '🐲',
    sprite: 'assets/pet_skin_abyssdragon.webp',
    cost: 2880,
    unlockCmdLv: 32,
    bonusDesc: '宠技伤 +35% · 全伤 +16% · 黑金猩红魔龙形态',
    petDmgBonus: 0.35,
    dmgBonus: 0.16,
    critBonus: 0.05,
    ringColor: '#fb7185'
  },
  {
    id: 'pet_skin_starfox',
    petId: 'pet_celestial',
    name: '创世九尾神狐',
    icon: '🦊',
    sprite: 'assets/pet_skin_starfox.webp',
    cost: 3680,
    unlockCmdLv: 38,
    bonusDesc: '宠技伤 +40% · 全伤 +20% · 暴击 +6% · 银河九尾神兽',
    petDmgBonus: 0.4,
    dmgBonus: 0.2,
    critBonus: 0.06,
    ringColor: '#e879f9'
  },
  {
    id: 'pet_skin_qinglong',
    petId: 'pet_qinglong',
    name: '苍穹圣龙',
    icon: '🐉',
    sprite: 'assets/pet_skin_qinglong.webp',
    cost: 4280,
    unlockCmdLv: 42,
    bonusDesc: '宠技伤 +45% · 全伤 +22% · 暴击 +7% · 五爪苍青鎏金仙龙',
    petDmgBonus: 0.45,
    dmgBonus: 0.22,
    critBonus: 0.07,
    ringColor: '#22d3ee'
  },
  {
    id: 'pet_skin_xuanwu',
    petId: 'pet_xuanwu',
    name: '星穹神武',
    icon: '🛡️',
    tier: 'legendary',
    sprite: 'assets/pet_skin_xuanwu.webp',
    cost: 4680,
    unlockCmdLv: 45,
    bonusDesc: '宠技伤 +45% · 全伤 +24% · 暴击 +7% · 紫金星穹圣兽玄武',
    petDmgBonus: 0.45,
    dmgBonus: 0.24,
    critBonus: 0.07,
    ringColor: '#a855f7'
  },
  // ===== ❤️ 8 只战宠 · 赤金星穹神兽（神话档）=====
  {
    id: 'pet_mythic_spark',
    petId: 'drone_spark',
    name: '赤霄白虎神',
    icon: '❤️',
    tier: 'mythic',
    sprite: 'assets/pet_mythic_spark.webp',
    cost: 3280,
    unlockCmdLv: 22,
    bonusDesc: '【赤金神话】宠技伤 +45% · 全伤 +18% · 暴击 +6%',
    petDmgBonus: 0.45,
    dmgBonus: 0.18,
    critBonus: 0.06,
    ringColor: '#f43f5e'
  },
  {
    id: 'pet_collector_spark',
    petId: 'drone_spark',
    name: '圣兽白虎·典藏',
    icon: '👑',
    tier: 'collector',
    fullPoster: 'assets/poster_pet_spark.webp',
    sprite: 'assets/poster_pet_spark.webp',
    cost: 5280,
    unlockCmdLv: 30,
    bonusDesc: '【2.5D至臻典藏】宠技伤 +65% · 全伤 +24% · 暴击 +8%',
    petDmgBonus: 0.65,
    dmgBonus: 0.24,
    critBonus: 0.08,
    ringColor: '#ffd43b'
  },
  {
    id: 'pet_mythic_phoenix',
    petId: 'pet_phoenix',
    name: '涅槃神凰',
    icon: '❤️',
    tier: 'mythic',
    sprite: 'assets/pet_mythic_phoenix.webp',
    cost: 3680,
    unlockCmdLv: 26,
    bonusDesc: '【赤金神话】宠技伤 +48% · 全伤 +20% · 暴击 +6%',
    petDmgBonus: 0.48,
    dmgBonus: 0.2,
    critBonus: 0.06,
    ringColor: '#f43f5e'
  },
  {
    id: 'pet_collector_phoenix',
    petId: 'pet_phoenix',
    name: '太阳神凰·典藏',
    icon: '👑',
    tier: 'collector',
    fullPoster: 'assets/poster_pet_phoenix.webp',
    sprite: 'assets/poster_pet_phoenix.webp',
    cost: 5680,
    unlockCmdLv: 34,
    bonusDesc: '【2.5D至臻典藏】宠技伤 +68% · 全伤 +26% · 暴击 +8%',
    petDmgBonus: 0.68,
    dmgBonus: 0.26,
    critBonus: 0.08,
    ringColor: '#ffd43b'
  },
  {
    id: 'pet_mythic_frostowl',
    petId: 'pet_frostowl',
    name: '太阴玄鸮',
    icon: '❤️',
    tier: 'mythic',
    sprite: 'assets/pet_mythic_frostowl.webp',
    cost: 3880,
    unlockCmdLv: 30,
    bonusDesc: '【赤金神话】宠技伤 +48% · 全伤 +20% · 暴击 +8%',
    petDmgBonus: 0.48,
    dmgBonus: 0.2,
    critBonus: 0.08,
    ringColor: '#f43f5e'
  },
  {
    id: 'pet_collector_frostowl',
    petId: 'pet_frostowl',
    name: '极光雪鸮·典藏',
    icon: '👑',
    tier: 'collector',
    fullPoster: 'assets/poster_pet_frostowl.webp',
    sprite: 'assets/poster_pet_frostowl.webp',
    cost: 5880,
    unlockCmdLv: 36,
    bonusDesc: '【2.5D至臻典藏】宠技伤 +68% · 全伤 +26% · 暴击 +10%',
    petDmgBonus: 0.68,
    dmgBonus: 0.26,
    critBonus: 0.1,
    ringColor: '#ffd43b'
  },
  {
    id: 'pet_mythic_titanbot',
    petId: 'pet_titanbot',
    name: '刑天星神机',
    icon: '❤️',
    tier: 'mythic',
    sprite: 'assets/pet_mythic_titanbot.webp',
    cost: 4280,
    unlockCmdLv: 34,
    bonusDesc: '【赤金神话】宠技伤 +52% · 全伤 +22% · 暴击 +7%',
    petDmgBonus: 0.52,
    dmgBonus: 0.22,
    critBonus: 0.07,
    ringColor: '#f43f5e'
  },
  {
    id: 'pet_collector_titanbot',
    petId: 'pet_titanbot',
    name: '苍穹机神·典藏',
    icon: '👑',
    tier: 'collector',
    fullPoster: 'assets/poster_pet_titanbot.webp',
    sprite: 'assets/poster_pet_titanbot.webp',
    cost: 6280,
    unlockCmdLv: 40,
    bonusDesc: '【2.5D至臻典藏】宠技伤 +72% · 全伤 +28% · 暴击 +9%',
    petDmgBonus: 0.72,
    dmgBonus: 0.28,
    critBonus: 0.09,
    ringColor: '#ffd43b'
  },
  {
    id: 'pet_mythic_mechadragon',
    petId: 'pet_mechadragon',
    name: '烛龙星尊',
    icon: '❤️',
    tier: 'mythic',
    sprite: 'assets/pet_mythic_mechadragon.webp',
    cost: 4680,
    unlockCmdLv: 38,
    bonusDesc: '【赤金神话】宠技伤 +55% · 全伤 +24% · 暴击 +8%',
    petDmgBonus: 0.55,
    dmgBonus: 0.24,
    critBonus: 0.08,
    ringColor: '#f43f5e'
  },
  {
    id: 'pet_collector_mechadragon',
    petId: 'pet_mechadragon',
    name: '深渊星龙·典藏',
    icon: '👑',
    tier: 'collector',
    fullPoster: 'assets/poster_pet_mechadragon.webp',
    sprite: 'assets/poster_pet_mechadragon.webp',
    cost: 6680,
    unlockCmdLv: 44,
    bonusDesc: '【2.5D至臻典藏】宠技伤 +75% · 全伤 +30% · 暴击 +10%',
    petDmgBonus: 0.75,
    dmgBonus: 0.3,
    critBonus: 0.1,
    ringColor: '#ffd43b'
  },
  {
    id: 'pet_mythic_celestial',
    petId: 'pet_celestial',
    name: '涂山赤狐仙',
    icon: '❤️',
    tier: 'mythic',
    sprite: 'assets/pet_mythic_celestial.webp',
    cost: 5280,
    unlockCmdLv: 42,
    bonusDesc: '【赤金神话】宠技伤 +58% · 全伤 +26% · 暴击 +9%',
    petDmgBonus: 0.58,
    dmgBonus: 0.26,
    critBonus: 0.09,
    ringColor: '#f43f5e'
  },
  {
    id: 'pet_collector_celestial',
    petId: 'pet_celestial',
    name: '九天星狐·典藏',
    icon: '👑',
    tier: 'collector',
    fullPoster: 'assets/poster_pet_celestial.webp',
    sprite: 'assets/poster_pet_celestial.webp',
    cost: 7280,
    unlockCmdLv: 46,
    bonusDesc: '【2.5D至臻典藏】宠技伤 +78% · 全伤 +32% · 暴击 +11%',
    petDmgBonus: 0.78,
    dmgBonus: 0.32,
    critBonus: 0.11,
    ringColor: '#ffd43b'
  },
  {
    id: 'pet_mythic_qinglong',
    petId: 'pet_qinglong',
    name: '苍穹帝龙',
    icon: '❤️',
    tier: 'mythic',
    sprite: 'assets/pet_mythic_qinglong.webp',
    cost: 5880,
    unlockCmdLv: 46,
    bonusDesc: '【赤金神话】宠技伤 +62% · 全伤 +28% · 暴击 +10%',
    petDmgBonus: 0.62,
    dmgBonus: 0.28,
    critBonus: 0.1,
    ringColor: '#f43f5e'
  },
  {
    id: 'pet_collector_qinglong',
    petId: 'pet_qinglong',
    name: '青龙出海·典藏',
    icon: '👑',
    tier: 'collector',
    fullPoster: 'assets/poster_pet_qinglong.webp',
    sprite: 'assets/poster_pet_qinglong.webp',
    cost: 7880,
    unlockCmdLv: 49,
    bonusDesc: '【2.5D至臻典藏】宠技伤 +82% · 全伤 +34% · 暴击 +12%',
    petDmgBonus: 0.82,
    dmgBonus: 0.34,
    critBonus: 0.12,
    ringColor: '#ffd43b'
  },
  {
    id: 'pet_mythic_xuanwu',
    petId: 'pet_xuanwu',
    name: '镇海帝龟',
    icon: '❤️',
    tier: 'mythic',
    sprite: 'assets/pet_mythic_xuanwu.webp',
    cost: 6280,
    unlockCmdLv: 48,
    bonusDesc: '【赤金神话】宠技伤 +65% · 全伤 +30% · 暴击 +10%',
    petDmgBonus: 0.65,
    dmgBonus: 0.3,
    critBonus: 0.1,
    ringColor: '#f43f5e'
  },
  {
    id: 'pet_collector_xuanwu',
    petId: 'pet_xuanwu',
    name: '山海神岳·典藏',
    icon: '👑',
    tier: 'collector',
    fullPoster: 'assets/poster_pet_xuanwu.webp',
    sprite: 'assets/poster_pet_xuanwu.webp',
    cost: 8480,
    unlockCmdLv: 50,
    bonusDesc: '【2.5D至臻典藏】宠技伤 +85% · 全伤 +36% · 暴击 +12%',
    petDmgBonus: 0.85,
    dmgBonus: 0.36,
    critBonus: 0.12,
    ringColor: '#ffd43b'
  }
];

export function getEquippedPetSkin(
  petId: string,
  equippedPetSkins?: Record<string, string>
): PetSkinDef | null {
  const sid = equippedPetSkins?.[petId];
  if (!sid) return null;
  return PET_SKINS.find((s) => s.id === sid && s.petId === petId) || null;
}

export function getHeroDefaultSkinId(heroId: HeroId): string {
  return `${heroId}_default`;
}

export function getEquippedSkinForHero(
  heroId: HeroId,
  equippedByHero?: Partial<Record<HeroId, string>>
): HeroSkinDef {
  const sid = equippedByHero?.[heroId] || getHeroDefaultSkinId(heroId);
  return (
    HERO_SKINS.find((s) => s.id === sid && s.heroId === heroId) ||
    HERO_SKINS.find((s) => s.heroId === heroId) ||
    HERO_SKINS[0]
  );
}

export const WEAPONS: WeaponDef[] = [
  {
    id: 'rifle',
    name: '脉冲步枪',
    icon: '🔫',
    costGold: 0,
    costDiamonds: 0,
    unlockCmdLv: 1,
    tag: '脉冲连击·快充',
    desc: '全能中远射程；28%触发【脉冲连击】追加55%伤害，击杀轰炸充能 +20%',
    fireRateMult: 1.0,
    dmgMult: 1.12,
    pellets: 1,
    spread: 0.08,
    pierceBonus: 0,
    critBonus: 0,
    knockback: 0,
    color: '#38bdf8',
    recommendedHero: 'vanguard'
  },
  {
    id: 'shotgun',
    name: '爆裂霰弹炮',
    icon: '💥',
    costGold: 4800,
    costDiamonds: 0,
    unlockCmdLv: 4,
    tag: '贴脸灼烧·击退',
    desc: '近中射程5连散弹强力击退；贴近防线伤害 +25% 并附加炽热灼烧',
    fireRateMult: 0.62,
    dmgMult: 0.44,
    pellets: 5,
    spread: 0.36,
    pierceBonus: 0,
    critBonus: 0.04,
    knockback: 26,
    color: '#fb923c',
    recommendedHero: 'pyro'
  },
  {
    id: 'gatling',
    name: '电磁加特林',
    icon: '⚙️',
    costGold: 0,
    costDiamonds: 980,
    unlockCmdLv: 10,
    tag: '破盾弹幕·压制',
    desc: '极速弹雨自带+1穿透；对护盾伤害 +35% 并触发电磁减速压制',
    fireRateMult: 2.35,
    dmgMult: 0.58,
    pellets: 1,
    spread: 0.16,
    pierceBonus: 1,
    critBonus: 0.02,
    knockback: 4,
    color: '#22d3ee',
    recommendedHero: 'void'
  },
  {
    id: 'sniper',
    name: '轨道穿甲狙',
    icon: '🎯',
    costGold: 0,
    costDiamonds: 1680,
    unlockCmdLv: 18,
    tag: '全屏穿甲·克王',
    desc: '全屏射程+4穿透+18%暴击，无视重甲；对精英/首领额外 +25% 伤害',
    fireRateMult: 0.45,
    dmgMult: 2.85,
    pellets: 1,
    spread: 0.02,
    pierceBonus: 4,
    critBonus: 0.18,
    knockback: 18,
    color: '#c084fc',
    recommendedHero: 'frost'
  }
];

export const DRONES: DroneDef[] = [
  {
    id: 'drone_pulse',
    name: '脉冲护卫机',
    icon: '🛸',
    color: '#38bdf8',
    costGold: 0,
    costDiamonds: 0,
    unlockCmdLv: 8,
    skillName: '双联脉冲连射',
    skillDesc: '每 1.05 秒发射双发高能脉冲弹精准补刀',
    bonusDesc: '全伤 +4%',
    dmgBonus: 0.04,
    cdBonus: 0
  },
  {
    id: 'drone_missile',
    name: '炽焰支援机',
    icon: '🔥',
    color: '#fb923c',
    costGold: 5600,
    costDiamonds: 0,
    unlockCmdLv: 10,
    skillName: '微型爆裂导弹',
    skillDesc: '每 2.0 秒发射追踪爆裂导弹，大范围轰炸并点燃尸潮',
    bonusDesc: '全伤 +10%',
    dmgBonus: 0.1,
    cdBonus: 0
  },
  {
    id: 'drone_frost',
    name: '极寒干扰机',
    icon: '❄️',
    color: '#7dd3fc',
    costGold: 0,
    costDiamonds: 1180,
    unlockCmdLv: 14,
    skillName: '零度冰霜脉冲',
    skillDesc: '每 2.1 秒释放极寒冲击波，冰冻前排冲脸尸潮',
    bonusDesc: '全伤 +8% · 技能冷却 -4%',
    dmgBonus: 0.08,
    cdBonus: 0.04
  },
  {
    id: 'drone_rail',
    name: '磁暴浮游炮',
    icon: '⚡',
    color: '#c084fc',
    costGold: 0,
    costDiamonds: 1980,
    unlockCmdLv: 24,
    skillName: '双联破盾电磁炮',
    skillDesc: '每 1.7 秒齐射双道电磁射线，对精英与 Boss 护盾造成 1.75x 破盾伤害',
    bonusDesc: '全伤 +15% · 技能冷却 -6%',
    dmgBonus: 0.15,
    cdBonus: 0.06
  },
  {
    id: 'drone_suzaku',
    name: '朱雀炎翼机',
    icon: '🔥',
    color: '#f97316',
    costGold: 0,
    costDiamonds: 2680,
    unlockCmdLv: 28,
    skillName: '朱雀焚天火雨',
    skillDesc: '每 1.85 秒倾泻灼热炎羽导弹，大范围引燃尸潮并附带高额灼烧',
    bonusDesc: '全伤 +18% · 技能冷却 -6%',
    dmgBonus: 0.18,
    cdBonus: 0.06
  },
  {
    id: 'drone_taiji',
    name: '太极玄光仪',
    icon: '☯️',
    color: '#38bdf8',
    costGold: 0,
    costDiamonds: 3280,
    unlockCmdLv: 32,
    skillName: '八卦破甲玄光',
    skillDesc: '每 1.8 秒释放八卦玄光脉冲，减速冰封并附加剧毒破甲易伤',
    bonusDesc: '全伤 +20% · 技能冷却 -8%',
    dmgBonus: 0.2,
    cdBonus: 0.08
  },
  {
    id: 'drone_thunder',
    name: '九霄雷梭机',
    icon: '🌩️',
    color: '#a855f7',
    costGold: 0,
    costDiamonds: 3880,
    unlockCmdLv: 36,
    skillName: '九霄三连仙雷',
    skillDesc: '每 1.5 秒劈下 3 道高压连锁仙雷，无视闪避精准麻痹强敌',
    bonusDesc: '全伤 +24% · 技能冷却 -8%',
    dmgBonus: 0.24,
    cdBonus: 0.08
  },
  {
    id: 'drone_aegis',
    name: '苍穹圣盾机',
    icon: '🛡️',
    color: '#ffd43b',
    costGold: 0,
    costDiamonds: 4580,
    unlockCmdLv: 42,
    skillName: '玉莲圣光裁决',
    skillDesc: '每 1.6 秒发射双联破盾圣光束，同时为防线回复 +1.5% 生命值',
    bonusDesc: '全伤 +26% · 技能冷却 -10%',
    dmgBonus: 0.26,
    cdBonus: 0.1
  }
];

export const DRONE_MAX_LEVEL = 20;

export function getDroneUpgradeCost(lv: number): number {
  return 220 + lv * 200 + lv * lv * 10;
}

export const PETS: PetDef[] = [
  {
    id: 'drone_spark',
    name: '雷霆猎犬',
    icon: '🐶',
    sprite: 'assets/pet_spark.webp',
    cost: 0,
    unlockCmdLv: 5,
    color: '#38bdf8',
    skillName: '高压电弧',
    skillDesc: '每 2.4 秒发射高压电弧攻击最近僵尸',
    bonusDesc: '全伤 +4%',
    dmgBonus: 0.04,
    critBonus: 0
  },
  {
    id: 'pet_phoenix',
    name: '烈焰雏凤',
    icon: '🐦‍🔥',
    sprite: 'assets/pet_phoenix.webp',
    cost: 980,
    unlockCmdLv: 7,
    color: '#ff7b00',
    skillName: '炽炎爆裂球',
    skillDesc: '每 2.6 秒发射爆裂火球灼烧成群尸潮',
    bonusDesc: '全伤 +10%',
    dmgBonus: 0.1,
    critBonus: 0
  },
  {
    id: 'pet_frostowl',
    name: '极寒雪鸮',
    icon: '🦉',
    sprite: 'assets/pet_frostowl.webp',
    cost: 1580,
    unlockCmdLv: 10,
    color: '#7dd3fc',
    skillName: '冰霜羽箭',
    skillDesc: '每 2.8 秒发射冰霜羽箭冰冻前排僵尸 1.8 秒',
    bonusDesc: '暴击率 +6%',
    dmgBonus: 0.05,
    critBonus: 0.06
  },
  {
    id: 'pet_titanbot',
    name: '泰坦炮塔机',
    icon: '🤖',
    sprite: 'assets/pet_titanbot.webp',
    cost: 2280,
    unlockCmdLv: 16,
    color: '#f59e0b',
    skillName: '高爆重炮',
    skillDesc: '每 2.3 秒轰射高爆炮弹范围重击尸潮',
    bonusDesc: '全伤 +12% · 防线更坚固',
    dmgBonus: 0.12,
    critBonus: 0.03
  },
  {
    id: 'pet_mechadragon',
    name: '虚空机甲龙',
    icon: '🐉',
    sprite: 'assets/pet_mechadragon.webp',
    cost: 2980,
    unlockCmdLv: 22,
    color: '#c084fc',
    skillName: '虚空双雷炮',
    skillDesc: '每 2.1 秒喷射双发虚空雷电穿透清场',
    bonusDesc: '全伤 +16% · 暴击 +4%',
    dmgBonus: 0.16,
    critBonus: 0.04
  },
  {
    id: 'pet_celestial',
    name: '九尾星狐',
    icon: '🦊',
    sprite: 'assets/pet_celestial.webp',
    cost: 3980,
    unlockCmdLv: 30,
    color: '#fb7185',
    skillName: '九尾星辰雷',
    skillDesc: '每 1.9 秒释放 3 道星辰雷电精准锁敌',
    bonusDesc: '全伤 +22% · 暴击 +8%',
    dmgBonus: 0.22,
    critBonus: 0.08
  },
  {
    id: 'pet_qinglong',
    name: '青龙星尊',
    icon: '🐉',
    sprite: 'assets/pet_qinglong.webp',
    cost: 4680,
    unlockCmdLv: 34,
    color: '#22d3ee',
    skillName: '苍龙星雷息',
    skillDesc: '每 1.8 秒喷吐 3 道穿透星雷龙息，无视闪避重创尸潮',
    bonusDesc: '全伤 +26% · 暴击 +9%',
    dmgBonus: 0.26,
    critBonus: 0.09
  },
  {
    id: 'pet_xuanwu',
    name: '玄武镇岳',
    icon: '🛡️',
    sprite: 'assets/pet_xuanwu.webp',
    cost: 5280,
    unlockCmdLv: 38,
    color: '#a855f7',
    skillName: '玄武镇海重炮',
    skillDesc: '每 2.0 秒轰射大范围灵力重炮，同时回复防线 +1.2% 血量',
    bonusDesc: '全伤 +28% · 暴击 +10%',
    dmgBonus: 0.28,
    critBonus: 0.1
  }
];

export const PET_MAX_LEVEL = 20;

export function getPetUpgradeCost(lv: number): number {
  return 240 + lv * 220 + lv * lv * 12;
}

export const PET_GEAR_SLOTS: PetGearDef[] = [
  { id: 'collar', name: '星灵项圈', icon: '📿', statLabel: (lv) => `宠物技伤 +${lv * 14}%` },
  { id: 'core', name: '聚能灵核', icon: '🔮', statLabel: (lv) => `宠攻速 +${lv * 3}% · 主暴伤 +${lv * 3}%` },
  { id: 'wing', name: '苍穹羽翼', icon: '✨', statLabel: (lv) => `主全伤 +${lv * 5}% · 防线 +${lv * 50}` }
];

export const PET_GEAR_MAX_LEVEL = 30;
export const PET_ENCHANT_COST = 240;

export function getPetGearUpgradeCost(lv: number): number {
  return 160 + lv * 130 + lv * lv * 14;
}

export const PET_TALENTS: PetTalentDef[] = [
  {
    id: 'pt_frenzy',
    name: '狂暴连击',
    icon: '⚡',
    maxLevel: 10,
    baseCost: 300,
    costStep: 260,
    desc: (lv) => `宠物攻击有 ${12 + lv * 5}% 概率触发双倍连发`
  },
  {
    id: 'pt_crit',
    name: '灵兽暴击',
    icon: '🎯',
    maxLevel: 10,
    baseCost: 300,
    costStep: 260,
    desc: (lv) => `宠物技能伤害可暴击，且主角暴击率 +${(lv * 1.2).toFixed(1)}%`
  },
  {
    id: 'pt_resonance',
    name: '主宠共鸣',
    icon: '💚',
    maxLevel: 10,
    baseCost: 320,
    costStep: 280,
    desc: (lv) => `宠物每次出击回复防线 +${lv * 4} 血并充能轰炸`
  },
  {
    id: 'pt_overload',
    name: '星灵超频',
    icon: '🔥',
    maxLevel: 10,
    baseCost: 350,
    costStep: 300,
    desc: (lv) => `宠物技能基础伤害 +${lv * 16}%，攻速 +${(lv * 2.5).toFixed(1)}%`
  }
];

export const DIFFICULTIES: Record<
  DifficultyId,
  { id: DifficultyId; name: string; hpMult: number; rewardMult: number; badge: string }
> = {
  normal: { id: 'normal', name: '普通', hpMult: 1.0, rewardMult: 1.0, badge: '1.0x' },
  hard: { id: 'hard', name: '困难', hpMult: 2.8, rewardMult: 1.45, badge: '2.8x' },
  nightmare: { id: 'nightmare', name: '噩梦', hpMult: 6.5, rewardMult: 1.9, badge: '6.5x' }
};

export function getStageClearKey(stageId: string, diff: DifficultyId): string {
  return diff === 'normal' ? stageId : `${stageId}_${diff}`;
}

export const TALENTS: TalentDef[] = [
  {
    id: 't_execute',
    branch: 'offense',
    name: '致命斩杀',
    icon: '💀',
    maxLevel: 25,
    desc: (lv) => `普通怪<${Math.min(20, Math.round(4 + lv * 0.65))}%血斩杀（精英减半）`
  },
  {
    id: 't_overkill',
    branch: 'offense',
    name: '毁灭增幅',
    icon: '⚔️',
    maxLevel: 25,
    desc: (lv) => `全武器与技能伤害永久 +${lv * 4}%`
  },
  {
    id: 't_shatter',
    branch: 'control',
    name: '碎冰裂解',
    icon: '❄️',
    maxLevel: 25,
    desc: (lv) => `对冰冻僵尸伤害额外 +${lv * 5}%`
  },
  {
    id: 't_overload',
    branch: 'control',
    name: '元素超载',
    icon: '⚡',
    maxLevel: 25,
    desc: (lv) => `全技能冷却额外缩短 -${(lv * 1.0).toFixed(1)}%`
  },
  {
    id: 't_regen',
    branch: 'fortress',
    name: '纳米自愈',
    icon: '💚',
    maxLevel: 25,
    desc: (lv) => `防线每秒自动回血 +${lv * 4}`
  },
  {
    id: 't_emp_fast',
    branch: 'fortress',
    name: '护盾超频',
    icon: '🛡️',
    maxLevel: 25,
    desc: (lv) => `护盾冷却 -${(lv * 0.4).toFixed(1)}秒 · 无敌 +${(lv * 0.1).toFixed(1)}秒`
  },
  {
    id: 't_pyro_lord',
    branch: 'offense',
    name: '烈焰主宰',
    icon: '🔥',
    maxLevel: 25,
    desc: (lv) => `灼烧与爆炸伤害永久 +${lv * 6}%`
  },
  {
    id: 't_plunder',
    branch: 'fortress',
    name: '战利掠夺',
    icon: '💰',
    maxLevel: 25,
    desc: (lv) => `战斗结算金币额外 +${lv * 5}%`
  }
];

export const DAILY_QUEST_DEFS = [
  {
    id: 'dq_kills',
    title: '每日清剿',
    desc: '累计击杀 300 只僵尸',
    target: 300,
    field: 'kills' as const,
    diamonds: 15,
    gold: 600,
    passXp: 120
  },
  {
    id: 'dq_runs',
    title: '防线出击',
    desc: '今日完成 2 局战斗',
    target: 2,
    field: 'runs' as const,
    diamonds: 15,
    gold: 800,
    passXp: 120
  },
  {
    id: 'dq_upgrades',
    title: '军备强化',
    desc: '锻造/附魔/升级 2 次',
    target: 2,
    field: 'upgrades' as const,
    diamonds: 15,
    gold: 600,
    passXp: 100
  },
  {
    id: 'dq_draws',
    title: '补给探索',
    desc: '抽宝石或熔炼 1 次',
    target: 1,
    field: 'draws' as const,
    diamonds: 15,
    gold: 700,
    passXp: 100
  }
];

export const GEM_DRAW_COST = 100;
export const GEM_DRAW10_COST = 900;
export const GACHA_PITY_MAX = 30;

export const BATTLE_PASS_TIERS: BattlePassTier[] = [
  { tier: 1, xpRequired: 200, label: '💰 800 金币', gold: 800 },
  { tier: 2, xpRequired: 500, label: '💎 30 钻石', diamonds: 30 },
  { tier: 3, xpRequired: 900, label: '💰 1,200 金币', gold: 1200 },
  { tier: 4, xpRequired: 1400, label: '🧡 随机传说宝石', gemRarity: 'epic' },
  { tier: 5, xpRequired: 2000, label: '💎 40 钻石', diamonds: 40 },
  { tier: 6, xpRequired: 2700, label: '💰 1,600 金币', gold: 1600 },
  { tier: 7, xpRequired: 3500, label: '💎 50 钻石', diamonds: 50 },
  { tier: 8, xpRequired: 4400, label: '💰 2,000 金币', gold: 2000 },
  { tier: 9, xpRequired: 5400, label: '💎 60 钻石', diamonds: 60 },
  { tier: 10, xpRequired: 6500, label: '🧡 随机传说宝石', gemRarity: 'epic' },
  { tier: 11, xpRequired: 7600, label: '💰 2,400 金币', gold: 2400 },
  { tier: 12, xpRequired: 8800, label: '💎 60 钻石', diamonds: 60 },
  { tier: 13, xpRequired: 10000, label: '💰 2,800 金币', gold: 2800 },
  { tier: 14, xpRequired: 11200, label: '💎 70 钻石', diamonds: 70 },
  { tier: 15, xpRequired: 12400, label: '❤️ 随机神话宝石', gemRarity: 'legendary' },
  { tier: 16, xpRequired: 13600, label: '💰 3,200 金币', gold: 3200 },
  { tier: 17, xpRequired: 14800, label: '💎 80 钻石', diamonds: 80 },
  { tier: 18, xpRequired: 16000, label: '💰 4,000 金币', gold: 4000 },
  { tier: 19, xpRequired: 17000, label: '💎 90 钻石', diamonds: 90 },
  { tier: 20, xpRequired: 18000, label: '👑 赛季终极典藏星核', gemRarity: 'mythic' }
];

export function createGemByRarity(rarity: UpgradeRarity): GemItem {
  const multMap: Record<UpgradeRarity, number> = {
    common: 1,
    rare: 1.45,
    epic: 2.0,
    legendary: 2.8,
    mythic: 3.8
  };
  const mult = multMap[rarity];

  const templates: { stat: GemStatType; name: string; base: number; fmt: (v: number) => string }[] = [
    { stat: 'gunDmg', name: '狂怒红宝石', base: 10, fmt: (v) => `全武器与技能伤害 +${v}%` },
    { stat: 'critRate', name: '鹰眼黄宝石', base: 5, fmt: (v) => `暴击率 +${v}%` },
    { stat: 'cooldown', name: '时空蓝宝石', base: 6, fmt: (v) => `全大招冷却缩短 -${v}%` },
    { stat: 'bossDmg', name: '弑君紫宝石', base: 18, fmt: (v) => `对尸王BOSS伤害 +${v}%` },
    { stat: 'wallKillHeal', name: '生命绿宝石', base: 2, fmt: (v) => `击杀僵尸回防线血量 +${v}` },
    { stat: 'wallArmor', name: '泰坦青宝石', base: 7, fmt: (v) => `防线受击伤害减免 -${v}%` },
    { stat: 'startPierce', name: '破甲棱晶', base: 1, fmt: (v) => `主枪初始穿透 +${v}` },
    { stat: 'armorBreak', name: '裂盾琥珀晶', base: 12, fmt: (v) => `无视护甲与元素抗性 +${v}%` },
    { stat: 'trueSight', name: '真视星瞳晶', base: 15, fmt: (v) => `无视闪避 +${v}%（克刺客）` }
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
    common: '经典',
    rare: '史诗',
    epic: '传说',
    legendary: '神话',
    mythic: '典藏'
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
    desc: () => `主枪每次开火额外增加 +1 发平行子弹`
  },
  {
    id: 'gun_split',
    name: '分裂子弹',
    category: 'gun',
    rarity: 'epic',
    icon: '💥',
    maxLevel: 4,
    desc: (lv) => `子弹命中僵尸后向四周分裂出 ${lv + 1} 发次级弹片`
  },
  {
    id: 'gun_pierce',
    name: '穿甲弹头',
    category: 'gun',
    rarity: 'rare',
    icon: '🔩',
    maxLevel: 5,
    desc: () => `主枪子弹穿透僵尸 +1 次，伤害 +18%`
  },
  {
    id: 'gun_rapid',
    name: '狂暴连射',
    category: 'gun',
    rarity: 'common',
    icon: '⚡',
    maxLevel: 6,
    desc: () => `主枪射速 +20%，暴击率 +5%`
  },
  {
    id: 'skill_thermobaric',
    name: '温压燃烧弹',
    category: 'skill',
    rarity: 'epic',
    icon: '🔥',
    maxLevel: 6,
    desc: (lv) =>
      lv === 1
        ? '周期性轰出温压弹，落地炸裂并留下持续燃烧的火海！'
        : lv === 3
          ? '【中阶质变】爆炸半径与火海范围大幅扩张！'
          : lv === 6
            ? '🌟【超武觉醒】双发终焉温压弹齐射，半屏烈焰炼狱！'
            : `温压弹爆炸伤害与灼烧威力大幅提升（Lv.${lv}/6）`
  },
  {
    id: 'skill_cryo',
    name: '干冰急冻弹',
    category: 'skill',
    rarity: 'epic',
    icon: '❄️',
    maxLevel: 6,
    desc: (lv) =>
      lv === 1
        ? '发射穿透冰霜弹，命中僵尸造成高伤并冰冻定身！'
        : lv === 3
          ? '【中阶质变】冰矛数量增加，穿透与冰冻时长大幅强化！'
          : lv === 6
            ? '🌟【超武觉醒】5 连绝对零度冰矛扇形齐射，冰封全场！'
            : `干冰弹数量 +1，冰冻时长与冰爆伤害提升（Lv.${lv}/6）`
  },
  {
    id: 'skill_lightning',
    name: '电磁雷击',
    category: 'skill',
    rarity: 'epic',
    icon: '🌩️',
    maxLevel: 6,
    desc: (lv) =>
      lv === 1
        ? '召唤高压雷电劈向尸潮，引发范围麻痹与连锁电弧！'
        : lv === 3
          ? '【中阶质变】落雷数量跃升，麻痹与破盾威力大增！'
          : lv === 6
            ? '🌟【超武觉醒】8 道天基雷罚连环轰顶，瞬间清空护盾！'
            : `雷击次数 +1，感电麻痹与雷暴伤害大幅飙升（Lv.${lv}/6）`
  },
  {
    id: 'skill_truck',
    name: '装甲车碾压',
    category: 'skill',
    rarity: 'legendary',
    icon: '🚛',
    maxLevel: 6,
    desc: (lv) =>
      lv === 1
        ? '召唤重型装甲战车冲出防线，一路碾压并击退整列僵尸！'
        : lv === 3
          ? '【中阶质变】双重装甲车并排碾压，强力清空防线！'
          : lv === 6
            ? '🌟【超武觉醒】三车钢铁洪流全公路毁灭冲锋！'
            : `装甲车撞击伤害与击退飙升，冷却缩短（Lv.${lv}/6）`
  },
  {
    id: 'skill_tornado',
    name: '旋风加农',
    category: 'skill',
    rarity: 'legendary',
    icon: '🌪️',
    maxLevel: 6,
    desc: (lv) =>
      lv === 1
        ? '在尸潮中释放巨型龙卷风，强力吸附周围僵尸并持续绞杀！'
        : lv === 3
          ? '【中阶质变】龙卷风吸力范围与绞杀伤害大幅扩张！'
          : lv === 6
            ? '🌟【超武觉醒】超巨型终极飓风全场聚怪绞杀！'
            : `龙卷风持续时间、吸力范围与绞杀伤害大幅提升（Lv.${lv}/6）`
  },
  {
    id: 'skill_beam',
    name: '高能射线',
    category: 'skill',
    rarity: 'legendary',
    icon: '☄️',
    maxLevel: 6,
    desc: (lv) =>
      lv === 1
        ? '锁定血量最高目标，轰出贯穿整条公路的超高能激光束！'
        : lv === 3
          ? '【中阶质变】激光束宽翻倍，对护盾造成巨额破盾伤害！'
          : lv === 6
            ? '🌟【超武觉醒】歼星级超高能光束瞬间蒸发直线全敌！'
            : `高能射线宽度与爆发伤害大幅提升，冷却缩短（Lv.${lv}/6）`
  },
  {
    id: 'skill_orbital',
    name: '卫星离子炮',
    category: 'skill',
    rarity: 'legendary',
    icon: '🛰️',
    maxLevel: 6,
    desc: (lv) =>
      lv === 1
        ? '召唤天基卫星离子光柱轰击尸潮密集区，造成毁灭性范围伤害！'
        : lv === 3
          ? '【中阶质变】离子光柱轰击半径扩大，爆发伤害飙升！'
          : lv === 6
            ? '🌟【超武觉醒】双柱天基离子炮齐轰，毁天灭地！'
            : `离子光柱范围与爆发伤害大幅飙升（Lv.${lv}/6）`
  },
  {
    id: 'skill_mines',
    name: '集束地雷阵',
    category: 'skill',
    rarity: 'epic',
    icon: '💣',
    maxLevel: 6,
    desc: (lv) =>
      lv === 1
        ? '在防线前方公路布设 3 枚高爆感应地雷，僵尸踩中引发连环爆炸！'
        : lv === 3
          ? '【中阶质变】布雷数量与引爆半径大幅提升，封锁整条防线！'
          : lv === 6
            ? '🌟【超武觉醒】终极集束雷海连环爆破，片甲不留！'
            : `每次布雷数量 +1，爆炸伤害与范围大幅提升（Lv.${lv}/6）`
  },
  {
    id: 'skill_sawblade',
    name: '回旋锯刃',
    category: 'skill',
    rarity: 'epic',
    icon: '🌀',
    maxLevel: 6,
    desc: (lv) =>
      lv === 1
        ? '发射高速旋转的合金锯刃穿透尸潮，到达顶端后回旋二次收割！'
        : lv === 3
          ? '【中阶质变】双锯齐飞，锯轮半径与切割频率大幅提升！'
          : lv === 6
            ? '🌟【超武觉醒】巨型双联灭世锯轮往返收割全场！'
            : `锯刃数量与切割伤害大幅提升（Lv.${lv}/6）`
  },
  {
    id: 'skill_blackhole',
    name: '黑洞奇点',
    category: 'skill',
    rarity: 'legendary',
    icon: '🌌',
    maxLevel: 6,
    desc: (lv) =>
      lv === 1
        ? '在尸潮中心撕裂引力黑洞，强力聚怪碾压并在坍缩时引爆虚空冲击！'
        : lv === 3
          ? '【中阶质变】黑洞引力范围与坍缩爆发伤害大幅扩张！'
          : lv === 6
            ? '🌟【超武觉醒】超巨型终焉奇点吞噬并引爆整片战区！'
            : `黑洞引力范围、持续时间与坍缩爆炸伤害大幅飙升（Lv.${lv}/6）`
  },
  {
    id: 'skill_meteor',
    name: '天火陨石雨',
    category: 'skill',
    rarity: 'legendary',
    icon: '☄️',
    maxLevel: 6,
    desc: (lv) =>
      lv === 1
        ? '召唤 3 颗炽热天火陨石砸向尸潮，造成超大范围轰炸并留下烈焰陨坑！'
        : lv === 3
          ? '【中阶质变】5 颗陨石密集齐落，留下成片灼烧陨坑！'
          : lv === 6
            ? '🌟【超武觉醒】8 颗末日陨石天降洗地，毁灭性清场！'
            : `陨石数量 +1，范围轰炸伤害与灼烧时长大幅提升（Lv.${lv}/6）`
  },
  {
    id: 'skill_chainblade',
    name: '链式光刃',
    category: 'skill',
    rarity: 'epic',
    icon: '⚡',
    maxLevel: 6,
    desc: (lv) =>
      lv === 1
        ? '释放高速弹射的等离子光刃，在 4 名僵尸之间极速连环斩击！'
        : lv === 3
          ? '【中阶质变】弹射次数增至 6 次，斩击附带强力麻痹！'
          : lv === 6
            ? '🌟【超武觉醒】9 连极速光刃风暴，瞬间收割全场残敌！'
            : `弹射次数 +1，每次斩击伤害大幅提升（Lv.${lv}/6）`
  },
  {
    id: 'wall_repair',
    name: '防线加固修复',
    category: 'wall',
    rarity: 'common',
    icon: '🛡️',
    maxLevel: 5,
    desc: () => `防线最大血量 +150 并立即修复 35% 血量`
  },
  {
    id: 'wall_tesla',
    name: '高压电网防线',
    category: 'wall',
    rarity: 'rare',
    icon: '🛡️',
    maxLevel: 4,
    desc: () => `僵尸攻击城墙时触发高压反伤电击并小幅击退`
  }
];

export const META_UPGRADES: MetaUpgradeDef[] = [
  {
    id: 'gunDmg',
    name: '重型枪管',
    icon: '🔫',
    desc: '每级永久 +12% 武器与技能伤害',
    maxLevel: 25,
    baseCost: 80,
    costStep: 75
  },
  {
    id: 'wallHp',
    name: '合金城墙',
    icon: '🛡️',
    desc: '每级永久 +120 防线最大血量',
    maxLevel: 25,
    baseCost: 70,
    costStep: 65
  },
  {
    id: 'crit',
    name: '弱点瞄准',
    icon: '🎯',
    desc: '每级永久 +2% 暴击与 +10% 暴伤',
    maxLevel: 25,
    baseCost: 100,
    costStep: 85
  },
  {
    id: 'cooldown',
    name: '技能充能',
    icon: '⏱️',
    desc: '每级永久 -1.5% 全大招冷却',
    maxLevel: 25,
    baseCost: 110,
    costStep: 95
  },
  {
    id: 'wallArmor',
    name: '减伤装甲',
    icon: '🛡️',
    desc: '每级永久 -2% 防线受击伤害',
    maxLevel: 25,
    baseCost: 90,
    costStep: 80
  },
  {
    id: 'greed',
    name: '回收机甲',
    icon: '💎',
    desc: '每级永久 +8% 战斗金币收益',
    maxLevel: 25,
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
    reward: 30,
    check: (s) => ({ cur: s.totalKills, target: 100 })
  },
  {
    id: 'kill_1000',
    title: '尸潮收割者',
    desc: '累计击杀 1,000 只僵尸',
    reward: 60,
    check: (s) => ({ cur: s.totalKills, target: 1000 })
  },
  {
    id: 'kill_5000',
    title: '无双战神',
    desc: '累计击杀 5,000 只僵尸',
    reward: 100,
    check: (s) => ({ cur: s.totalKills, target: 5000 })
  },
  {
    id: 'kill_25000',
    title: '末日终结者',
    desc: '累计击杀 25,000 只僵尸',
    reward: 180,
    check: (s) => ({ cur: s.totalKills, target: 25000 })
  },
  {
    id: 'wave_6',
    title: '防线守卫专家',
    desc: '单局守住第 6 波',
    reward: 40,
    check: (s) => ({ cur: s.bestWave, target: 6 })
  },
  {
    id: 'wave_15',
    title: '无尽征服者',
    desc: '单局守住第 15 波',
    reward: 100,
    check: (s) => ({ cur: s.bestWave, target: 15 })
  },
  {
    id: 'cmd_lv10',
    title: '王牌指挥官',
    desc: '指挥官账号达到 Lv.10',
    reward: 80,
    check: (s) => ({ cur: s.commanderLevel || 1, target: 10 })
  },
  {
    id: 'cmd_lv25',
    title: '传奇元帅',
    desc: '指挥官账号达到 Lv.25',
    reward: 160,
    check: (s) => ({ cur: s.commanderLevel || 1, target: 25 })
  },
  {
    id: 'wep_3',
    title: '军火收藏家',
    desc: '累计解锁 3 把主武器',
    reward: 120,
    check: (s) => ({ cur: s.unlockedWeapons?.length || 1, target: 3 })
  },
  {
    id: 'drone_3',
    title: '空中编队统帅',
    desc: '累计解锁 3 台战术无人机',
    reward: 120,
    check: (s) => ({ cur: s.unlockedDrones?.length || 1, target: 3 })
  },
  {
    id: 'gems_5',
    title: '宝石收藏家',
    desc: '拥有 5 颗核心宝石',
    reward: 50,
    check: (s) => ({ cur: s.gems.length, target: 5 })
  },
  {
    id: 'gem_mythic',
    title: '典藏降临',
    desc: '合成或抽中 1 颗典藏星核',
    reward: 200,
    check: (s) => ({ cur: s.gems.filter((g) => g.rarity === 'mythic').length, target: 1 })
  }
];

export const RELICS: RelicDef[] = [
  {
    id: 'blood_emblem',
    name: '嗜血徽章',
    icon: '❤️',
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
    clue: '拥有 1 颗典藏星核解锁',
    effectDesc: '战中空投补给箱掉落频率提升 +35%',
    isUnlocked: (s) => s.gems.some((g) => g.rarity === 'mythic')
  },
  {
    id: 'frost_dragon_heart',
    name: '霜龙之心',
    icon: '🐉',
    clue: '通关第 16 关（霜龙王座）解锁',
    effectDesc: '全武器与技能暴击伤害永久 +45%',
    isUnlocked: (s) => (s.clearedStages.ch2_8 || 0) > 0
  },
  {
    id: 'void_singularity_core',
    name: '原初奇点核',
    icon: '🌌',
    clue: '通关第 32 关（终焉古神）解锁',
    effectDesc: '全武器与技能基础伤害永久 +30%，防线最大血量 +600',
    isUnlocked: (s) => (s.clearedStages.ch4_8 || 0) > 0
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
