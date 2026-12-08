import type { ExerciseEnContent } from '../../i18n';

export const BACK_EXERCISES_EN: Record<string, ExerciseEnContent> = {
  pullups: {
    recommendedTipsEn:
      'The gold-standard bodyweight vertical pull for building back width (a V-taper); add a dip belt once you exceed 12 clean reps.',
    formSteps: {
      setupEn: [
        'Grip the bar with an overhand (pronated) grip at roughly 1.2–1.5x shoulder width (just outside shoulder width—going too wide shortens range of motion), using either a thumbless or full wrap.',
        'Bring your legs together slightly out in front in a hollow-body position, bracing your abs and glutes to prevent swinging.',
      ],
      executionEn: [
        'Initiate every rep by depressing and slightly retracting your scapulae (pulling your shoulders away from your ears) while gently lifting your chest.',
        'Drive your elbows down toward your back pockets, pulling your upper chest up toward the bar.',
        'Lower under control for 2–3 seconds until your arms are fully extended and your lats reach a full stretch (without letting your shoulders collapse up into your ears).',
      ],
      breathingEn: 'Set your brace at the bottom, exhale as you pull up, and inhale as you lower.',
      cueEn:
        'Treat your hands like hooks, imagine snapping the bar in half, and bring your chest to the bar rather than craning your chin over it.',
    },
    commonErrors: [
      {
        mistakeEn:
          'Rounding the shoulders and caving the chest at the top while cranking the chin over the bar with the biceps',
        whyBadEn:
          'Without scapular depression and retraction, the lats cannot shorten fully, shifting the load onto the forearms and biceps while tightening the pec minor.',
        fixEn:
          'Look slightly above the bar and consciously lift your chest to meet it at the top; use band assistance if needed to preserve clean mechanics.',
      },
      {
        mistakeEn:
          'Cutting reps short (failing to straighten the arms before pulling the next rep)',
        whyBadEn:
          'You miss the crucial stretched-length stimulus at the bottom of the lat range of motion.',
        fixEn:
          'Lower under control on every rep until your arms are nearly locked out and your scapulae elevate into a full lat stretch.',
      },
      {
        mistakeEn: 'Swinging the legs aggressively for momentum (kipping)',
        whyBadEn:
          'Momentum unloads mechanical tension from the back muscles, making the set far less effective for hypertrophy.',
        fixEn:
          'Keep your legs pressed together and held still slightly in front of you; if you cannot complete 3 strict reps, switch to lat pulldowns or eccentric-only pull-ups.',
      },
    ],
  },
  chinups: {
    recommendedTipsEn:
      'Follows the most intuitive shoulder-extension path and delivers powerful compound stimulation to both the lower lats and the biceps.',
    formSteps: {
      setupEn: [
        'Grip the bar with palms facing you (supinated) or on parallel neutral-grip handles at shoulder width or slightly narrower.',
        'Lightly brace your core and hang with depressed, controlled shoulders ready to initiate.',
      ],
      executionEn: [
        'Depress and stabilize your scapulae first, then sweep your elbows down in an arc in front of your torso toward the sides of your pelvis.',
        'Pull until your lower chest approaches the bar, then lower for at least 2 seconds back to a full stretch at the bottom.',
      ],
      breathingEn: 'Exhale as you pull up, inhale as you lower.',
      cueEn:
        'Because a supinated grip lets the biceps take over easily, focus deliberately on driving your elbow tips down toward your waist.',
    },
    commonErrors: [
      {
        mistakeEn: 'Flaring the elbows out or forcing the wrists into stiff, awkward torsion',
        whyBadEn:
          'Gripping too wide with palms supinated places excessive torsional stress on the wrists and medial elbow tendons.',
        fixEn:
          'Keep your grip at shoulder width, or switch to neutral-grip parallel handles if your wrists still feel strained.',
      },
      {
        mistakeEn: 'Stopping short at the bottom without fully stretching the lats',
        whyBadEn:
          'The lower portion provides the strongest stretch-mediated stimulus for the lats, so cutting it short wastes key growth potential.',
        fixEn:
          'Lower until your elbows are straight and you feel your ribcage and lats open up before starting the next rep.',
      },
    ],
  },
  lat_pulldown_wide: {
    recommendedTipsEn:
      'A cornerstone exercise for building lat width that makes progressive overload and precise load adjustments effortless.',
    formSteps: {
      setupEn: [
        'Lock the thigh pad firmly over your legs with your feet planted flat on the floor so your body does not lift under heavy loads.',
        'Take an overhand grip roughly 1.3–1.5x shoulder width (so your forearms stay near vertical at the bottom); lifting straps can help prevent forearm fatigue.',
        'Lean your torso back slightly at about 10–15 degrees while keeping your thoracic spine tall and chest proud.',
      ],
      executionEn: [
        'Initiate by depressing your shoulders away from your ears, then pull your elbows diagonally down and in toward the sides of your pelvis.',
        'Bring the bar down to your upper chest/clavicles (never behind your neck) and pause for 1 second at peak contraction.',
        'Return the bar under control until your arms are fully extended overhead, allowing your scapulae to glide upward into a full lat stretch.',
      ],
      breathingEn: 'Exhale as you pull down, inhale as you extend back up.',
      cueEn:
        'Drive your elbows straight down into your side pockets—never pull the bar behind your neck, which strains the shoulders.',
    },
    commonErrors: [
      {
        mistakeEn: 'Leaning back 45 degrees and yanking the stack with body weight',
        whyBadEn:
          'Excessive torso swing turns a vertical pull into a momentum-driven row, stressing the lower back and bleeding tension from the lats.',
        fixEn:
          'Lock your torso at a steady 10–15 degree lean throughout the set and reduce the weight until you can control every rep cleanly.',
      },
      {
        mistakeEn:
          'Pulling the elbows too far behind the torso, forcing the shoulders to roll forward (anterior humeral glide)',
        whyBadEn:
          'Driving the elbows past the torso plane jams the anterior shoulder joint and shifts work into the teres major and pec minor.',
        fixEn:
          'Stop once the bar approaches your collarbone with your elbows aligned beside your torso—there is no need to force them behind your back.',
      },
      {
        mistakeEn: 'Pulling the bar down behind the neck',
        whyBadEn:
          'Forcing extreme shoulder external rotation alongside forward neck flexion creates high impingement and cervical spine risk without offering better hypertrophy than front pulldowns.',
        fixEn: 'Always pull to the front toward your upper chest and clavicles.',
      },
    ],
  },
  lat_pulldown_neutral: {
    recommendedTipsEn:
      'Keeps the upper arms closer to the torso for purer shoulder extension than a wide grip, hitting the lower lat fibers exceptionally well.',
    formSteps: {
      setupEn: [
        'Attach a close- or medium-width parallel neutral handle (such as a V-bar or MAG grip), secure your knees under the pad, and lean back slightly about 15 degrees.',
        'At the top, let your arms extend fully and allow your shoulders to elevate slightly to lengthen the lower lats.',
      ],
      executionEn: [
        'Depress your shoulders and drive both elbows straight down along your sides toward the junction of your ribs and pelvis.',
        'Pull the attachment down to your mid-to-lower sternum, feel a tight squeeze along both sides of your back, then return slowly to a full stretch at the top.',
      ],
      breathingEn: 'Exhale as you pull down, inhale as you return upward.',
      cueEn:
        'Keep your wrists neutral as if simply hanging from the handles, and drive the tips of your elbows straight down into your waist.',
    },
    commonErrors: [
      {
        mistakeEn:
          'Yanking the V-bar down toward the stomach with the arms, causing the shoulders to round forward',
        whyBadEn:
          'If your shoulders roll inward at the bottom, the lats lose tension and the biceps and forearms take over the final inches.',
        fixEn:
          'Stop once the handle reaches your upper-to-mid sternum with your upper arms parallel to your torso, keeping your chest lifted to meet the bar.',
      },
      {
        mistakeEn: 'Letting the weight stack yank your arms back up too quickly',
        whyBadEn: 'You lose valuable eccentric tension through the lengthened range.',
        fixEn:
          'Control the eccentric for 2–3 seconds on the way up and pause for 0.5 seconds at peak stretch to feel your lats lengthen from armpit to lower back.',
      },
    ],
  },
  single_arm_lat_pulldown: {
    recommendedTipsEn:
      'Working one side at a time lets you align the cable directly with each lat’s natural line of pull and achieve full shortening with subtle lateral trunk flexion.',
    formSteps: {
      setupEn: [
        'Attach a single D-handle to a high pulley and take a half-kneeling stance (either knee down) or a slight 20-degree forward-leaning stance, bracing your non-working hand on your thigh or the cable upright.',
        'Start with the working arm extended diagonally overhead, allowing your ribcage to open slightly toward the opposite side for a deep lat stretch.',
      ],
      executionEn: [
        'Depress the working scapula first, then pull your elbow down and slightly inward along the exact line of the cable toward your same-side hip pocket.',
        'At the bottom, allow a slight lateral crunch toward the working side to maximize lat shortening, hold for 1 second, and return under control to the top stretch.',
      ],
      breathingEn: 'Exhale as you pull down, inhale as you reach back up.',
      cueEn:
        'Stay aligned with the cable path and tuck your elbow into your same-side pocket without twisting or rocking your torso.',
    },
    commonErrors: [
      {
        mistakeEn: 'Twisting the torso backward aggressively during the pull',
        whyBadEn:
          'Using oblique rotation and momentum pulls you out of the cable’s line of pull and reduces mechanical tension on the lat.',
        fixEn:
          'Square your hips toward the pulley and keep your torso stable, allowing only a small ipsilateral side-bend at peak contraction.',
      },
      {
        mistakeEn: 'Pulling the elbow far behind the midline of the torso',
        whyBadEn:
          'Once the elbow travels behind your torso plane, the lat loses leverage while the rear delt and anterior shoulder take unwanted stress.',
        fixEn: 'Stop the pull once your elbow reaches the side of your ribcage.',
      },
    ],
  },
  straight_arm_pulldown: {
    recommendedTipsEn:
      'A premier isolation movement for pure lat shoulder extension that completely removes the biceps—ideal for pre-exhaustion or lifters struggling to feel their lats.',
    formSteps: {
      setupEn: [
        'Set a straight bar or long rope at the top pulley, step back roughly two paces, and hinge at the hips so your torso leans forward 30–40 degrees.',
        'Brace your core to lock a neutral spine, grip at shoulder width with a fixed ~15-degree soft bend in your elbows, and let your arms reach diagonally up into a full lat stretch.',
      ],
      executionEn: [
        'Keep your elbow angle locked (do not bend and extend the elbows) as you sweep the bar down in a smooth arc toward the front of your thighs.',
        'Feel the entire lat contract from armpit to lower back, pause for 1 second, then control the return until your arms align with your torso overhead.',
      ],
      breathingEn: 'Exhale as you press down to your thighs, inhale as you stretch back up.',
      cueEn:
        'Imagine your arms are rigid levers driven downward from your armpits—keep your elbow angle frozen so it never turns into a triceps pushdown.',
    },
    commonErrors: [
      {
        mistakeEn:
          'Flexing and extending the elbows during the rep, turning it into a triceps pushdown',
        whyBadEn:
          'Bending the elbows shifts mechanical tension away from the lats and onto the triceps and upper chest.',
        fixEn:
          'Lighten the weight, lock your elbows at a fixed 15-degree bend, and keep your wrists the same distance from your shoulders throughout.',
      },
      {
        mistakeEn: 'Shrugging excessively and rounding the upper back at the top',
        whyBadEn:
          'You lose constant tension on the lats and place unnecessary strain on the shoulder joint.',
        fixEn:
          'Stop the return once your arms align with your ears or torso line, keeping your sternum lifted without rounding your spine.',
      },
    ],
  },
  bb_bent_over_row: {
    recommendedTipsEn:
      'A classic mass-builder for overall back thickness and spinal anti-flexion strength. An overhand pull to the lower chest targets the mid/upper back, while a slightly narrower underhand pull to the navel emphasizes the lats.',
    formSteps: {
      setupEn: [
        'Stand with feet shoulder-width apart and take an overhand grip just outside shoulder width (use lifting straps if grip limits your back).',
        'Unlock your knees and hinge your hips back until your torso is steadily angled around 30–45 degrees, keeping your spine neutral and your core braced tight.',
      ],
      executionEn: [
        'At the bottom hang, allow your scapulae to protract slightly under control for a full stretch.',
        'Lead with your back by driving your elbows up and back, rowing the bar close to your body toward the space between your navel and lower chest.',
        'Squeeze your shoulder blades together for 0.5 seconds at the top, then lower along the same path under control.',
      ],
      breathingEn:
        'Brace your breath at the bottom to keep torso rigidity, then exhale at the top or during the controlled descent.',
      cueEn:
        'Sit your hips back into a solid hinge and hold your torso angle steady—do not stand up on every pull to cheat with your upper traps.',
    },
    commonErrors: [
      {
        mistakeEn: 'Rowing with a rounded lower back',
        whyBadEn:
          'Loaded lumbar flexion puts high shear stress on the spinal discs and is a common cause of acute lower-back tweaks.',
        fixEn:
          'Master a flat-back hip hinge first; if lower-back fatigue limits you, switch to chest-supported T-bar or incline dumbbell rows.',
      },
      {
        mistakeEn: 'Using excessive weight and jerking the torso upright with lower-back momentum',
        whyBadEn:
          'Rising to a 60–80 degree torso angle turns the row into an upper-trap shrug rather than a mid-back and lat exercise.',
        fixEn:
          'Lock your torso angle in place; if you cannot pull the bar cleanly to your torso without rising, lighten the load.',
      },
    ],
  },
  pendlay_row: {
    recommendedTipsEn:
      'With the torso nearly parallel to the floor and every rep starting from a dead stop, this row builds explosive pulling power and dense upper-back thickness.',
    formSteps: {
      setupEn: [
        'Use standard full-diameter bumper or 20 kg plates for proper bar height, standing shoulder-width with the barbell over mid-foot.',
        'Push your hips back with softly bent knees until your torso is nearly parallel to the floor (0–15 degrees), locking your spine flat and core rigid.',
      ],
      executionEn: [
        'From a dead stop on the floor, drive your elbows upward explosively to pull the bar vertically until it taps your lower chest or upper abdomen.',
        'Pause briefly at the top under control, then return the bar directly to the floor to a complete dead stop.',
        'Reset your neutral spine and brace before initiating the next rep.',
      ],
      breathingEn:
        'Inhale and brace hard before pulling off the floor, then exhale at the top or once the bar rests back down.',
      cueEn:
        'Come to a full dead stop on the floor every rep and keep your torso pinned near horizontal instead of rising up to meet the bar.',
    },
    commonErrors: [
      {
        mistakeEn: 'Lifting the torso above 30 degrees during the pull',
        whyBadEn:
          'Raising the torso breaks the horizontal-to-the-floor mechanics that define the Pendlay row.',
        fixEn:
          'Keep your shins vertical and hips pushed back so your back stays near horizontal; if you must heave upward, lower the weight.',
      },
      {
        mistakeEn: 'Dropping the bar in free fall while losing core tension',
        whyBadEn:
          'Relaxing the spine abruptly under load risks lower-back strain and slams the equipment unnecessarily.',
        fixEn:
          'Lower briskly while keeping enough arm and core tension to guide the bar cleanly to the floor.',
      },
    ],
  },
  single_arm_db_row: {
    recommendedTipsEn:
      'Ideal for isolating the lower lats by sweeping the elbow in an arc toward the hip while supporting the lower back with a bench.',
    formSteps: {
      setupEn: [
        'Set up in a three-point stance (one hand and same-side knee on a flat bench, opposite foot planted) or a staggered stance with one hand braced on an incline bench.',
        'Square your pelvis level to the floor with a neutral spine, letting the working arm hang straight down so the scapula reaches a full stretch.',
      ],
      executionEn: [
        'Row the dumbbell in a pendulum arc back toward your same-side hip pocket rather than pulling straight up toward the ceiling.',
        'Pull until your upper arm is level with or slightly above your torso, feeling a strong contraction in the lower lat, and hold for 0.5–1 second.',
        'Lower under control until the scapula glides downward into a full lat stretch without letting your torso twist down.',
      ],
      breathingEn: 'Exhale as you row up, inhale as you lower into the stretch.',
      cueEn:
        'Sweep the dumbbell in an arc toward your hip pocket to bias the lats, or flare your upper arm ~45 degrees toward your upper ribs to emphasize mid-back thickness.',
    },
    commonErrors: [
      {
        mistakeEn:
          'Ripping the dumbbell straight up like starting a lawnmower while shrugging and twisting the torso open',
        whyBadEn:
          'Excessive twisting and shrugging shifts load into the biceps, upper traps, and lumbar rotators, raising lower-back strain risk.',
        fixEn:
          'Keep both shoulders square to the floor and focus on sweeping the dumbbell back toward your hip.',
      },
      {
        mistakeEn:
          'Moving the dumbbell straight up and down using only elbow flexion with zero shoulder movement',
        whyBadEn:
          'Minimal shoulder extension turns the movement into a single-arm curl instead of a lat row.',
        fixEn:
          'From the side, the dumbbell should trace a backward arc—hanging slightly ahead of the shoulder at the bottom and finishing beside the hip at the top.',
      },
    ],
  },
  chest_supported_tbar_row: {
    recommendedTipsEn:
      'Because your chest stays braced on the pad, lower-back fatigue and body English are eliminated—making this one of the best machines for building mid/upper-back thickness (rhomboids and mid/lower traps).',
    formSteps: {
      setupEn: [
        'Adjust the footplate height so your upper chest rests cleanly near the top edge of the pad without restricting your breathing.',
        'Choose the close neutral handles (for lats) or wide pronated handles (for upper back, mid/lower traps, and rear delts), securing your grip with straps if needed.',
      ],
      executionEn: [
        'Start by letting the weight pull your shoulders forward into full scapular protraction while keeping your chest planted on the pad.',
        'Retract your shoulder blades toward your spine and drive your elbows back, squeezing hard for 1 second at the top.',
        'Lower for 2–3 seconds under control back to full scapular stretch.',
      ],
      breathingEn: 'Exhale as you pull up, inhale as you lower into the stretch.',
      cueEn:
        'Never lift your chest off the pad to heave the weight—keep your chest glued down so only your scapulae and upper arms move.',
    },
    commonErrors: [
      {
        mistakeEn:
          'Lifting the entire chest off the pad with lower-back extension at the top of the pull',
        whyBadEn:
          'Peeling off the pad forfeits the core benefit of a chest-supported row: zero spinal fatigue and zero momentum.',
        fixEn:
          'Reduce the load, glue your chest to the pad, and pull purely by squeezing your shoulder blades together.',
      },
      {
        mistakeEn: 'Stopping halfway down and keeping the shoulder blades locked back between reps',
        whyBadEn:
          'Skipping full protraction cheats the mid-back out of the loaded stretch it responds to best.',
        fixEn:
          'Let your shoulders glide forward at the bottom to stretch the upper back before initiating the next retraction.',
      },
    ],
  },
  chest_supported_db_row: {
    formSteps: {
      setupEn: [
        'Set an adjustable bench to a 30–45 degree incline and lie prone with your upper chest just over the top edge and your feet planted firmly behind you.',
        'Hold a dumbbell in each hand hanging straight down beneath your shoulders, letting your shoulder blades stretch apart.',
      ],
      executionEn: [
        'For mid/upper-back thickness, flare your elbows 45–60 degrees as you row up and squeeze your scapulae together for 1 second at the top.',
        'To bias the lats, use a neutral grip with palms facing in and pull your elbows closer to your sides back toward your hips, then lower slowly into a full stretch.',
      ],
      breathingEn: 'Exhale as you row up, inhale as you lower.',
      cueEn:
        'Avoid craning your neck up to stare in the mirror—keep your gaze on the floor roughly 1 meter ahead.',
    },
    commonErrors: [
      {
        mistakeEn: 'Tilting the head up sharply to watch the mirror, straining the neck',
        whyBadEn:
          'Cervical hyperextension compresses the neck joints and over-activates the upper traps.',
        fixEn:
          'Tuck your chin slightly so your head and neck stay aligned with your thoracic spine.',
      },
      {
        mistakeEn: 'Shrugging the shoulders up toward the ears during the row',
        whyBadEn:
          'Upper-trap dominance steals tension away from the mid/lower traps and rhomboids.',
        fixEn: 'Keep your shoulders depressed and pull your elbows diagonally back toward your hips.',
      },
    ],
  },
  seated_cable_row_close: {
    recommendedTipsEn:
      'Pulling a V-bar toward the navel with elbows tucked close to the torso delivers rock-solid stimulation to the lats, especially the lower fibers.',
    formSteps: {
      setupEn: [
        'Plant your feet firmly on the footplate with a slight bend in your knees (never locked out) and sit upright with a tall spine.',
        'Grip the neutral V-bar securely and lightly brace your core so your torso stays nearly upright (leaning back no more than 10 degrees).',
      ],
      executionEn: [
        'Allow your shoulder blades to protract forward at the start (with slight, controlled upper-back reach while keeping the lumbar spine neutral) to open up the entire back.',
        'Depress your shoulders and sweep your elbows straight back tight to your sides, pulling the V-bar toward your navel.',
        'Keep your chest proud without rounding your shoulders at the peak, squeeze for 1 second, then extend forward under control.',
      ],
      breathingEn: 'Exhale as you pull back, inhale as you reach forward.',
      cueEn:
        'Do not rock back and forth like a rowing crew—anchor your hips and move only through your scapulae and arms.',
    },
    commonErrors: [
      {
        mistakeEn: 'Swinging the torso excessively forward and backward with the lower back',
        whyBadEn:
          'Momentum robs the back of tension while repeated loaded lumbar flexion increases lower-back injury risk.',
        fixEn:
          'Avoid excessive forward folding and leaning far back—keep torso motion subtle within roughly a 90–100 degree upright window.',
      },
      {
        mistakeEn:
          'Caving the chest and rolling the shoulder heads forward at the end of the pull',
        whyBadEn:
          'Anterior shoulder roll lets the biceps and brachialis take over while preventing full back contraction.',
        fixEn:
          'If your shoulders start rolling forward before the handle touches your torso, stop once your elbows align with your back and lift your chest.',
      },
    ],
  },
  seated_cable_row_wide: {
    recommendedTipsEn:
      'While a close V-bar biases the lats, switching to a wide overhand or wide neutral grip and flaring the elbows 45–60 degrees toward the lower chest zeroes in on the mid/lower traps and rhomboids for upper-back thickness.',
    formSteps: {
      setupEn: [
        'Attach a wide straight bar or wide neutral-grip bar (about 1.3–1.5x shoulder width), brace your feet on the platform with soft knees, and sit tall.',
        'Stabilize your upright torso and let your shoulders protract forward at the start to fully stretch the muscles between your shoulder blades.',
      ],
      executionEn: [
        'Pull your elbows back at a 45–60 degree flare, bringing the bar toward your lower sternum (higher than a close-grip row).',
        'Focus on pinching your shoulder blades hard toward your spine as if squeezing a coin between them, pause for 1 second, and return under control.',
      ],
      breathingEn: 'Exhale as you squeeze back, inhale as your scapulae stretch forward.',
      cueEn:
        'Think less about pulling the bar back and more about driving your shoulder blades together into the center of your spine.',
    },
    commonErrors: [
      {
        mistakeEn: 'Flaring the elbows too high (near 90 degrees) while shrugging the shoulders',
        whyBadEn:
          'High elbow flare combined with shrugging pinches the subacromial space and turns the pull into an upper-trap shrug.',
        fixEn:
          'Keep elbow flare around 45–60 degrees and keep your shoulders depressed away from your ears throughout the pull.',
      },
      {
        mistakeEn: 'Keeping the scapulae pinned back during the return and moving only at the elbows',
        whyBadEn:
          'The primary role of the mid-back is scapular protraction and retraction—locking your shoulder blades misses half the exercise.',
        fixEn:
          'Actively let your shoulder blades glide forward with the cable at the end of every eccentric.',
      },
    ],
  },
  machine_iso_row: {
    recommendedTipsEn:
      'Many plate-loaded leverage rows offer both lower handles (lat-biased) and higher handles (upper-back-biased), and you can even train one arm at a time with slight rotation for a deeper contraction.',
    formSteps: {
      setupEn: [
        'Adjust the seat height so the chest pad supports your mid-to-lower sternum comfortably without pressing into your throat or stomach.',
        'Select the neutral handles (for lats) or high wide handles (for mid-back) and keep your chest pressed firmly against the pad.',
      ],
      executionEn: [
        'Begin from a protracted scapular stretch, depress your shoulders, and drive your elbows back alongside your torso.',
        'Hold the peak squeeze for 1 second, then control the return for 2–3 seconds into a full back stretch without letting the weight plates crash onto the stops.',
      ],
      breathingEn: 'Exhale as you row back, inhale as you reach forward.',
      cueEn:
        'Try single-arm reps to fix side-to-side imbalances or add a slight trunk turn at peak contraction for extra range.',
    },
    commonErrors: [
      {
        mistakeEn: 'Letting the chest peel away from the pad to lean back for momentum',
        whyBadEn:
          'Pulling off the pad defeats the isolation and spinal stability built into a chest-supported machine.',
        fixEn:
          'Adjust the pad depth so you can just reach the handles with straight arms, keeping your chest glued to the pad on every rep.',
      },
      {
        mistakeEn: 'Yanking the elbows past their natural end range so the shoulders tip forward',
        whyBadEn: 'Pulling too far back puts shear and strain on the anterior shoulder capsule.',
        fixEn:
          'Stop once your elbows pass just 2–3 cm behind your torso line and your back is fully contracted.',
      },
    ],
  },
  meadows_row: {
    recommendedTipsEn:
      'Popularized by legendary coach John Meadows, the deep cross-body stretch at the bottom and flared arc at the top deliver intense stimulation to the upper back and upper lats.',
    formSteps: {
      setupEn: [
        'Anchor one end of a barbell in a landmine sleeve (or corner) and load smaller-diameter plates (such as 10 kg plates) to preserve full range of motion.',
        'Stand perpendicular to the bar in a staggered stance with your front foot near the collar, brace your non-working forearm on your front thigh, and grip the thick bar sleeve overhand (straps strongly recommended).',
      ],
      executionEn: [
        'Allow the working shoulder blade to stretch forward and slightly across your body at the bottom to lengthen the lat and upper back.',
        'Drive your elbow up and out at roughly a 45-degree angle behind your torso, squeezing the upper back, teres major, and rear delt hard at the top.',
        'Lower smoothly along the same diagonal forward arc back into the deepest stretch.',
      ],
      breathingEn: 'Exhale as you row up, inhale as you lower into the stretch.',
      cueEn:
        'Stand perpendicular to the side of the barbell rather than straddling it, and stick to smaller plates so they do not hit your torso early.',
    },
    commonErrors: [
      {
        mistakeEn: 'Loading 20 kg plates that hit the torso before the row reaches full contraction',
        whyBadEn:
          'Oversized plates cut off the top of the range of motion where peak contraction happens.',
        fixEn: 'Stack multiple 10 kg or 5 kg plates instead so the sleeve travels freely.',
      },
      {
        mistakeEn: 'Trying to grip the thick bar sleeve raw without straps',
        whyBadEn:
          'Because the 50 mm sleeve is much thicker than the shaft, your grip fails long before your back does.',
        fixEn: 'Use lifting straps freely so you can take your back close to muscular failure.',
      },
    ],
  },
  kelso_shrug: {
    recommendedTipsEn:
      'A hidden gem that isolates scapular retraction (mid-traps and rhomboids) with zero biceps involvement—far better than vertical shrugs for building mid-back thickness.',
    formSteps: {
      setupEn: [
        'Lie prone on a 30–45 degree incline bench (or use a chest-supported row machine) holding dumbbells or the machine handles.',
        'Keep your arms almost completely straight (just a tiny soft bend at the elbows) and let the load pull your shoulder blades forward and down into a full protraction stretch.',
      ],
      executionEn: [
        'Keep your elbows locked straight (do not turn this into a row!) and pull exclusively through your mid-back, pinching both shoulder blades up and back toward the center of your spine.',
        'Hold the squeeze at the top for 2 seconds until you feel a deep burn between your shoulder blades, then lower slowly back into full protraction.',
      ],
      breathingEn: 'Exhale as you retract and squeeze, inhale as you let your scapulae protract.',
      cueEn:
        'Freeze your elbows completely so only your shoulder blades glide forward and back—imagine crushing a walnut between them at the top.',
    },
    commonErrors: [
      {
        mistakeEn: 'Unconsciously bending the elbows and turning the movement into a row',
        whyBadEn:
          'Bending the arms defeats the goal of overloading pure scapular retraction without arm fatigue.',
        fixEn:
          'Use a light-to-moderate load and check in a mirror that your upper arms and forearms stay in a straight line throughout.',
      },
      {
        mistakeEn: 'Shrugging straight up toward the ears (upper-trap dominance)',
        whyBadEn:
          'On an incline bench, the goal is pulling back toward the spine, not hiking the shoulders into the neck.',
        fixEn:
          'Keep your shoulders slightly depressed toward your hips as you pinch them backward.',
      },
    ],
  },
  bb_shrug: {
    formSteps: {
      setupEn: [
        'Hold a barbell with a shoulder-width overhand grip (straps are helpful if grip limits you), standing tall with your chest lifted and core lightly braced.',
        'Lean forward slightly by about 5–10 degrees from the hips to align the line of pull with the upper-trap fibers.',
      ],
      executionEn: [
        'With straight arms, elevate your shoulders straight up and slightly back toward the back of your ears, holding the peak squeeze for 1–2 seconds.',
        'Lower your shoulders slowly under control into a full stretch at the bottom before starting the next rep.',
      ],
      breathingEn: 'Exhale or hold a brief brace as you shrug up, and inhale as you lower.',
      cueEn:
        'Never roll your shoulders in circles—pull straight up and slightly back, then pause cleanly at the top.',
    },
    commonErrors: [
      {
        mistakeEn: 'Rolling the shoulders in circles under heavy barbell loads',
        whyBadEn:
          'Rolling adds zero tension along gravity’s vertical line while grinding the shoulder joint and rotator cuff.',
        fixEn:
          'Move strictly up (slightly back) and down, holding a 1.5-second pause at the top for far better trap stimulus.',
      },
      {
        mistakeEn: 'Bouncing with the knees and bending the elbows to heave the weight',
        whyBadEn:
          'Momentum shortens time in the contracted position and shifts stress to the biceps and knees.',
        fixEn:
          'Choose a load you can pause cleanly at the top for at least 1 full second on every rep.',
      },
    ],
  },
  db_shrug: {
    recommendedTipsEn:
      'Unlike a barbell, dumbbells clear your thighs and sit naturally slightly behind your midline for smoother upper-trap alignment.',
    formSteps: {
      setupEn: [
        'Hold dumbbells firmly at your sides with feet shoulder-width apart, hinging slightly forward about 10 degrees at the hips while keeping your neck neutral.',
      ],
      executionEn: [
        'Keep your arms straight as you shrug your shoulders diagonally up and back toward the backs of your ears, squeezing slightly inward.',
        'Pause for 1.5 seconds at the top for a full contraction, then lower for 2 seconds into a complete shoulder-girdle stretch.',
      ],
      breathingEn: 'Exhale as you shrug up, inhale as you lower.',
      cueEn:
        'Let the dumbbells pull your shoulder girdle down into a deep stretch at the bottom, then elevate your shoulders toward the backs of your earlobes.',
    },
    commonErrors: [
      {
        mistakeEn: 'Jutting the head forward (forward head posture) on each shrug',
        whyBadEn:
          'Poking the head forward causes neck stiffness and overstrains the levator scapulae.',
        fixEn:
          'Tuck your chin slightly back and keep the crown of your head reaching steadily toward the ceiling.',
      },
      {
        mistakeEn: 'Bouncing rapidly through tiny, rushed reps',
        whyBadEn:
          'Fast bouncing prevents meaningful mechanical tension from accumulating in the upper traps.',
        fixEn:
          'Hold every peak contraction for 1–2 seconds and take a full 2 seconds on the descent.',
      },
    ],
  },
  bb_deadlift: {
    recommendedTipsEn:
      'The premier compound lift for building total posterior-chain strength, erector spinae resilience, and upper-back anti-flexion; if pure hypertrophy with lower systemic fatigue is your goal, substitute RDLs or rack pulls.',
    formSteps: {
      setupEn: [
        'Stand with feet roughly hip-width apart and the barbell positioned directly over mid-foot (about 2–3 cm from your shins).',
        'Hinge down and grip the bar just outside your legs using a double-overhand grip (or mixed grip/straps) without dropping your hips yet.',
        'Bring your shins forward until they lightly touch the bar, then lift your chest and engage your lats (squeeze your armpits down) to pull the slack out of the bar.',
      ],
      executionEn: [
        'Take a deep breath into your belly and brace 360 degrees around your core so your torso feels locked like a coiled spring.',
        'Initiate the pull by driving the floor away with your legs, keeping the bar gliding straight up in constant contact with your shins and thighs.',
        'Once the bar passes your knees, drive your hips through and squeeze your glutes to lock out upright without leaning back; reverse the motion by pushing your hips back past the knees before bending them to the floor.',
      ],
      breathingEn:
        'Inhale deeply and brace hard at the bottom before breaking the bar off the floor; exhale past lockout or reset your breath between reps on the floor.',
      cueEn:
        'Pull the slack out, squeeze oranges in your armpits, and push the floor away—build full-body tension before the plates leave the ground instead of yanking.',
    },
    commonErrors: [
      {
        mistakeEn: 'Rounding the lumbar spine sharply right as the bar leaves the floor',
        whyBadEn:
          'Loss of spinal rigidity places severe posterior disc pressure and high injury risk on the lower back.',
        fixEn:
          'Reduce the load, pull the slack out, and set your chest and lats before lifting; if your limb proportions make a flat back hard from the floor, switch to sumo, trap-bar, or rack pulls.',
      },
      {
        mistakeEn: 'Squatting the hips too low at setup, pushing the bar forward away from the body',
        whyBadEn:
          'Your hips shoot up before the bar moves anyway, wasting energy and forcing the bar to loop around your knees.',
        fixEn:
          'Keep the bar over mid-foot and stop lowering your hips as soon as your shins touch the bar—do not squat into your deadlift.',
      },
      {
        mistakeEn: 'Hyperextending the lower back backward at lockout',
        whyBadEn: 'Leaning back past vertical jams the lumbar facet joints and stresses the lower spine.',
        fixEn:
          'Finish tall by squeezing your glutes and bracing your abs so your shoulders, hips, and ankles stack vertically.',
      },
    ],
  },
  rack_pull: {
    recommendedTipsEn:
      'Starting roughly 5–10 cm below the knees drastically cuts quad and lower-back floor fatigue, concentrating heavy overload onto the upper back, traps, and mid-range posterior chain.',
    formSteps: {
      setupEn: [
        'Set the safety pins so the barbell rests right at or just below your kneecaps.',
        'Stand close to the bar with feet hip-width apart, grip tightly (straps recommended), lift your chest, pack your lats, and set a neutral spine.',
      ],
      executionEn: [
        'Pull the slack out against the pins, inhale and brace your core, and drive your hips forward while keeping your upper back rigid to stand upright.',
        'Squeeze your glutes at lockout and draw your shoulders slightly back to open your chest (without hyperextending your lower back), then lower under control back onto the pins.',
      ],
      breathingEn:
        'Reset your breath on the pins before every rep, brace hard to stand up, and exhale once the bar settles back down.',
      cueEn:
        'Lock your upper back against rounding so your mid-back and traps fight to hold the heavy load all the way through lockout.',
    },
    commonErrors: [
      {
        mistakeEn: 'Loading too heavy and yanking the bar up with a rounded upper and lower back',
        whyBadEn:
          'Even with a shorter range of motion, spinal flexion under supramaximal loads still carries high injury risk.',
        fixEn:
          'If you cannot keep your chest lifted and lats tight at liftoff, reduce the weight to match your postural strength.',
      },
      {
        mistakeEn:
          'Setting the pins too high (mid-thigh or higher) so there is almost no range of motion',
        whyBadEn:
          'Micro-reps from mid-thigh mainly feed the ego with minimal hinge or upper-back training stimulus.',
        fixEn:
          'Set the pins just below the knees (around the upper third of the shins) to balance heavy upper-back overload with a meaningful hip hinge.',
      },
    ],
  },
  back_extension_lower: {
    recommendedTipsEn:
      'A low-fatigue exercise for strengthening the spinal erectors; hold a weight plate or dumbbell to progress resistance.',
    formSteps: {
      setupEn: [
        'Adjust the thigh pad height so the top edge sits just below your hip creases, allowing your pelvis to hinge freely.',
        'Lock your feet firmly against the footplate, cross your arms over your chest (or hug a plate), and establish a neutral spine.',
      ],
      executionEn: [
        'Keeping your lower back flat (or using controlled segmental flexion/extension only if advanced—beginners should stay strictly neutral), hinge forward at the hips toward roughly 90 degrees.',
        'Extend back up using your erectors and glutes until your body forms a straight line from head to heels, stopping before you hyperextend.',
      ],
      breathingEn: 'Inhale on the way down, exhale as you extend up.',
      cueEn:
        'Stop the moment your torso aligns in a straight line with your legs—arching past neutral only grinds your lumbar facet joints.',
    },
    commonErrors: [
      {
        mistakeEn: 'Swinging up past a straight body line into lumbar hyperextension',
        whyBadEn:
          'Arching upward compresses the posterior spinal joints without adding useful muscle stimulus.',
        fixEn:
          'Check your alignment in a mirror and stop cleanly as soon as your body reaches a straight diagonal line.',
      },
      {
        mistakeEn: 'Setting the pad too high against the abdomen or lower ribs',
        whyBadEn:
          'A pad set too high blocks the pelvis from hinging, forcing the lumbar spine to bend instead.',
        fixEn: 'Lower the pad below your hip creases so your pelvis can pivot smoothly.',
      },
    ],
  },
  inverted_row: {
    recommendedTipsEn:
      'Great for teaching beginners scapular retraction and core bracing, and easily progressed into a challenging horizontal pull by elevating the feet.',
    formSteps: {
      setupEn: [
        'Set a barbell in a Smith machine or power rack between waist and chest height (lower bar heights increase difficulty).',
        'Lie underneath with an overhand grip slightly wider than shoulder width, heels planted, and glutes and abs braced so your body forms a rigid diagonal plank.',
      ],
      executionEn: [
        'Hold a rigid plank line without sagging at the hips, retract your shoulder blades, and pull your chest up toward the bar.',
        'Touch or bring your sternum close to the bar, hold for 0.5 seconds to squeeze your mid-back, then lower slowly until your arms are straight.',
      ],
      breathingEn: 'Exhale as you pull up, inhale as you lower.',
      cueEn:
        'Keep your body rigid like a steel plank and bring your chest to the bar instead of craning your neck forward.',
    },
    commonErrors: [
      {
        mistakeEn: 'Letting the hips sag or thrusting the pelvis upward for momentum',
        whyBadEn: 'Losing core stiffness cuts effective resistance and takes work off the upper back.',
        fixEn:
          'If straight-leg reps are too hard, bend your knees to ~90 degrees with feet flat on the floor while keeping your torso straight.',
      },
      {
        mistakeEn: 'Poking the head forward and caving the chest as the elbows push back',
        whyBadEn: 'Rounding forward shifts effort to the arms and crowds the front of the shoulders.',
        fixEn:
          'Actively lift your chest and squeeze your shoulder blades together through the final inches of the pull.',
      },
    ],
  },
};
