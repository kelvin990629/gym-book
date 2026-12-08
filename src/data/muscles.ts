import { AppLanguage, MuscleGroupId, MuscleGroupInfo, SubMuscleId, SubMuscleInfo } from '../types';

export const MUSCLE_GROUPS: Record<MuscleGroupId, MuscleGroupInfo> = {
  chest: {
    id: 'chest',
    nameZh: '胸部肌群',
    nameEn: 'Chest / Pectorals',
    shortDescZh: '分為鎖骨上胸、胸骨中胸與肋骨下胸，負責水平內收與上臂前屈。',
  },
  back: {
    id: 'back',
    nameZh: '背部肌群',
    nameEn: 'Back / Posterior Chain',
    shortDescZh: '涵蓋決定寬度的闊背肌、厚度擔當的中下斜方/菱形肌、上斜方與下背豎脊肌。',
  },
  shoulders: {
    id: 'shoulders',
    nameZh: '肩部肌群',
    nameEn: 'Shoulders / Deltoids',
    shortDescZh: '包含三角肌前中後三束與維持關節健康的肩袖深層肌群。',
  },
  arms: {
    id: 'arms',
    nameZh: '手臂肌群',
    nameEn: 'Arms / Biceps, Triceps & Forearms',
    shortDescZh: '細分為二頭長短頭、肱肌、三頭長頭與外內側頭及前臂屈伸肌群。',
  },
  legs: {
    id: 'legs',
    nameZh: '腿部與臀部',
    nameEn: 'Legs & Glutes',
    shortDescZh: '人體最大肌群群組：股四頭、膕繩肌、臀大/臀中、內收肌與小腿腓腸/比目魚肌。',
  },
  core: {
    id: 'core',
    nameZh: '核心肌群',
    nameEn: 'Core & Trunk Stability',
    shortDescZh: '結合腹直肌、腹內外斜肌與深層抗旋轉/抗伸展穩定系統。',
  },
};

export const MUSCLE_GROUP_ORDER: MuscleGroupId[] = [
  'chest',
  'back',
  'shoulders',
  'arms',
  'legs',
  'core',
];

export const SUB_MUSCLES: Record<SubMuscleId, SubMuscleInfo> = {
  // === Chest ===
  upper_chest: {
    id: 'upper_chest',
    groupId: 'chest',
    nameZh: '上胸（鎖骨頭）',
    nameEn: 'Upper Chest (Clavicular Head)',
    functionZh: '負責肩關節前屈與上斜方向內收，決定鎖骨下方飽滿度與胸型線條。',
    recoveryHours: 60,
    landmarks: {
      beginner: { mev: 3, mavMin: 4, mavMax: 7, mrv: 9 },
      intermediate: { mev: 4, mavMin: 6, mavMax: 9, mrv: 12 },
      advanced: { mev: 5, mavMin: 7, mavMax: 11, mrv: 14 },
    },
  },
  mid_chest: {
    id: 'mid_chest',
    groupId: 'chest',
    nameZh: '中胸（胸骨頭）',
    nameEn: 'Mid Chest (Sternal Head)',
    functionZh: '主導水平推舉與水平夾胸動作，構成胸肌主要厚度與面積。',
    recoveryHours: 60,
    landmarks: {
      beginner: { mev: 3, mavMin: 5, mavMax: 8, mrv: 10 },
      intermediate: { mev: 4, mavMin: 6, mavMax: 10, mrv: 13 },
      advanced: { mev: 5, mavMin: 8, mavMax: 12, mrv: 15 },
    },
  },
  lower_chest: {
    id: 'lower_chest',
    groupId: 'chest',
    nameZh: '下胸（肋骨頭）',
    nameEn: 'Lower Chest (Costal Head)',
    functionZh: '由上往下內收與肩伸，塑造清晰的下胸緣輪廓。',
    recoveryHours: 48,
    landmarks: {
      beginner: { mev: 2, mavMin: 3, mavMax: 5, mrv: 7 },
      intermediate: { mev: 2, mavMin: 4, mavMax: 6, mrv: 9 },
      advanced: { mev: 3, mavMin: 4, mavMax: 8, mrv: 11 },
    },
  },

  // === Back ===
  lats: {
    id: 'lats',
    groupId: 'back',
    nameZh: '闊背肌（背部寬度）',
    nameEn: 'Latissimus Dorsi (Width)',
    functionZh: '負責肩伸（直臂下壓/窄距划船）與肩內收（下拉/引體），塑造倒三角寬度。',
    recoveryHours: 60,
    landmarks: {
      beginner: { mev: 5, mavMin: 7, mavMax: 11, mrv: 14 },
      intermediate: { mev: 6, mavMin: 9, mavMax: 14, mrv: 18 },
      advanced: { mev: 8, mavMin: 11, mavMax: 17, mrv: 22 },
    },
  },
  upper_back: {
    id: 'upper_back',
    groupId: 'back',
    nameZh: '中背（中下斜方＆菱形肌）',
    nameEn: 'Mid/Upper Back (Mid-Low Traps & Rhomboids)',
    functionZh: '負責肩胛骨後縮與下壓，決定背部中軸厚度與站姿挺拔度。',
    recoveryHours: 60,
    landmarks: {
      beginner: { mev: 4, mavMin: 6, mavMax: 10, mrv: 13 },
      intermediate: { mev: 5, mavMin: 8, mavMax: 12, mrv: 16 },
      advanced: { mev: 6, mavMin: 10, mavMax: 15, mrv: 20 },
    },
  },
  upper_traps: {
    id: 'upper_traps',
    groupId: 'back',
    nameZh: '上斜方肌',
    nameEn: 'Upper Trapezius',
    functionZh: '負責肩胛骨上提與上旋轉，穩定硬舉與推舉時肩帶位置。',
    recoveryHours: 48,
    landmarks: {
      beginner: { mev: 2, mavMin: 4, mavMax: 6, mrv: 9 },
      intermediate: { mev: 3, mavMin: 5, mavMax: 9, mrv: 12 },
      advanced: { mev: 4, mavMin: 6, mavMax: 11, mrv: 15 },
    },
  },
  lower_back: {
    id: 'lower_back',
    groupId: 'back',
    nameZh: '下背（豎脊肌）',
    nameEn: 'Lower Back (Erector Spinae)',
    functionZh: '維持脊椎抗屈曲與伸展穩定，是深蹲、硬舉與划船的力量傳導核心。',
    recoveryHours: 72,
    landmarks: {
      beginner: { mev: 2, mavMin: 3, mavMax: 5, mrv: 7 },
      intermediate: { mev: 3, mavMin: 4, mavMax: 7, mrv: 9 },
      advanced: { mev: 3, mavMin: 5, mavMax: 8, mrv: 11 },
    },
  },

  // === Shoulders ===
  front_delts: {
    id: 'front_delts',
    groupId: 'shoulders',
    nameZh: '三角肌前束',
    nameEn: 'Anterior Deltoids',
    functionZh: '參與所有臥推與肩推，負責肩關節前屈，通常可從推舉獲得大量刺激。',
    recoveryHours: 48,
    landmarks: {
      beginner: { mev: 2, mavMin: 4, mavMax: 7, mrv: 10 },
      intermediate: { mev: 3, mavMin: 5, mavMax: 9, mrv: 12 },
      advanced: { mev: 4, mavMin: 6, mavMax: 10, mrv: 14 },
    },
  },
  side_delts: {
    id: 'side_delts',
    groupId: 'shoulders',
    nameZh: '三角肌中束',
    nameEn: 'Lateral Deltoids',
    functionZh: '主導肩外展，決定肩寬與視覺立體度，極耐高頻率孤立訓練。',
    recoveryHours: 48,
    landmarks: {
      beginner: { mev: 5, mavMin: 8, mavMax: 12, mrv: 16 },
      intermediate: { mev: 7, mavMin: 11, mavMax: 16, mrv: 22 },
      advanced: { mev: 8, mavMin: 13, mavMax: 20, mrv: 26 },
    },
  },
  rear_delts: {
    id: 'rear_delts',
    groupId: 'shoulders',
    nameZh: '三角肌後束',
    nameEn: 'Posterior Deltoids',
    functionZh: '負責肩水平外展與外旋，平衡前束張力、改善圓肩並撐起側面肩部厚實感。',
    recoveryHours: 48,
    landmarks: {
      beginner: { mev: 4, mavMin: 6, mavMax: 10, mrv: 14 },
      intermediate: { mev: 6, mavMin: 9, mavMax: 14, mrv: 18 },
      advanced: { mev: 7, mavMin: 11, mavMax: 17, mrv: 22 },
    },
  },
  rotator_cuff: {
    id: 'rotator_cuff',
    groupId: 'shoulders',
    nameZh: '肩袖穩定肌群',
    nameEn: 'Rotator Cuff (External/Internal)',
    functionZh: '將肱骨頭穩定於關節盂內，大重量推拉前必練的防夾擠護甲。',
    recoveryHours: 48,
    landmarks: {
      beginner: { mev: 2, mavMin: 3, mavMax: 5, mrv: 8 },
      intermediate: { mev: 2, mavMin: 4, mavMax: 6, mrv: 9 },
      advanced: { mev: 2, mavMin: 4, mavMax: 8, mrv: 10 },
    },
  },

  // === Arms ===
  biceps_long: {
    id: 'biceps_long',
    groupId: 'arms',
    nameZh: '二頭肌長頭（外側肌峰）',
    nameEn: 'Biceps Long Head (Peak)',
    functionZh: '手肘在軀幹後方（如上斜/貝葉斯彎舉）最能拉長並強化長頭肌峰。',
    recoveryHours: 48,
    landmarks: {
      beginner: { mev: 3, mavMin: 4, mavMax: 7, mrv: 9 },
      intermediate: { mev: 4, mavMin: 6, mavMax: 9, mrv: 12 },
      advanced: { mev: 5, mavMin: 7, mavMax: 11, mrv: 14 },
    },
  },
  biceps_short: {
    id: 'biceps_short',
    groupId: 'arms',
    nameZh: '二頭肌短頭（內側厚度）',
    nameEn: 'Biceps Short Head (Width)',
    functionZh: '手肘在身體前方（牧師凳、蜘蛛彎舉）優先徵召，增加正面視覺寬度。',
    recoveryHours: 48,
    landmarks: {
      beginner: { mev: 3, mavMin: 4, mavMax: 7, mrv: 9 },
      intermediate: { mev: 4, mavMin: 6, mavMax: 9, mrv: 12 },
      advanced: { mev: 5, mavMin: 7, mavMax: 11, mrv: 14 },
    },
  },
  brachialis: {
    id: 'brachialis',
    groupId: 'arms',
    nameZh: '肱肌（臂圍撐起關鍵）',
    nameEn: 'Brachialis & Brachioradialis',
    functionZh: '位於二頭深層，對握（鎚式）或反握彎舉能將二頭向上頂出，視覺顯粗。',
    recoveryHours: 48,
    landmarks: {
      beginner: { mev: 2, mavMin: 3, mavMax: 5, mrv: 7 },
      intermediate: { mev: 3, mavMin: 4, mavMax: 7, mrv: 9 },
      advanced: { mev: 3, mavMin: 5, mavMax: 8, mrv: 11 },
    },
  },
  triceps_long: {
    id: 'triceps_long',
    groupId: 'arms',
    nameZh: '三頭肌長頭',
    nameEn: 'Triceps Long Head',
    functionZh: '跨過肩關節，手臂高舉過頭才能完全拉長，是手臂整體圍度最大來源。',
    recoveryHours: 48,
    landmarks: {
      beginner: { mev: 3, mavMin: 5, mavMax: 8, mrv: 10 },
      intermediate: { mev: 4, mavMin: 6, mavMax: 10, mrv: 13 },
      advanced: { mev: 5, mavMin: 8, mavMax: 12, mrv: 15 },
    },
  },
  triceps_lateral_medial: {
    id: 'triceps_lateral_medial',
    groupId: 'arms',
    nameZh: '三頭肌外側與內側頭',
    nameEn: 'Triceps Lateral & Medial Heads',
    functionZh: '主導手肘伸直鎖定，在滑輪下壓、窄握推與雙槓撐體承受最高負荷。',
    recoveryHours: 48,
    landmarks: {
      beginner: { mev: 3, mavMin: 5, mavMax: 8, mrv: 10 },
      intermediate: { mev: 4, mavMin: 6, mavMax: 10, mrv: 13 },
      advanced: { mev: 5, mavMin: 8, mavMax: 12, mrv: 15 },
    },
  },
  forearms: {
    id: 'forearms',
    groupId: 'arms',
    nameZh: '前臂肌群（腕屈／腕伸／握力）',
    nameEn: 'Forearms & Grip',
    functionZh: '在硬舉與划船提供握力支撐，專門腕彎舉可強化前臂尺寸與腕關節穩定。',
    recoveryHours: 48,
    landmarks: {
      beginner: { mev: 2, mavMin: 3, mavMax: 6, mrv: 8 },
      intermediate: { mev: 2, mavMin: 4, mavMax: 7, mrv: 10 },
      advanced: { mev: 3, mavMin: 5, mavMax: 9, mrv: 12 },
    },
  },

  // === Legs & Glutes ===
  quads: {
    id: 'quads',
    groupId: 'legs',
    nameZh: '股四頭肌',
    nameEn: 'Quadriceps',
    functionZh: '負責膝關節伸直，高膝關節前移深蹲與腿屈伸共同打造完整股直/內/外側肌。',
    recoveryHours: 72,
    landmarks: {
      beginner: { mev: 6, mavMin: 8, mavMax: 12, mrv: 16 },
      intermediate: { mev: 8, mavMin: 11, mavMax: 16, mrv: 20 },
      advanced: { mev: 10, mavMin: 13, mavMax: 19, mrv: 24 },
    },
  },
  hamstrings: {
    id: 'hamstrings',
    groupId: 'legs',
    nameZh: '膕繩肌（股二頭）',
    nameEn: 'Hamstrings',
    functionZh: '兼具髖伸（RDL）與膝屈（腿彎舉）雙重功能，兩類動作缺一不可。',
    recoveryHours: 72,
    landmarks: {
      beginner: { mev: 4, mavMin: 6, mavMax: 10, mrv: 13 },
      intermediate: { mev: 6, mavMin: 9, mavMax: 13, mrv: 17 },
      advanced: { mev: 7, mavMin: 11, mavMax: 16, mrv: 20 },
    },
  },
  glutes_max: {
    id: 'glutes_max',
    groupId: 'legs',
    nameZh: '臀大肌',
    nameEn: 'Gluteus Maximus',
    functionZh: '最強有力的髖伸推進肌群，由深蹲拉伸位刺激搭配臀推頂峰張力最完整。',
    recoveryHours: 60,
    landmarks: {
      beginner: { mev: 4, mavMin: 6, mavMax: 10, mrv: 13 },
      intermediate: { mev: 6, mavMin: 9, mavMax: 14, mrv: 18 },
      advanced: { mev: 7, mavMin: 11, mavMax: 17, mrv: 22 },
    },
  },
  glutes_med: {
    id: 'glutes_med',
    groupId: 'legs',
    nameZh: '臀中與臀小肌（上臀／骨盆穩定）',
    nameEn: 'Gluteus Medius & Minimus',
    functionZh: '負責髖外展與單腳支撐骨盆防傾斜，打造圓潤上臀線並保護膝蓋不內扣。',
    recoveryHours: 48,
    landmarks: {
      beginner: { mev: 2, mavMin: 4, mavMax: 6, mrv: 9 },
      intermediate: { mev: 3, mavMin: 5, mavMax: 8, mrv: 11 },
      advanced: { mev: 4, mavMin: 6, mavMax: 10, mrv: 14 },
    },
  },
  adductors: {
    id: 'adductors',
    groupId: 'legs',
    nameZh: '大腿內收肌（內側厚實度）',
    nameEn: 'Hip Adductors',
    functionZh: '支撐深蹲底部發力並決定大腿內側飽滿度，可透過深蹲或內收機強化。',
    recoveryHours: 60,
    landmarks: {
      beginner: { mev: 2, mavMin: 3, mavMax: 5, mrv: 7 },
      intermediate: { mev: 2, mavMin: 4, mavMax: 7, mrv: 10 },
      advanced: { mev: 3, mavMin: 5, mavMax: 9, mrv: 12 },
    },
  },
  calves_gastroc: {
    id: 'calves_gastroc',
    groupId: 'legs',
    nameZh: '小腿腓腸肌（直膝站姿）',
    nameEn: 'Calves (Gastrocnemius)',
    functionZh: '跨過膝關節，必須在膝蓋打直時做足踝背屈拉伸與提踵才能有效刺激。',
    recoveryHours: 48,
    landmarks: {
      beginner: { mev: 4, mavMin: 6, mavMax: 9, mrv: 12 },
      intermediate: { mev: 5, mavMin: 7, mavMax: 11, mrv: 15 },
      advanced: { mev: 6, mavMin: 9, mavMax: 14, mrv: 18 },
    },
  },
  calves_soleus: {
    id: 'calves_soleus',
    groupId: 'legs',
    nameZh: '小腿比目魚肌（屈膝坐姿）',
    nameEn: 'Calves (Soleus)',
    functionZh: '屈膝約 90 度時腓腸肌張力降低，坐姿提踵可獨立強化深層比目魚肌寬度。',
    recoveryHours: 48,
    landmarks: {
      beginner: { mev: 2, mavMin: 4, mavMax: 6, mrv: 8 },
      intermediate: { mev: 3, mavMin: 5, mavMax: 8, mrv: 10 },
      advanced: { mev: 4, mavMin: 6, mavMax: 9, mrv: 12 },
    },
  },

  // === Core ===
  abs: {
    id: 'abs',
    groupId: 'core',
    nameZh: '腹直肌（上／下腹）',
    nameEn: 'Rectus Abdominis',
    functionZh: '負責脊椎前屈（捲腹）與骨盆後傾（懸垂舉腿），帶負重漸進才能練出深邃塊狀。',
    recoveryHours: 48,
    landmarks: {
      beginner: { mev: 4, mavMin: 6, mavMax: 9, mrv: 12 },
      intermediate: { mev: 5, mavMin: 7, mavMax: 11, mrv: 15 },
      advanced: { mev: 6, mavMin: 9, mavMax: 14, mrv: 18 },
    },
  },
  obliques: {
    id: 'obliques',
    groupId: 'core',
    nameZh: '腹內外斜肌（側腹線條）',
    nameEn: 'Obliques',
    functionZh: '負責軀幹旋轉、側屈與抵抗側向彎折，提升運動爆發與腰腹緊緻感。',
    recoveryHours: 48,
    landmarks: {
      beginner: { mev: 2, mavMin: 4, mavMax: 6, mrv: 9 },
      intermediate: { mev: 3, mavMin: 5, mavMax: 8, mrv: 11 },
      advanced: { mev: 4, mavMin: 6, mavMax: 10, mrv: 13 },
    },
  },
  transverse_core: {
    id: 'transverse_core',
    groupId: 'core',
    nameZh: '深層核心＆抗旋轉（腹橫肌）',
    nameEn: 'Transverse Abdominis & Deep Core',
    functionZh: '如天然腰帶維持腹內壓（Bracing），確保大重量深蹲與硬舉下背安全。',
    recoveryHours: 48,
    landmarks: {
      beginner: { mev: 2, mavMin: 4, mavMax: 6, mrv: 9 },
      intermediate: { mev: 3, mavMin: 4, mavMax: 7, mrv: 10 },
      advanced: { mev: 3, mavMin: 5, mavMax: 8, mrv: 12 },
    },
  },
};

export const ALL_SUB_MUSCLE_IDS: SubMuscleId[] = Object.keys(SUB_MUSCLES) as SubMuscleId[];

export const MUSCLE_GROUPS_DESC_EN: Record<MuscleGroupId, string> = {
  chest: 'Split into clavicular upper, sternal mid, and costal lower fibers driving horizontal adduction and shoulder flexion.',
  back: 'Encompasses lats for V-taper width, mid/low traps & rhomboids for thickness, upper traps, and erector spinae.',
  shoulders: 'Covers anterior, lateral, and posterior deltoids alongside deep rotator-cuff joint stabilizers.',
  arms: 'Covers biceps long/short heads, brachialis, triceps long & lateral/medial heads, and forearm flexors/extensors.',
  legs: 'Largest body complex: quadriceps, hamstrings, gluteus maximus/medius, adductors, gastrocnemius, and soleus.',
  core: 'Integrates rectus abdominis, obliques, and deep anti-rotation/anti-extension trunk stabilization.',
};

export const SUB_MUSCLES_FUNCTION_EN: Record<SubMuscleId, string> = {
  upper_chest: 'Drives shoulder flexion and upward-diagonal adduction, building upper-chest fullness under the collarbone.',
  mid_chest: 'Primary driver of horizontal presses and flyes, forming core pectoral thickness and mass.',
  lower_chest: 'Drives downward adduction and shoulder extension, carving crisp lower-pec definition.',
  lats: 'Drives shoulder extension (pullovers/close rows) and adduction (pulldowns/pull-ups) to create V-taper width.',
  upper_back: 'Retracts and depresses scapulae, creating mid-back thickness and upright shoulder carriage.',
  upper_traps: 'Elevates and upwardly rotates scapulae, stabilizing the shoulder girdle during deadlifts and overhead work.',
  lower_back: 'Maintains spinal bracing and extension stability under squats, deadlifts, and heavy rows.',
  front_delts: 'Assists all horizontal and overhead pressing via shoulder flexion; gets strong indirect stimulus from compounds.',
  side_delts: 'Primary abductor creating upper-body width and 3D shoulder cap; recovers fast for higher frequency.',
  rear_delts: 'Drives horizontal abduction and external rotation, balancing anterior pull to combat rounded shoulders.',
  rotator_cuff: 'Centers the humeral head cleanly inside the glenoid socket to protect against pressing impingement.',
  biceps_long: 'Outer biceps head maximally stretched when elbows travel behind the torso (incline or Bayesian curls).',
  biceps_short: 'Inner biceps head preferentially recruited when elbows sit in front of the torso (preacher or spider curls).',
  brachialis: 'Deep elbow flexor beneath the biceps pushed upward with neutral hammer or reverse grips to add arm thickness.',
  triceps_long: 'Crosses the shoulder joint; requires overhead arm elevation for full stretch and represents the largest triceps mass.',
  triceps_lateral_medial: 'Main elbow-extension lockers stressed heavily during cable pushdowns, close-grip pressing, and dips.',
  forearms: 'Supports heavy pulling grip strength and wrist stability with dedicated flexor/extensor training.',
  quads: 'Drives knee extension; high knee-travel squats combined with leg extensions cover all four quadriceps heads.',
  hamstrings: 'Bifunctional hip extensors (RDLs) and knee flexors (leg curls) — both patterns are essential.',
  glutes_max: 'Most powerful hip-extension mover; deep stretched squats paired with peak-tension hip thrusts work best.',
  glutes_med: 'Abducts the hip and levels the pelvis on single-leg stance, shaping the upper glute shelf and preventing knee valgus.',
  adductors: 'Assists out of the squat hole and builds inner-thigh fullness via deep squats or adduction work.',
  calves_gastroc: 'Crosses the knee joint and requires straight-leg dorsiflexion stretches and raises for peak stimulation.',
  calves_soleus: 'Deep calf muscle isolated best with ~90° bent knees during seated calf raises.',
  abs: 'Drives spinal flexion (crunches) and posterior pelvic tilt (hanging leg raises); responds well to progressive loading.',
  obliques: 'Controls trunk rotation, side flexion, and anti-lateral bend for a crisp, athletic midsection.',
  transverse_core: 'Acts as a natural weightlifting belt creating intra-abdominal bracing to keep squats and deadlifts safe.',
};

for (const id of MUSCLE_GROUP_ORDER) {
  MUSCLE_GROUPS[id].shortDescEn = MUSCLE_GROUPS_DESC_EN[id];
}
for (const id of ALL_SUB_MUSCLE_IDS) {
  SUB_MUSCLES[id].functionEn = SUB_MUSCLES_FUNCTION_EN[id];
}

export function getMuscleGroupName(id: MuscleGroupId, lang: AppLanguage): string {
  return lang === 'en' ? MUSCLE_GROUPS[id].nameEn : MUSCLE_GROUPS[id].nameZh;
}

export function getMuscleGroupDesc(id: MuscleGroupId, lang: AppLanguage): string {
  return lang === 'en' ? MUSCLE_GROUPS_DESC_EN[id] : MUSCLE_GROUPS[id].shortDescZh;
}

export function getSubMuscleName(id: SubMuscleId, lang: AppLanguage): string {
  return lang === 'en' ? SUB_MUSCLES[id].nameEn : SUB_MUSCLES[id].nameZh;
}

export function getSubMuscleFunction(id: SubMuscleId, lang: AppLanguage): string {
  return lang === 'en' ? SUB_MUSCLES_FUNCTION_EN[id] : SUB_MUSCLES[id].functionZh;
}

export function getSubMusclesByGroup(groupId: MuscleGroupId): SubMuscleInfo[] {
  return ALL_SUB_MUSCLE_IDS.map((id) => SUB_MUSCLES[id]).filter(
    (m) => m.groupId === groupId
  );
}
