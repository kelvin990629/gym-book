import { AppLanguage, Routine, RoutineDay, RoutineExerciseItem } from '../types';

export interface TemplateEnEntry {
  name: string;
  description: string;
  days: Record<string, { name: string; focus: string }>;
  notes?: Record<string, string>;
}

export const TEMPLATES_EN: Record<string, TemplateEnEntry> = {
  tpl_ppl_6d: {
    name: 'Science-Based Push / Pull / Legs (6-Day Hypertrophy)',
    description:
      'Classic 6-day Push / Pull / Legs × 2 high-frequency split balancing stretched and shortened resistance profiles for full muscular development.',
    days: {
      ppl_d1: {
        name: 'Day 1 · Push A (Mid Chest / Front & Side Delts / Triceps)',
        focus: 'Flat bench priority + lateral delts + overhead triceps stretch',
      },
      ppl_d2: {
        name: 'Day 2 · Pull A (Lat Width / Mid Back / Biceps)',
        focus: 'Vertical pull anchor + chest-supported row + rear delts & arms',
      },
      ppl_d3: {
        name: 'Day 3 · Legs A (Quads Focus / Hamstrings / Calves & Abs)',
        focus: 'Squat pattern + seated leg curl + calves & core',
      },
      ppl_d4: {
        name: 'Day 4 · Push B (Upper & Lower Chest / Side Delts / Triceps)',
        focus: 'Incline press anchor + weighted dips + lateral delt isolation',
      },
      ppl_d5: {
        name: 'Day 5 · Pull B (Mid-Back Thickness / Low Lats / Short-Head Biceps)',
        focus: 'Horizontal row anchor + face pulls + preacher curl & forearms',
      },
      ppl_d6: {
        name: 'Day 6 · Legs B (Glutes & Hamstrings / Unilateral / Core)',
        focus: 'RDL hip hinge + split squat + hip thrust & seated calves',
      },
    },
    notes: {
      p1_1: 'Perform 2 warm-up sets ramping up to ~75% before working sets',
      p1_2: 'Set bench to ~30° incline and focus on upper-chest stretch',
      p1_3: 'Pause 1s at peak contraction; optional drop set on final set',
      p1_5: 'Set cable pulley at wrist height',
      p2_1: 'Add dip belt weight once hitting 10 reps; stretch partials at failure',
      p2_2: 'Use wide pronated grip to target mid-back thickness',
      p3_3: 'Place feet slightly lower and narrower to bias quads',
      p3_6: 'Pause cleanly 2s at bottom stretch on every rep',
      p4_2: 'Lean torso ~30° forward to emphasize lower chest',
      p5_5: 'Control a strict 3-second eccentric lowering phase',
    },
  },
  tpl_upper_lower_4d: {
    name: 'Golden Upper / Lower 4-Day Split (Powerbuilding)',
    description:
      'Ideal Mon/Tue/Thu/Fri cadence: hits every muscle twice weekly with 3 full recovery days, blending heavy strength compounds and hypertrophy isolation.',
    days: {
      ul_d1: {
        name: 'Upper A · Heavy Upper Strength',
        focus: 'Heavy bench & barbell row + overhead press + arm superset',
      },
      ul_d2: {
        name: 'Lower A · Quads & Squat Priority',
        focus: 'High-bar squat strength + DB RDL + leg press & ab wheel',
      },
      ul_d3: {
        name: 'Upper B · Upper Hypertrophy & Sculpt',
        focus: 'Incline chest + chins + delt supersets + stretched arms',
      },
      ul_d4: {
        name: 'Lower B · Posterior Chain & Glutes',
        focus: 'Barbell RDL + hack squat + split squat + core anti-rotation',
      },
    },
  },
  tpl_fullbody_3d: {
    name: 'Balanced Full Body 3-Day Split (Beginner & Busy Schedule)',
    description:
      'Just 3 gym sessions per week (e.g., Mon/Wed/Fri)! Covers push, pull, squat/hinge, and core each day for high stimulus frequency with ample recovery.',
    days: {
      fb_d1: {
        name: 'Full Body A · Squat + Flat Push + Horizontal Pull',
        focus: 'Foundational full-body movement mastery',
      },
      fb_d2: {
        name: 'Full Body B · Hip Hinge + Vertical Push + Vertical Pull',
        focus: 'Posterior chain strength + balanced upper pressing & pulling',
      },
      fb_d3: {
        name: 'Full Body C · Unilateral + Upper Chest + Back Thickness',
        focus: 'Side-to-side symmetry + glutes, calves, and abs',
      },
    },
    notes: {
      fb1_1: 'Progress to Barbell High-Bar Squat or Hack Squat once form is rock-solid',
      fb1_6: 'Log hold duration in seconds under the reps column',
    },
  },
  tpl_ul_ppl_5d: {
    name: 'Upper / Lower + PPL 5-Day Hybrid Split',
    description:
      'Splits 5 days into Upper / Lower / Push / Pull / Legs: trains every muscle twice weekly with an extra recovery day compared to 6-day PPL while emphasizing delts and arms.',
    days: {
      ulp_d1: {
        name: 'Day 1 · Upper (Heavy Compound Balance)',
        focus: 'Incline barbell, pull-ups, chest press & wide cable row',
      },
      ulp_d2: {
        name: 'Day 2 · Lower (Squat & Hinge Foundation)',
        focus: 'Full lower-body strength plus calves and dead bugs',
      },
      ulp_d3: {
        name: 'Day 3 · Push (Chest, Side Delts & Triceps)',
        focus: 'Full pressing angles + lateral raise volume + triceps',
      },
      ulp_d4: {
        name: 'Day 4 · Pull (Lats, Mid Back, Rear Delts & Biceps)',
        focus: 'Multi-angle pulling + long/short biceps + brachialis',
      },
      ulp_d5: {
        name: 'Day 5 · Legs (Machine Glutes, Quads & Core)',
        focus: 'Hack squat + hip thrust + hip adduction/abduction & abs',
      },
    },
  },
  tpl_cut_preserve_4d: {
    name: 'Fat-Loss Muscle-Preservation 4-Day Split (Efficient Supersets)',
    description:
      'Built for caloric deficits when recovery is tighter: holds heavy mechanical tension to retain muscle, cuts junk volume, and uses antagonist supersets to finish in 45–50 min.',
    days: {
      cut_d1: {
        name: 'Day 1 · Chest & Back Antagonist Supersets',
        focus: 'High-tension muscle preservation + time-efficient supersets',
      },
      cut_d2: {
        name: 'Day 2 · Quads & Core Conditioning',
        focus: 'Heavy leg tension + hamstring curl + abs',
      },
      cut_d3: {
        name: 'Day 3 · Shoulders & Arms Express Supersets',
        focus: 'Maintain V-taper shoulder width and arm fullness',
      },
      cut_d4: {
        name: 'Day 4 · Posterior Chain & Glutes',
        focus: 'RDL + hack squat + hip thrust + core stability',
      },
    },
    notes: {
      c3_6: 'Track walking duration in seconds to maintain metabolic output',
    },
  },
  tpl_posture_home_bw: {
    name: 'Posture Correction & Home Bodyweight Starter (3-Day Zero Equipment)',
    description:
      'Designed to fix rounded shoulders, forward head, anterior pelvic tilt, and desk stiffness using just a mat and wall (gradually add light bottles or dumbbells).',
    days: {
      pbw_d1: {
        name: 'Day 1 · Open Chest, Rounded Shoulders & Neck Alignment',
        focus: 'Release tight pecs + wake mid/lower traps & deep neck flexors',
      },
      pbw_d2: {
        name: 'Day 2 · Neutral Pelvis, Glutes & Deep Core',
        focus: 'Stretch tight hip flexors + activate glutes & deep abs',
      },
      pbw_d3: {
        name: 'Day 3 · Full-Body Posture Push-Pull & Spine Control',
        focus: 'Integrate upper-back posture, incline/knee push-ups & anti-rotation',
      },
    },
    notes: {
      pbw1_1: 'Move slowly segment by segment matching your breath',
      pbw1_2: 'Log hold time in seconds; stretch 30–45s per side gently',
      pbw1_3: 'Glide chin straight back and hold 5s; avoid nodding downward',
      pbw1_4: 'Keep lower back flush against the wall and shoulders depressed',
      pbw1_5: 'Add 0.5–1 kg bottles or light dumbbells once 12 bodyweight reps feel easy',
      pbw1_6: 'Turn palms slightly upward and breathe deeply (log seconds)',
      pbw2_1: 'Squeeze rear glute and tuck pelvis before shifting forward (30–45s/side)',
      pbw2_2: 'Keep lower back glued to the floor with relaxed shoulders',
      pbw2_3: 'Pause 2s at the top squeezing glutes without arching low back; add DB later',
      pbw2_4: 'Start with weaker leg first; keep pelvis level',
      pbw2_5: 'Practice bodyweight first, knees tracking in line with 2nd toe',
      pbw2_6: 'Start on knees if needed; hold 25–35s per side',
      pbw3_2: 'Extend opposite arm and leg slowly without twisting pelvis',
      pbw3_3: 'Elevate hands on a desk/bed edge or knees; keep elbows at 45°',
    },
  },
  tpl_home_db_bb_3d: {
    name: 'Home Dumbbell & Barbell Posture Sculpting (3-Day Progression)',
    description:
      'Built for transitioning from bodyweight to home dumbbells (1–10 kg) and light barbells: blends shoulder mobility, upper-back rows, and loaded glute/posterior sculpting.',
    days: {
      hdb_d1: {
        name: 'Day 1 · Tall Upper Back, Shoulder Line & Pressing',
        focus: 'Dumbbell rows & external rotations for posture + balanced pressing',
      },
      hdb_d2: {
        name: 'Day 2 · Home Glute/Leg Sculpt & Pelvic Alignment',
        focus: 'Goblet squat + DB RDL + loaded hip thrust & split squats',
      },
      hdb_d3: {
        name: 'Day 3 · Light Barbell Exploration & Full-Body Tone',
        focus: 'Safe empty/light barbell good mornings, rows & overhead press',
      },
    },
    notes: {
      hdb1_1: 'Pre-workout shoulder mobility warm-up',
      hdb1_2: 'Hold 2–6 kg dumbbells each hand; keep back flat and pull toward hips',
      hdb1_3: 'No bench? Do Floor DB Press safely on a yoga mat',
      hdb1_4: 'Brace one hand on a chair to isolate the working lat cleanly',
      hdb1_5: 'Use 1–3 kg light dumbbells without shrugging',
      hdb1_6: 'Finish with 1–2 kg external rotation to lock shoulder health',
      hdb2_1: 'Open tight front hips so glutes fire properly',
      hdb2_2: 'Hold one dumbbell at chest and squat smoothly with upright core',
      hdb2_3: 'Hinge hips back sliding dumbbells along thighs',
      hdb2_4: 'Pad hip crease against couch edge using barbell or heavy dumbbell',
      hdb2_5: 'Practice bodyweight balance first before adding light dumbbells',
      hdb3_2: 'Practice with an empty/light bar first, hinging hips with a flat back',
      hdb3_3: 'Shoulder-width pronated grip; squeeze upper back cleanly at top',
      hdb3_4: 'Keep elbows ~30° forward and brace ribs down while pressing',
      hdb3_5: 'Tight on space? Perform alternating reverse lunges in place',
    },
  },
};

export function hasChineseText(text?: string): boolean {
  return Boolean(text && /[\u4e00-\u9fff]/.test(text));
}

export function getRoutineName(routine: Routine, lang: AppLanguage): string {
  if (lang === 'en') {
    const entry = TEMPLATES_EN[routine.id];
    if (entry && (!routine.name || hasChineseText(routine.name))) {
      return entry.name;
    }
  }
  return routine.name;
}

export function getRoutineDesc(routine: Routine, lang: AppLanguage): string {
  if (lang === 'en') {
    const entry = TEMPLATES_EN[routine.id];
    if (entry && (!routine.descriptionZh || hasChineseText(routine.descriptionZh))) {
      return entry.description;
    }
  }
  return routine.descriptionZh;
}

export function getRoutineDayName(
  day: Pick<RoutineDay, 'id' | 'name'>,
  lang: AppLanguage
): string {
  if (lang === 'en' && hasChineseText(day.name)) {
    for (const tpl of Object.values(TEMPLATES_EN)) {
      if (tpl.days[day.id]) return tpl.days[day.id].name;
    }
  }
  return day.name;
}

export function getRoutineDayFocus(
  day: Pick<RoutineDay, 'id' | 'focusZh'>,
  lang: AppLanguage
): string {
  if (lang === 'en' && hasChineseText(day.focusZh)) {
    for (const tpl of Object.values(TEMPLATES_EN)) {
      if (tpl.days[day.id]) return tpl.days[day.id].focus;
    }
  }
  return day.focusZh;
}

export function getRoutineItemNote(
  item: Pick<RoutineExerciseItem, 'id' | 'note'>,
  lang: AppLanguage
): string | undefined {
  if (lang === 'en' && item.note && hasChineseText(item.note)) {
    for (const tpl of Object.values(TEMPLATES_EN)) {
      if (tpl.notes?.[item.id]) return tpl.notes[item.id];
    }
  }
  return item.note;
}

export function getRoutineNameById(
  routineId: string | undefined,
  fallbackName: string,
  lang: AppLanguage
): string {
  if (lang === 'en') {
    if (routineId && TEMPLATES_EN[routineId] && hasChineseText(fallbackName)) {
      return TEMPLATES_EN[routineId].name;
    }
    if (fallbackName === '自由訓練') return 'Free Workout';
    if (fallbackName === '補登過往訓練') return 'Logged Past Workout';
  }
  return fallbackName;
}

export function getDayNameById(
  dayId: string | undefined,
  fallbackName: string,
  lang: AppLanguage
): string {
  if (lang === 'en' && hasChineseText(fallbackName)) {
    if (dayId) {
      for (const tpl of Object.values(TEMPLATES_EN)) {
        if (tpl.days[dayId]) return tpl.days[dayId].name;
      }
    }
    if (fallbackName === '今日自由訓練') return 'Today Freestyle Workout';
    if (fallbackName === '昨日補登訓練（例：背部訓練）') return 'Backfilled Past Workout';
    if (fallbackName === '自主訓練日') return 'Custom Training Session';
  }
  return fallbackName;
}
