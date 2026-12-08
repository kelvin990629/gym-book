import { AppLanguage, TrainingMethod } from '../types';

export interface LocalizedTrainingMethod {
  id: string;
  name: string;
  secondaryName?: string;
  category: TrainingMethod['category'];
  summary: string;
  mechanism: string;
  howToSteps: string[];
  pros: string[];
  cons: string[];
  bestFor: string;
  example: string;
}

export const METHOD_CATEGORY_LABELS_EN: Record<TrainingMethod['category'], string> = {
  progression: 'Progression & Volume',
  set_structure: 'Set Structures',
  intensity: 'Intensity Techniques',
  biomechanics: 'Biomechanics & Tension',
  recovery: 'Recovery & Periodization',
};

interface MethodEnFields {
  summaryEn: string;
  mechanismEn: string;
  howToStepsEn: string[];
  prosEn: string[];
  consEn: string[];
  bestForEn: string;
  exampleEn: string;
}

export const TRAINING_METHODS_EN: Record<string, MethodEnFields> = {
  double_progression: {
    summaryEn:
      'The safest, most reliable hypertrophy progression model: hold weight constant until every working set hits the top of your rep range, then add weight.',
    mechanismEn:
      'By working inside a rep corridor (such as 8–12 reps), you avoid forcing heavier loads with sloppy technique every week. Only after your muscles and nervous system adapt to own the top rep limit cleanly do you step up to the next load.',
    howToStepsEn: [
      'Pick target sets and a rep range for the lift (e.g., 3 × 8–12 reps at 1–2 RIR).',
      'Keep weight constant across sessions and try to add 1–2 clean reps across sets.',
      'Once every working set hits the upper bound with good form (e.g., 12, 12, 12), increase load by 2.5–5 kg for compounds or 1–2.5 kg for isolations.',
      'After increasing weight, reps naturally drop back toward the lower end (e.g., 8, 8, 8) and the cycle repeats.',
    ],
    prosEn: [
      'Dramatically lowers ego-lifting and joint injury risk',
      'Balances mechanical tension with measurable progressive volume',
      'Works across barbells, dumbbells, cables, machines, and bodyweight',
    ],
    consEn: [
      'When small isolations (like lateral raises) jump awkwardly between dumbbell pairs (e.g., 8 kg → 10 kg), widen the rep range to 10–18 before jumping.',
    ],
    bestForEn: '90%+ of hypertrophy compounds and isolations (bench, rows, RDL, curls, lateral raises)',
    exampleEn:
      'Incline Dumbbell Press 24 kg: Week 1 9/8/8 → Week 2 11/10/9 → Week 3 12/12/12 (goal met!) → Week 4 26 kg: 9/8/8.',
  },
  straight_sets: {
    summaryEn:
      'The foundation of strength and hypertrophy: perform one hard set, rest 90–180 seconds cleanly, and repeat for peak mechanical tension.',
    mechanismEn:
      'Full rest lets phosphocreatine (ATP-PCr) replenish and clears local metabolic fatigue so the next set still recruits high-threshold motor units at heavy loads.',
    howToStepsEn: [
      'Rest 2–3.5 minutes (120–210 sec) on heavy compounds and 60–120 sec on single-joint isolations.',
      'Keep weight steady across sets and focus on strict technique into the final 5 high-tension effective reps.',
    ],
    prosEn: [
      'Highest per-set stimulus quality and easiest volume tracking',
      'Most predictable central and local fatigue recovery',
    ],
    consEn: ['Takes longer in the gym compared with supersets or drop sets'],
    bestForEn: 'Primary multi-joint lifts: squats, deadlifts, bench presses, overhead presses, pull-ups',
    exampleEn: 'High-bar barbell squat: 3 sets × 6–8 reps, resting 180 seconds between sets.',
  },
  rpe_rir: {
    summaryEn:
      'Autoregulate effort using Reps in Reserve (RIR) instead of rigid 1RM percentages so training adapts to your daily readiness.',
    mechanismEn:
      'Muscle growth hinges on the final ~5 demanding reps near failure. Stopping at 1–2 RIR (1–2 clean reps left in the tank) captures >90% of the hypertrophy signal while keeping fatigue sharply lower.',
    howToStepsEn: [
      'RIR 0 = true muscular failure (cannot complete another clean rep); RIR 1 = 1 rep in reserve (RPE 9).',
      'Keep primary barbell compounds around 1–2 RIR so spinal stability and bar speed stay sharp.',
      'Push safe machine and cable isolations to 0 RIR on the final set when appropriate.',
    ],
    prosEn: [
      'Naturally scales up on great days and backs off when sleep or stress is rough',
      'More practical than rigid 1RM percentage math during life fluctuations',
    ],
    consEn: [
      'True beginners sometimes misjudge RIR for the first 1–2 months until safely testing true 0 RIR on stable machines',
    ],
    bestForEn: 'Year-round intensity management across any split',
    exampleEn:
      'Target 2 RIR (RPE 8): bar speed slows noticeably on rep 10 while you finish with roughly 2 clean reps still possible.',
  },
  mev_mav_mrv: {
    summaryEn:
      'Manage weekly hypertrophy volume per muscle cleanly using MEV (Minimum Effective), MAV (Optimal Window), and MRV (Max Recoverable).',
    mechanismEn:
      '• MEV: Minimum weekly sets needed to stimulate growth.\n• MAV: Maximum Adaptive Volume — the sweet spot of high growth and steady recovery (typically ~10–18 sets/week for major muscles).\n• MRV: Above this cap, accumulated fatigue outpaces recovery and performance stalls.',
    howToStepsEn: [
      'Counting rule: primary muscles receive 1.0 fractional set, secondary synergists receive 0.5 set (e.g., 3 sets flat bench = 3 mid chest + 1.5 front delt + 1.5 triceps); warm-ups excluded.',
      'GymBook Planner calculates this live—aim to keep priority muscles in the green MAV band.',
      'To specialize on lagging body parts (like side delts or upper chest), raise their volume toward upper MAV while holding other muscles near MEV.',
    ],
    prosEn: [
      'Eliminates guesswork around doing too few or too many sets',
      'Lets you allocate recovery budget directly toward weak points',
    ],
    consEn: ['Only counts if every working set is full-ROM and taken close to failure (0–3 RIR)'],
    bestForEn: 'Overall weekly split design and weak-point specialization in GymBook Planner',
    exampleEn:
      '2×/week PPL: Incline DB press 3 sets + Low-to-high fly 3 sets = 6 direct upper chest sets + ~2 fractional sets from flat pressing = ~8 sets right inside intermediate MAV.',
  },
  antagonist_superset: {
    summaryEn:
      'Pair opposing muscle groups back-to-back (chest + back, biceps + triceps) to cut session time nearly in half without losing strength.',
    mechanismEn:
      'While one muscle contracts, its antagonist naturally relaxes and clears metabolites. Alternating bench press with rows or curls with triceps extensions preserves near-straight-set load output in dramatically less time.',
    howToStepsEn: [
      'Pair two non-competing lifts nearby (e.g., DB bench + 1-arm DB row, EZ curl + rope pushdown, leg extension + seated leg curl).',
      'Finish 1 set of Exercise A → catch breath 20–30 sec → perform Exercise B → rest 90–120 sec before next round.',
    ],
    prosEn: [
      'Saves 35–45% total gym time',
      'No strength loss (and often slightly better blood flow and pump)',
      'Huge time saver on arm and isolation blocks',
    ],
    consEn: [
      'Avoid hogging two high-demand racks during peak gym hours; never superset heavy squats and deadlifts',
    ],
    bestForEn: 'Arm pairings (biceps + triceps), cable stations, leg extension + curl machines',
    exampleEn:
      '[A1] Overhead Rope Extension 12 reps → 20s → [A2] Bayesian Cable Curl 12 reps → rest 90s (zero machine switching!).',
  },
  drop_set: {
    summaryEn:
      'Hit failure on a working set, immediately strip 20–30% load with zero rest, and keep repping to pack intense metabolic stress into seconds.',
    mechanismEn:
      'Muscular failure only means you cannot move the current load—remaining motor units can still contract cleanly against a lighter load. Pin-loaded machines and dumbbell racks allow 5-second drops.',
    howToStepsEn: [
      'Reserve exclusively for the FINAL set of safe isolation exercises (avoid on every set).',
      'Take the set cleanly to 0–1 RIR, then drop the weight 20–30% within 5 seconds.',
      'Immediately continue to near failure (~6–10 more reps), optionally doing a second drop.',
    ],
    prosEn: [
      'Time-efficient way to boost total stimulus and deep pump',
      'Seamless on cables, machines, and lateral raises',
    ],
    consEn: [
      'High local fatigue and soreness; unsafe for heavy squats, deadlifts, or bent-over barbell lifts',
    ],
    bestForEn: 'Final set of lateral raises, machine flyes, leg extensions, seated leg curls, or pushdowns',
    exampleEn:
      'DB Lateral Raise 10 kg × 14 to failure → drop immediately to 7 kg × 10 → 4 kg × 10 done.',
  },
  rest_pause_myoreps: {
    summaryEn:
      'Take brief 10–20 second breaths between 3–5 rep mini-sets so every single rep after activation delivers full-threshold effective stimulation.',
    mechanismEn:
      'Myo-Reps starts with a 12–20 rep activation set to recruit tired high-threshold fibers. Resting just 10–15 seconds restores enough ATP for 3–5 more high-tension reps per mini-set without losing recruitment.',
    howToStepsEn: [
      'Perform 1 activation set near failure (e.g., 15 reps at 1 RIR).',
      'Set the weight down and take 3–5 deep breaths (~10–15 sec).',
      'Immediately crank out 3–5 reps with the same weight; repeat mini-sets 3–4 rounds until output drops below 3 reps.',
    ],
    prosEn: [
      'Over 50% faster than 3 straight sets with comparable hypertrophy',
      'Zero plate stripping needed',
    ],
    consEn: [
      'Best restricted to cables, machines, calves, and arms; never use on heavy squats or deadlifts',
    ],
    bestForEn: 'Bicep curls, calf raises, lateral raises, leg extensions, cable crunches',
    exampleEn:
      'Seated Calf Raise 15 reps → 15s → 5 reps → 15s → 4 reps → 15s → 4 reps, finished!',
  },
  lengthened_partials: {
    summaryEn:
      'Modern hypertrophy spotlight: after hitting failure on full reps, continue doing controlled half-reps strictly in the stretched bottom half.',
    mechanismEn:
      'Recent hypertrophy research shows high stretch-mediated tension is a massive growth driver. When pull-ups, rows, lateral raises, or calf raises fail to clear the top contraction, you still have plenty of force in the stretched bottom half for 3–6 more quality partial reps.',
    howToStepsEn: [
      'Complete full range-of-motion reps cleanly until you can no longer reach full contraction.',
      'Instead of quitting, stay controlled and perform 3–5 smooth partial reps through the bottom 1/3–1/2 stretched range without bouncing.',
    ],
    prosEn: [
      'Produces marked extra growth in lats, hamstrings, pecs, biceps long head, and calves',
      'Requires zero extra time or equipment',
    ],
    consEn: [
      'Elevates delayed muscle soreness; apply selectively on final sets and never use jerky momentum',
    ],
    bestForEn: 'Pull-ups, lat pulldowns, chest-supported rows, calf raises, Bayesian curls, cable lateral raises',
    exampleEn:
      'Standing Calf Raise: hit 12 full reps to failure → continue directly with 6 controlled bottom-half stretch partials.',
  },
  eccentric_tempo: {
    summaryEn:
      'Lower with a controlled 2–3 sec eccentric and brief bottom pause to eliminate bounce, lock in technique, and protect tendons.',
    mechanismEn:
      'Muscles tolerate higher mechanical tension during eccentric lengthening. A 2–4 second lowering phase increases quality time-under-tension, kills elastic bounce, and reveals weak spots in your bar path.',
    howToStepsEn: [
      'Use a 3-1-1-0 cadence: 3s controlled lowering → 1s pause at full stretch → 1s strong concentric drive → 0s stall at lockout.',
      'Avoid ultra-slow 6–8s reps which force too light a weight; 2–3s smooth control offers the best tension return.',
    ],
    prosEn: [
      'Breaks plateaus, fixes mind-muscle connection, and prevents sloppy bouncing',
      'Strengthens tendons and bottom-position stability',
    ],
    consEn: ['Requires roughly 10–15% less load for the same rep target — leave ego at the door'],
    bestForEn: 'Any lift where you lose feel or rely on rebound (bench, squats, calves, preacher curls)',
    exampleEn: 'Flat DB Press: 3s lower to deep stretch → 1s dead stop → forceful drive back up.',
  },
  cluster_sets: {
    summaryEn:
      'Break a heavy set into mini clusters (2–3 reps + 15–20s rack rest) to accumulate heavy high-velocity volume with sharp technique.',
    mechanismEn:
      'When 85% 1RM normally caps you at 4 straight reps, re-racking for 20 seconds every 2 reps lets you finish 6–8 clean heavy reps at near-5RM loading with minimal form breakdown.',
    howToStepsEn: [
      'Load roughly your 4–6RM (~85% 1RM).',
      'Perform 2 reps → re-rack 15–20s → 2 reps → rest 20s → 2 reps (6 total reps = 1 cluster set).',
      'Rest a full 3 minutes before repeating.',
    ],
    prosEn: [
      'Keeps bar velocity fast and spine mechanics crisp under heavy load',
      'Outstanding strength and neural recruitment builder',
    ],
    consEn: ['Only practical on racked barbells or pull-up stations (awkward with heavy dumbbells)'],
    bestForEn: 'Barbell squats, barbell bench press, standing overhead press, weighted pull-ups',
    exampleEn: 'Barbell OHP 60 kg: 2 reps → 20s → 2 reps → 20s → 2 reps (6 crisp reps with your 4RM!).',
  },
  pyramid_reverse: {
    summaryEn:
      'After thorough warm-ups, attack your heaviest top set fresh on Set 1, then drop load 10–15% for higher reps on Sets 2–3.',
    mechanismEn:
      'Traditional ascending pyramids fatigue you before you ever touch your heaviest weight. RPT places maximum neural focus on your heaviest PR attempt first, then collects quality hypertrophy volume at lighter weights.',
    howToStepsEn: [
      'Complete full non-fatiguing ramp-up warm-ups (bar×10, 50%×5, 75%×3, 90%×1).',
      'Set 1: Heaviest working weight for 6–8 reps (1 RIR). Rest 3 minutes.',
      'Set 2: Drop load 10% for 8–10 reps; Set 3: drop another 10% for 10–12 reps.',
    ],
    prosEn: [
      'Excellent during fat-loss cuts or short sessions (retains top strength + volume)',
      'Lets you chase PRs completely fresh',
    ],
    consEn: ['Requires disciplined gradual warm-ups before attacking Set 1 heavy'],
    bestForEn: 'Barbell bench, weighted chins/pull-ups, barbell squats, seated DB shoulder press',
    exampleEn: 'Incline DB Press (warmed up): Set 1 32 kg×6 → Set 2 28 kg×9 → Set 3 24 kg×12.',
  },
  pre_exhaustion: {
    summaryEn:
      'Default to heavy compounds first; only use light non-fatiguing isolation activation beforehand if synergists chronically steal the feel.',
    mechanismEn:
      'Normally multi-joint compounds come first while energy peaks. However, if long arms or leverage make triceps take over bench press or biceps steal rows, 2 light 12–15 rep pre-activation sets prime target motor units.',
    howToStepsEn: [
      'Standard priority (90% of lifts): compounds first → isolations second.',
      'Pre-activation tweak: perform 2 light sets of straight-arm pulldowns (for lats) or light pec deck (for chest) leaving 3–4 RIR so you pump the target without fatiguing it before pressing or pulling.',
    ],
    prosEn: ['Solves stubborn mind-muscle connection gaps caused by limb-length leverage'],
    consEn: ['Pushing pre-exhaustion to failure ruins heavy compound performance — keep it light'],
    bestForEn: 'Lifters who only feel front delts/triceps on chest day or arms on back day',
    exampleEn: '2 light sets of straight-arm cable pulldowns (3 RIR) right before weighted lat pulldowns.',
  },
  resistance_profile_pairing: {
    summaryEn:
      'Pair exercises cleanly by resistance profile: one peaking in the stretched position plus one peaking near peak contraction.',
    mechanismEn:
      'Different setups load different parts of the range of motion: incline curls peak at the bottom stretch, while spider curls peak at top squeeze. Pairing both covers all fiber regions without redundant junk volume.',
    howToStepsEn: [
      'Check GymBook resistance badges (Stretched / Midrange / Shortened) on every exercise card.',
      'Ensure each primary muscle gets at least one stretched-biased movement plus a midrange or shortened peak movement.',
    ],
    prosEn: [
      'Prevents repetitive junk volume with identical loading curves',
      'Maximizes 3D muscle development across chest, arms, back, and glutes/legs',
    ],
    consEn: ['Requires matching setups consciously (GymBook already labels every exercise for you)'],
    bestForEn: 'Smart exercise selection across hypertrophy splits',
    exampleEn:
      '• Chest: Incline DB Press (Stretched) + Pec Deck (Shortened)\n• Triceps: Overhead Rope Ext (Stretched Long Head) + Pushdown (Peak)\n• Legs/Glutes: Split Squat/RDL (Stretched) + Hip Thrust (Shortened)',
  },
  deload_week: {
    summaryEn:
      'Schedule a planned 1-week volume & intensity drop every 5–8 hard weeks to flush fatigue and trigger supercompensation PRs.',
    mechanismEn:
      'Sustained hard training builds cumulative joint and CNS fatigue that masks real strength gains (Fitness-Fatigue model). Halving sets and dropping intensity to 3–4 RIR clears fatigue in 7 days so performance rebounds higher.',
    howToStepsEn: [
      'Triggers: 2 consecutive weeks of regression on core lifts, lingering joint aches, poor sleep/drive, or finishing 6–8 hard progressive weeks.',
      'Protocol: keep the same movements, cut sets in half (e.g., 4 sets → 1–2 sets), and reduce weight ~20% (or reps by half) leaving 3–4 RIR.',
      'Never test 1RMs or train to failure during a deload — return fresh the next week.',
    ],
    prosEn: [
      'Protects tendons and connective tissues before minor tweaks become injuries',
      'Often unlocks multi-lift PRs immediately the following week',
    ],
    consEn: ['Psychologically feels "too easy" at first — yet it is essential for long-term progress'],
    bestForEn: 'Intermediate and advanced lifters every 6–8 weeks or when breaking through stalls',
    exampleEn: 'Normal 4 × 80 kg×10 bench → Deload week: 2 × 70 kg×8 crisp & easy, finish in 30 minutes.',
  },
};

export function getMethodCategoryLabel(
  cat: TrainingMethod['category'],
  lang: AppLanguage
): string {
  if (lang === 'en') return METHOD_CATEGORY_LABELS_EN[cat];
  const zhMap: Record<TrainingMethod['category'], string> = {
    progression: '漸進與課表量控制',
    set_structure: '組別與配對結構',
    intensity: '高強度榨乾技巧',
    biomechanics: '力學與阻力曲線',
    recovery: '恢復與週期管理',
  };
  return zhMap[cat];
}

export function getLocalizedTrainingMethod(
  m: TrainingMethod,
  lang: AppLanguage
): LocalizedTrainingMethod {
  const en = lang === 'en' ? TRAINING_METHODS_EN[m.id] : undefined;
  if (en) {
    return {
      id: m.id,
      name: m.nameEn,
      category: m.category,
      summary: en.summaryEn,
      mechanism: en.mechanismEn,
      howToSteps: en.howToStepsEn,
      pros: en.prosEn,
      cons: en.consEn,
      bestFor: en.bestForEn,
      example: en.exampleEn,
    };
  }
  return {
    id: m.id,
    name: m.nameZh,
    secondaryName: m.nameEn,
    category: m.category,
    summary: m.summaryZh,
    mechanism: m.mechanismZh,
    howToSteps: m.howToStepsZh,
    pros: m.prosZh,
    cons: m.consZh,
    bestFor: m.bestForZh,
    example: m.exampleZh,
  };
}
