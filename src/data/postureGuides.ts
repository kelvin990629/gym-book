import { PostureIssueId } from '../types';

export interface PostureRecommendedItem {
  exerciseId: string;
  sets: number;
  repMin: number;
  repMax: number;
  restSec: number;
  noteZh: string;
}

export interface PostureIssueGuide {
  id: PostureIssueId;
  titleZh: string;
  subtitleZh: string;
  selfCheckZh: string;
  tightMusclesZh: string;
  weakMusclesZh: string;
  dailyMinutes: number;
  recommendedItems: PostureRecommendedItem[];
}

export interface HomeProgressionLadder {
  id: string;
  titleZh: string;
  focusPostureZh: string;
  bodyweightId: string;
  bodyweightNoteZh: string;
  dumbbellId: string;
  dumbbellNoteZh: string;
  barbellId: string;
  barbellNoteZh: string;
}

export const POSTURE_ISSUE_LABELS: Record<PostureIssueId, string> = {
  rounded_shoulders: '圓肩駝背',
  forward_head: '烏龜頸',
  anterior_pelvic_tilt: '骨盆前傾',
  pelvic_asymmetry: '高低肩／核心失穩',
};

export const POSTURE_ISSUES: PostureIssueGuide[] = [
  {
    id: 'rounded_shoulders',
    titleZh: '圓肩駝背／含胸（Upper Crossed Syndrome）',
    subtitleZh: '長時間用電腦與滑手機，肩膀往前內扣、上背顯厚',
    selfCheckZh:
      '自然站立雙手垂放兩側：若大拇指明顯朝內轉、或靠牆站時後腦勺與手背要拱腰才摸得到牆，即屬典型圓肩駝背。',
    tightMusclesZh: '胸大肌、胸小肌、前三角肌與上斜方肌過度緊縮。',
    weakMusclesZh: '中下斜方肌、菱形肌、棘下肌（肩外旋肌群）與胸椎伸肌力量不足。',
    dailyMinutes: 12,
    recommendedItems: [
      {
        exerciseId: 'cat_cow_thoracic',
        sets: 2,
        repMin: 8,
        repMax: 10,
        restSec: 30,
        noteZh: '先鬆開僵硬胸椎，配合慢吸慢吐 4 秒',
      },
      {
        exerciseId: 'doorway_pec_stretch',
        sets: 2,
        repMin: 30,
        repMax: 45,
        restSec: 30,
        noteZh: '左右側各伸展 30–45 秒（不聳肩、不凹腰）',
      },
      {
        exerciseId: 'wall_angel_slide',
        sets: 3,
        repMin: 8,
        repMax: 12,
        restSec: 45,
        noteZh: '腰緊貼牆、核心微收，向上滑到能貼牆的最高處即可',
      },
      {
        exerciseId: 'prone_ytw_raise',
        sets: 3,
        repMin: 8,
        repMax: 12,
        restSec: 60,
        noteZh: '徒手穩做後可各持 0.5–1.5kg 輕啞鈴進階',
      },
      {
        exerciseId: 'db_external_rotation',
        sets: 2,
        repMin: 12,
        repMax: 15,
        restSec: 45,
        noteZh: '手肘夾小毛巾，可用水瓶或 1–2kg 啞鈴矯正肩內旋',
      },
    ],
  },
  {
    id: 'forward_head',
    titleZh: '烏龜頸／頸前引（Forward Head Posture）',
    subtitleZh: '頭部常態前伸超過肩膀中線，易肩頸痠緊與上斜方肥厚',
    selfCheckZh:
      '側面拍照看耳垂與肩膀中點是否在同一條垂直線上：若耳垂明顯超前 2 公分以上，深層頸屈肌已長期休眠。',
    tightMusclesZh: '枕下肌群、上斜方肌、胸鎖乳突肌與肩胛提肌代償緊繃。',
    weakMusclesZh: '深層頸屈肌、中下斜方肌與胸椎穩定伸展肌群。',
    dailyMinutes: 10,
    recommendedItems: [
      {
        exerciseId: 'chin_tuck_isometric',
        sets: 3,
        repMin: 8,
        repMax: 12,
        restSec: 45,
        noteZh: '每下平推收回停留 5 秒（不要做成低頭點頭）',
      },
      {
        exerciseId: 'wall_angel_slide',
        sets: 3,
        repMin: 8,
        repMax: 12,
        restSec: 45,
        noteZh: '將頭與上胸一起拉回牆面垂直中線',
      },
      {
        exerciseId: 'childs_pose_release',
        sets: 2,
        repMin: 35,
        repMax: 45,
        restSec: 30,
        noteZh: '手掌心微朝天，釋放上斜方與闊背張力（停留秒數）',
      },
      {
        exerciseId: 'db_two_arm_bent_row',
        sets: 3,
        repMin: 10,
        repMax: 14,
        restSec: 60,
        noteZh: '視線看前方地板維持頸椎中立，手握輕啞鈴強化中背鎖住肩膀',
      },
    ],
  },
  {
    id: 'anterior_pelvic_tilt',
    titleZh: '骨盆前傾／假小腹凸出（Lower Crossed Syndrome）',
    subtitleZh: '穿合身褲覺得小腹凸出、站久或仰臥腰後空隙很大易痠痛',
    selfCheckZh:
      '背靠牆雙腳離牆一拳：若腰與牆之間能輕易塞進整個拳頭且還有餘裕，骨盆前傾與臀腹無力多半同時存在。',
    tightMusclesZh: '髂腰肌（髖屈肌）、股直肌與下背豎脊肌長期緊繃。',
    weakMusclesZh: '臀大肌、膕繩肌與下腹／深層腹橫肌核心力量不足。',
    dailyMinutes: 14,
    recommendedItems: [
      {
        exerciseId: 'kneeling_hip_flexor_stretch',
        sets: 2,
        repMin: 30,
        repMax: 45,
        restSec: 30,
        noteZh: '先夾緊後腳屁股捲骨盆再微前移，左右側各 30–45 秒',
      },
      {
        exerciseId: 'dead_bug',
        sets: 3,
        repMin: 10,
        repMax: 12,
        restSec: 45,
        noteZh: '全程下腰死壓貼緊瑜珈墊，喚醒骨盆後傾核心控制',
      },
      {
        exerciseId: 'bodyweight_glute_bridge',
        sets: 3,
        repMin: 12,
        repMax: 15,
        restSec: 60,
        noteZh: '頂端夾臀停 2 秒不凹腰；純熟後可於髖部加放啞鈴或槓鈴',
      },
      {
        exerciseId: 'db_rdl',
        sets: 3,
        repMin: 10,
        repMax: 12,
        restSec: 75,
        noteZh: '學習臀部後推髖鉸鏈、強化無力的腿後膕繩與臀線',
      },
    ],
  },
  {
    id: 'pelvic_asymmetry',
    titleZh: '高低肩／骨盆歪斜與核心失穩',
    subtitleZh: '習慣翹二郎腿、重心只放單腳或長期單肩揹包造成左右不對稱',
    selfCheckZh:
      '面對鏡子放鬆站立觀察鎖骨與褲頭高度是否一高一低，或單腳站立 20 秒時其中一邊明顯狂晃歪斜。',
    tightMusclesZh: '慣用側腰方肌、單側闊背與闊筋膜張肌過度緊繃。',
    weakMusclesZh: '弱側臀中肌、腹內外斜肌與單邊脊椎抗旋轉深層穩定系統。',
    dailyMinutes: 12,
    recommendedItems: [
      {
        exerciseId: 'bird_dog',
        sets: 3,
        repMin: 10,
        repMax: 12,
        restSec: 45,
        noteZh: '想像背部放著水杯，慢速伸展對側手腳鎖平骨盆',
      },
      {
        exerciseId: 'single_leg_glute_bridge',
        sets: 3,
        repMin: 10,
        repMax: 12,
        restSec: 45,
        noteZh: '從較弱那邊先做，確保懸空側骨盆絕不歪斜下墜',
      },
      {
        exerciseId: 'side_plank',
        sets: 2,
        repMin: 25,
        repMax: 35,
        restSec: 45,
        noteZh: '每側撐穩秒數，可先採屈膝側棒式強化弱側腰側與臀中肌',
      },
      {
        exerciseId: 'single_arm_db_row',
        sets: 3,
        repMin: 10,
        repMax: 12,
        restSec: 60,
        noteZh: '用居家單啞鈴對抗左右背力落差，強迫弱側肩胛歸位',
      },
    ],
  },
];

export const HOME_PROGRESSION_LADDERS: HomeProgressionLadder[] = [
  {
    id: 'ladder_back_posture',
    titleZh: '美背開肩線條（對抗圓肩駝背核心鏈）',
    focusPostureZh: '改善圓肩、含胸、上背薄弱',
    bodyweightId: 'prone_ytw_raise',
    bodyweightNoteZh: '零器材先學「用肩胛夾背，不聳肩、不壓腰」，穩做 3×12 下。',
    dumbbellId: 'db_two_arm_bent_row',
    dumbbellNoteZh: '一手 2–6kg 啞鈴開始，練成站姿平背挺拔與中背真實厚度。',
    barbellId: 'bb_bent_over_row',
    barbellNoteZh: '準備好使用長槓／10–20kg 輕槓時，一次負荷更多肌群雕塑倒三角。',
  },
  {
    id: 'ladder_glute_pelvis',
    titleZh: '矯正骨盆前傾與飽滿臀線',
    focusPostureZh: '緩解假小腹與下背緊，喚醒臀大肌',
    bodyweightId: 'bodyweight_glute_bridge',
    bodyweightNoteZh: '學會頂端微捲尾椎夾臀 2 秒，完全沒有下背痠痛才進階。',
    dumbbellId: 'single_leg_glute_bridge',
    dumbbellNoteZh: '可從徒手單腳進階到「髖部放一隻 5–10kg 啞鈴」穩定單側臀中肌。',
    barbellId: 'bb_hip_thrust',
    barbellNoteZh: '肩背靠沙發／穩固椅緣用槓鈴＋泡棉墊負重臀推，塑性效果最快！',
  },
  {
    id: 'ladder_squat_legs',
    titleZh: '下肢穩定與膝蓋對齊力線',
    focusPostureZh: '防膝內扣、雕塑修長大腿線條',
    bodyweightId: 'goblet_squat',
    bodyweightNoteZh: '先不拿重量徒手（或雙手合十）練習下蹲不駝背、膝對腳尖。',
    dumbbellId: 'bulgarian_split_squat',
    dumbbellNoteZh: '手持一對 2–5kg 啞鈴執行保加利亞分腿蹲，居家超高CP值練臀腿！',
    barbellId: 'bb_high_bar_squat',
    barbellNoteZh: '已有深蹲架與長槓時，採輕槓漸進打造全面全身代謝引擎。',
  },
  {
    id: 'ladder_posterior_chain',
    titleZh: '後鏈挺拔與優雅天鵝背體態',
    focusPostureZh: '強化直立耐力、提拉臀腿交界處',
    bodyweightId: 'bird_dog',
    bodyweightNoteZh: '四足跪姿先學會中立核心下延伸髖部與肩部，不翻轉腰椎。',
    dumbbellId: 'db_rdl',
    dumbbellNoteZh: '雙手沿大腿滑動 3–8kg 啞鈴做 RDL，精準掌握屁股後推髖鉸鏈。',
    barbellId: 'bb_good_morning',
    barbellNoteZh: '空槓或輕槓放肩後執行早安式，全面鎖住下背核心與挺拔站姿。',
  },
  {
    id: 'ladder_upper_push',
    titleZh: '上肢胸肩支撐力（無駝背推舉）',
    focusPostureZh: '避免只練背卻胸肩無力不平衡',
    bodyweightId: 'pushups',
    bodyweightNoteZh: '女生剛起步可先做「手扶餐桌／床緣上斜伏地挺身」或跪姿標準版！',
    dumbbellId: 'db_flat_press',
    dumbbellNoteZh: '仰躺瑜珈墊即成「地板啞鈴臥推」，手肘碰地就安全回推不傷肩前囊。',
    barbellId: 'bb_flat_bench',
    barbellNoteZh: '有臥推椅與槓鈴架後採雙手對稱槓鈴推舉，清晰紀錄重量成長。',
  },
  {
    id: 'ladder_core_cuff',
    titleZh: '深層腹橫肌＋肩袖抗內旋',
    focusPostureZh: '收緊核心腰圍與保護纖細肩關節',
    bodyweightId: 'dead_bug',
    bodyweightNoteZh: '每天 3 組緩慢死蟲式，從根源解決站姿肋骨外翻與凸小腹。',
    dumbbellId: 'db_external_rotation',
    bodyweightLabel: '輕啞鈴／水瓶',
    dumbbellNoteZh: '1–2.5kg 輕啞鈴側臥肩外旋，把前傾內旋的圓肩骨關節真正拉回正位。',
    barbellId: 'standing_ohp',
    barbellNoteZh: '核心與肩關節打開穩定後，用輕槓直立過頭推建立最強直立核心張力！',
  } as HomeProgressionLadder,
];

export const HOME_WEIGHT_STARTER_GUIDE = {
  titleZh: '給剛從「徒手／線上影片」轉戰「居家啞鈴＆槓鈴」的她：4 個不傷身黃金原則',
  tipsZh: [
    '1. 先贏控制再拿重量：任何體態或徒手動作（如臀橋、YTW、死蟲）能完美維持不聳肩、不凹腰做滿 12–15 下，才代表神經肌肉準備好加上 1–3kg 啞鈴。',
    '2. 居家選配建議：女生探索居家負重最推薦「可調式啞鈴（單支 1–10kg）」＋「10–15kg 輕短槓／空槓」，先從水瓶或 2kg 開始感受張力就非常有感。',
    '3. 影片跟練＋逐步負重紀錄法：不用放棄喜歡的 YouTube 跟練影片！在 GymBook「影片跟練室」把原本純徒手的動作切換成「啞鈴」填上 2kg，App 會自動幫妳記住每週是否默默進步。',
    '4. 紅線警示（出現立刻降重回徒手）：只要感覺脖子前側緊、肩膀頂起接近耳朵、或臀腿動作變成下腰痠痛，就代表重量太重，馬上減輕一點做回標準軌道！',
  ],
};
