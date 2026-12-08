import type { ExerciseEnContent } from '../../i18n';

export const ARMS_EXERCISES_EN: Record<string, ExerciseEnContent> = {
  bb_bicep_curl: {
    recommendedTipsEn:
      'The foundational biceps strength builder for straightforward progressive overload; switch to an EZ-bar if straight-bar supination bothers your wrists.',
    formSteps: {
      setupEn: [
        'Stand with feet shoulder-width apart, grip a straight barbell underhand (supinated) at or slightly outside shoulder width, and brace your core and glutes.',
        'Let your elbows rest naturally at or slightly ahead of your sides with your shoulders depressed.',
      ],
      executionEn: [
        'Keep your upper arms nearly stationary (allowing only minimal forward drift at the top for full peak contraction) and curl the bar in an arc up toward your upper chest.',
        'Squeeze your biceps for 1 second at the top, then lower over 2–3 seconds to near-full extension without relaxing tension at the bottom.',
      ],
      breathingEn: 'Exhale as you curl up, inhale as you lower.',
      cueEn:
        'Imagine your upper arms are pinned beside your ribs—do not lean back or yank your elbows behind your torso.',
    },
    commonErrors: [
      {
        mistakeEn: 'Loading too heavy and heaving every rep with lower-back momentum',
        whyBadEn:
          'Momentum and lumbar extension absorb the hardest portion of the lift, cutting biceps tension while straining your back.',
        fixEn:
          'Test a set with your back against a wall to expose hidden swing, and lower the weight to what you can curl cleanly for 8–12 reps.',
      },
      {
        mistakeEn: 'Shoving the elbows far forward at the top so the bar rests over the front delts',
        whyBadEn:
          'Once the forearms become vertical, gravity no longer loads the biceps and you lose peak tension.',
        fixEn:
          'Stop the curl when your forearms reach roughly 60–75 degrees from the floor, squeeze hard, and lower smoothly.',
      },
    ],
  },
  ez_bar_curl: {
    recommendedTipsEn:
      'The angled cambers follow your forearm’s natural carrying angle, dramatically reducing wrist and medial elbow stress compared with a straight bar.',
    formSteps: {
      setupEn: [
        'Grip the EZ-bar on either the inner angled grips (slightly more long-head and brachialis emphasis) or outer grips (more short-head emphasis).',
        'Plant your feet solidly, brace your core and glutes, and pull your shoulders back and down.',
      ],
      executionEn: [
        'Keep your upper arms anchored at your sides and curl the bar in a smooth arc toward your upper chest.',
        'Hold a firm 1-second squeeze at the top, then lower over 2–3 seconds to full extension for a complete bottom stretch.',
      ],
      breathingEn: 'Exhale as you curl, inhale as you lower.',
      cueEn:
        'Keep your wrists rigid and neutral throughout—avoid curling your wrists inward at the top, which steals fatigue into the forearms.',
    },
    commonErrors: [
      {
        mistakeEn: 'Flexing the wrists upward during the curl',
        whyBadEn: 'The wrist flexors take on unnecessary fatigue and rob the biceps of a clean pump.',
        fixEn:
          'Keep your wrists flat or very slightly extended in line with your forearms so all motion comes from the elbow.',
      },
      {
        mistakeEn: 'Cutting the lowering phase short in half-reps and bouncing at the bottom',
        whyBadEn: 'Misses out on the high hypertrophy stimulus from a full stretched range of motion.',
        fixEn:
          'Lower until your elbows are nearly straight, pause briefly to kill momentum, and then initiate the next rep.',
      },
    ],
  },
  db_alternating_curl: {
    recommendedTipsEn:
      'Because the biceps both flex the elbow and supinate the forearm, curling from a neutral grip into full supination recruits the muscle completely.',
    formSteps: {
      setupEn: [
        'Stand tall or sit on an upright bench with dumbbells hanging at your sides in a neutral grip (palms facing your thighs).',
      ],
      executionEn: [
        'Curl one arm past your thigh while rotating your palm upward into full supination, deliberately twisting your pinky up and out at the top for an intense peak squeeze.',
        'Lower over 2 seconds while rotating smoothly back to neutral before beginning the opposite arm.',
      ],
      breathingEn: 'Exhale as you curl and supinate, inhale as you lower.',
      cueEn:
        'Think about turning your pinky higher than your thumb at the top—full supination lights up the biceps peak immediately!',
    },
    commonErrors: [
      {
        mistakeEn:
          'Alternating arms rapidly in a seesaw rhythm while swaying the torso side to side',
        whyBadEn:
          'Destroys eccentric control and uses upper-trap and torso momentum to heave the weights.',
        fixEn:
          'Wait until one arm finishes lowering before curling the other, or switch to simultaneous bilateral curls to eliminate side-to-side sway.',
      },
      {
        mistakeEn: 'Pulling the elbow backward or shrugging the shoulder as the weight rises',
        whyBadEn: 'Shortens effective elbow flexion and builds tension in the upper traps.',
        fixEn:
          'Keep your shoulders depressed and anchor your upper arm, allowing only minimal forward elbow drift at the very top.',
      },
    ],
  },
  incline_db_curl: {
    recommendedTipsEn:
      'Because the incline bench places your upper arms behind your torso in shoulder extension, the biceps long head hits a deep stretch—making this a premier lift for stretch-mediated hypertrophy.',
    formSteps: {
      setupEn: [
        'Set an adjustable bench to a 45–60 degree incline (use 60 degrees if your shoulder mobility is tight rather than lying too flat).',
        'Press your upper back firmly against the pad and let light-to-moderate dumbbells hang straight down beneath your shoulders behind the plane of your torso.',
      ],
      executionEn: [
        'Keep your upper arms perpendicular to the floor and your elbows behind your torso—never swing them forward—as you curl only your forearms upward.',
        'Squeeze for 1 second at the top with palms supinated, then lower over 2–3 seconds to full extension until you feel a deep stretch near the front shoulder.',
      ],
      breathingEn: 'Exhale as you curl up, inhale as you lower into the stretch.',
      cueEn:
        'Keep your elbows nailed to that plumb line behind your torso—hold that position and your long heads will light up fast.',
    },
    commonErrors: [
      {
        mistakeEn: 'Swinging the elbows forward in front of the body during the curl',
        whyBadEn:
          'The moment your elbows drift into shoulder flexion, you lose the unique long-head stretch that makes this exercise special.',
        fixEn:
          'Lighten the dumbbells and check in a side mirror that your elbows stay slightly behind your torso line.',
      },
      {
        mistakeEn: 'Setting the bench too flat (below 30 degrees) and dropping recklessly into the bottom',
        whyBadEn:
          'Excessive shoulder hyperextension puts painful stress on the anterior shoulder capsule and long-head tendon.',
        fixEn: 'Stick to a 45–60 degree bench angle for a strong yet shoulder-safe stretch.',
      },
    ],
  },
  bayesian_cable_curl: {
    recommendedTipsEn:
      'A modern evidence-based favorite: the rear-angled cable line overcomes the dumbbell incline curl’s drop-off at the bottom and top, maintaining strong tension from full stretch to peak contraction.',
    formSteps: {
      setupEn: [
        'Set a pulley at the lowest setting (or wrist height) with a single D-handle, face away from the stack, and step forward into a staggered stance so your working arm trails 20–30 degrees behind your torso.',
        'Lean slightly forward over your front leg for stability, place your free hand on your hip or thigh, and keep your working shoulder depressed without rolling forward.',
      ],
      executionEn: [
        'Lock your elbow behind your torso and curl your forearm up and forward along the cable’s line of pull until your biceps hits full contraction.',
        'Lower under control for 2–3 seconds back into full elbow extension as the cable pulls your arm behind you, pausing 0.5 seconds in the deep stretch.',
      ],
      breathingEn: 'Exhale as you curl, inhale as you extend back into the stretch.',
      cueEn:
        'Keep your upper arm behind your body on every rep and feel the full length of the biceps stretching backward at the bottom.',
    },
    commonErrors: [
      {
        mistakeEn:
          'Standing too close to the pulley so the cable runs nearly vertical with no backward pull',
        whyBadEn:
          'Eliminates the backward horizontal tension in the stretched position, turning it into a standard curl.',
        fixEn:
          'Step half a pace further forward until your arm rests 20–30 degrees behind you with a taut, straight cable line.',
      },
      {
        mistakeEn: 'Flaring the arm far out to the side or letting the shoulder roll forward as you curl',
        whyBadEn:
          'Strains the front of the shoulder and knocks the biceps out of alignment with the cable.',
        fixEn:
          'Keep your elbow close to your rear flank with your chest up and shoulder depressed.',
      },
    ],
  },
  preacher_curl: {
    recommendedTipsEn:
      'Bracing your upper arms on a 45-degree pad eliminates torso swing and places peak resistance in the stretched bottom half, hammering the short head and distal biceps.',
    formSteps: {
      setupEn: [
        'Adjust the seat height so your armpits rest snugly over the top edge of the pad and the backs of your upper arms lie flat along the slope.',
        'Take an underhand grip on an EZ-bar (or use a single dumbbell or preacher machine) with wrists straight and rigid.',
      ],
      executionEn: [
        'Keep your upper arms glued to the pad (no elbow lift) and curl up until your forearms stop just shy of vertical, keeping constant tension on the biceps.',
        'Lower slowly over a strict 3-second eccentric to near-full extension—never drop or bounce at the bottom!',
      ],
      breathingEn: 'Exhale as you curl up, inhale during the slow descent.',
      cueEn:
        '"Stop short of the vertical dead zone at the top, and brake smoothly into the bottom!" Free-weight preacher curls load the bottom heavily, so own every inch.',
    },
    commonErrors: [
      {
        mistakeEn: 'Dropping heavy weights rapidly and snapping the elbows into full lockout at the bottom',
        whyBadEn:
          'Peak torque occurs at the bottom of a free-weight preacher curl; an uncontrolled drop creates a high risk of distal biceps tendon tears.',
        fixEn:
          'Use a moderate weight you can lower in a strict 3-second negative, stopping cleanly with muscular control just shy of forceful lockout.',
      },
      {
        mistakeEn:
          'Resting with forearms vertical at the top or hunching the shoulders forward off the pad',
        whyBadEn:
          'Once the forearms are stacked vertically, resistance drops to zero and tension disappears.',
        fixEn:
          'Stop 15–20 degrees short of vertical where the biceps is still loaded, pause briefly, and lower.',
      },
    ],
  },
  spider_curl: {
    recommendedTipsEn:
      'The inverse of the preacher curl: with your upper arms hanging straight down, peak resistance hits at the fully shortened top position—an ideal pairing with Bayesian or incline curls.',
    formSteps: {
      setupEn: [
        'Lie chest-down on a 45-degree incline bench with your upper chest clearing the top edge, letting dumbbells or an EZ-bar hang straight down beneath your shoulders.',
        'Depress your shoulders and hold your upper arms locked vertically toward the floor.',
      ],
      executionEn: [
        'Curl the weight up toward your shoulders while keeping your upper arms stationary, holding an intense 1.5-second peak squeeze at the top.',
        'Lower under control back to the vertical start position without letting your arms swing forward or backward.',
      ],
      breathingEn: 'Exhale as you curl and squeeze, inhale as you lower.',
      cueEn:
        'Pairs seamlessly with Bayesian curls (stretched bias) to cover both ends of the resistance curve in one workout.',
    },
    commonErrors: [
      {
        mistakeEn: 'Rowing the upper arms and elbows backward as you curl up',
        whyBadEn: 'Turns the curl into an upper-back row and takes tension off the biceps.',
        fixEn:
          'Keep your upper arms hanging dead vertical beneath your shoulders throughout the entire set.',
      },
      {
        mistakeEn: 'Swinging the weights back and forth to launch reps with momentum',
        whyBadEn: 'Undermines the entire purpose of lying prone to eliminate body English.',
        fixEn: 'Pause for 0.5 seconds at the dead hang to kill momentum before initiating each rep.',
      },
    ],
  },
  concentration_curl: {
    recommendedTipsEn:
      'Consistently ranks near the top in EMG activation studies—a premier unilateral drill for sharpening the mind-muscle connection and evening out side-to-side arm imbalances.',
    formSteps: {
      setupEn: [
        'Sit on the edge of a flat bench with legs spread, hinge slightly forward, and brace the back of your working upper arm (triceps) against the inside of your same-side thigh.',
        'Brace your free hand on the opposite thigh and let the dumbbell hang straight down with your palm facing slightly forward.',
      ],
      executionEn: [
        'Keep your upper arm still without pressing into your leg for leverage, curl the dumbbell toward your shoulder, and twist your pinky up and out at the top for maximal supination.',
        'Hold the peak contraction for 1–2 seconds, then lower over 2–3 seconds to near-full extension.',
      ],
      breathingEn: 'Exhale as you curl, inhale as you lower.',
      cueEn:
        'Brace your upper arm against your inner thigh—do not jam the bony tip of your elbow onto your knee, which compresses tissue and cuts range of motion.',
    },
    commonErrors: [
      {
        mistakeEn:
          'Jerking your torso upright or pushing your leg into your arm to heave the dumbbell',
        whyBadEn: 'Turns a strict isolation curl into a full-body heave.',
        fixEn:
          'Keep your torso motionless; if needed, only apply light spotting with your free hand on the final 1–2 reps.',
      },
      {
        mistakeEn: 'Cutting the lowering phase short in partial midrange reps',
        whyBadEn: 'Leaves stretch-mediated growth stimulus on the table.',
        fixEn: 'Lower under control to near-full extension before starting the next curl.',
      },
    ],
  },
  db_hammer_curl: {
    recommendedTipsEn:
      'The secret weapon for thicker, fuller arms from both front and side views—builds the deep brachialis and brachioradialis to push the biceps peak higher.',
    formSteps: {
      setupEn: [
        'Hold dumbbells hanging at your sides in a neutral hammer grip (palms facing inward, thumbs forward) and keep that wrist angle locked.',
        'Stand tall with your chest up, shoulders depressed, and core lightly braced.',
      ],
      executionEn: [
        'Keep your upper arms tucked at your sides and curl the thumb ends up toward your shoulders (or slightly across your torso in a cross-body path for smooth brachialis alignment).',
        'Squeeze for 1 second at the top, feeling the outer arm and upper forearm pump, then lower over 2 seconds to full extension.',
      ],
      breathingEn: 'Exhale as you curl, inhale as you lower.',
      cueEn:
        'Keep your wrists locked in neutral like swinging a hammer—resist the urge to twist your palms upward mid-rep.',
    },
    commonErrors: [
      {
        mistakeEn: 'Accidentally supinating the wrists halfway up into a regular curl',
        whyBadEn: 'Reduces the mechanical advantage of the brachialis and brachioradialis.',
        fixEn: 'Track your thumbs straight up and down toward your front shoulders without rotating.',
      },
      {
        mistakeEn: 'Punching and swinging the dumbbells up with hip and shoulder momentum',
        whyBadEn:
          'Because hammer curls allow heavier loads, ego swinging quickly steals tension from the arm flexors.',
        fixEn:
          'Anchor your elbows at your sides and enforce a controlled 2-second lowering phase.',
      },
    ],
  },
  cable_rope_hammer_curl: {
    recommendedTipsEn:
      'Unlike dumbbells, the cable maintains continuous tension at both the bottom and top, making this ideal for high-rep finishers and drop sets at the end of an arm session.',
    formSteps: {
      setupEn: [
        'Attach a rope to a low pulley, step back slightly so tension exists at the bottom, and grip the rope ends with palms facing each other.',
        'Anchor your elbows at your sides with chest up and shoulders depressed.',
      ],
      executionEn: [
        'Keep a neutral grip as you curl the rope upward, pulling the ends slightly apart at the top to fully contract the brachialis and outer forearms.',
        'Lower under control to full arm extension at the bottom without letting the weight stack touch down.',
      ],
      breathingEn: 'Exhale as you curl, inhale as you lower.',
      cueEn:
        'Keep the cable taut the whole set without letting the stack slam down, and keep your upper arms motionless.',
    },
    commonErrors: [
      {
        mistakeEn: 'Shrugging the shoulders upward as you curl the rope',
        whyBadEn: 'Brings the upper traps into play and destabilizes your arm anchor.',
        fixEn: 'Set your shoulders down before each rep and keep your gaze straight ahead.',
      },
      {
        mistakeEn:
          'Standing too close to the pulley so the cable rubs your legs or goes slack at the bottom',
        whyBadEn: 'An overly vertical line removes the constant horizontal tension advantage of cables.',
        fixEn:
          'Step back half a pace until the cable stays angled and taut in the stretched bottom position.',
      },
    ],
  },
  reverse_barbell_curl: {
    recommendedTipsEn:
      'Curling with a pronated (palms-down) grip builds the forearm extensors, brachioradialis, and outer arm thickness while helping fortify the lateral elbow against tennis elbow.',
    formSteps: {
      setupEn: [
        'Stand solidly and hold a barbell or EZ-bar (an EZ-bar is usually friendlier on the wrists) with an overhand, palms-down (pronated) grip.',
        'Consider a thumbless grip or relaxed thumb placement if it eases wrist pressure, and lock your wrists flat in line with your forearms.',
      ],
      executionEn: [
        'Keep your elbows pinned at your sides and curl the bar in an arc to roughly 45 degrees above horizontal, pausing 1 second to squeeze the top of your forearms and brachialis.',
        'Lower over 2 seconds back to full elbow extension.',
      ],
      breathingEn: 'Exhale as you curl, inhale as you lower.',
      cueEn:
        'Never let your wrists droop downward—keep the back of your hands flush in a straight line with your forearms!',
    },
    commonErrors: [
      {
        mistakeEn: 'Letting the wrists collapse downward into flexion',
        whyBadEn:
          'Indicates the weight exceeds what your forearm extensors can stabilize, stressing the wrists and lateral elbows.',
        fixEn:
          'Reduce the load immediately and hold the backs of your hands flat with your forearms.',
      },
      {
        mistakeEn: 'Flaring the elbows wide to recruit upper-back assistance',
        whyBadEn: 'Reduces mechanical leverage on the brachioradialis.',
        fixEn: 'Keep your elbows pointed straight down and close to your sides.',
      },
    ],
  },
  cable_rope_pushdown: {
    recommendedTipsEn:
      'A classic isolation movement for carving out the horseshoe lateral and medial heads of the triceps; using two linked ropes or an extra-long rope improves end-range alignment.',
    formSteps: {
      setupEn: [
        'Attach a long rope to a high pulley, grab just above the rubber ends, depress your shoulders with a proud chest, and hinge forward roughly 15 degrees at the hips with elbows pinned slightly ahead of your sides.',
      ],
      executionEn: [
        'Keep your upper arms and elbows locked in place as you extend downward, pulling the rope ends slightly apart at the bottom to reach full elbow lockout and squeezing for 1 second.',
        'Control the return over 2 seconds, allowing your forearms to fold all the way back toward your upper arms for a full triceps stretch without letting your elbows drift forward or upward.',
      ],
      breathingEn: 'Exhale as you press down and lock out, inhale as you return.',
      cueEn:
        'Let your forearms fold all the way up at the top rather than stopping at 90 degrees, while keeping your upper arms welded to your sides!',
    },
    commonErrors: [
      {
        mistakeEn: 'Leaning your body weight over the rope to press it down with your chest and lats',
        whyBadEn:
          'Makes your upper arms swing back and forth, fatiguing your pecs, lats, and abs instead of your triceps.',
        fixEn:
          'Lower the weight, step back slightly, and keep your upper arms rock-steady while only your forearms pivot like a hinge.',
      },
      {
        mistakeEn: 'Stopping the return at a 90-degree elbow bend (shortening the range of motion)',
        whyBadEn: 'Skips the deepest stretched portion of elbow extension.',
        fixEn:
          'Allow your hands to travel up toward upper-chest height into full elbow flexion as long as your elbows stay anchored in place.',
      },
    ],
  },
  cable_bar_pushdown: {
    recommendedTipsEn:
      'Provides a more stable base for heavier loads than a rope; a V-bar or angled EZ-attachment reduces wrist strain compared with a flat straight bar.',
    formSteps: {
      setupEn: [
        'Face a high pulley, grip a V-bar or straight bar with a full or thumbless grip, and pull the bar down to roughly 90 degrees of elbow bend to set your starting stance.',
        'Hinge forward slightly (~15 degrees) so the cable clears your face, depress your shoulders, and pin your upper arms to your sides.',
      ],
      executionEn: [
        'Pivot solely from the elbows to press the bar down until your arms are straight, squeezing the lateral and medial triceps heads for 0.5–1 second.',
        'Control the bar back up into deep elbow flexion in front of your chest without letting your elbows float up, then initiate the next rep.',
      ],
      breathingEn: 'Exhale as you press down, inhale as you return.',
      cueEn:
        'Keep your torso steady and drive the bar straight down toward the front of your thighs through the heels of your palms.',
    },
    commonErrors: [
      {
        mistakeEn:
          'Shrugging your shoulders and letting the bar rise all the way up toward your forehead',
        whyBadEn: 'Pulls the elbows out of position and irritates the shoulder joint.',
        fixEn: 'Keep your shoulders pulled down and back so your upper arms stay fixed throughout.',
      },
      {
        mistakeEn: 'Rebounding upward while the elbows are still 15 degrees short of lockout',
        whyBadEn: 'Triceps activation peaks at full elbow extension.',
        fixEn: 'Press every rep under control all the way to complete elbow lockout.',
      },
    ],
  },
  overhead_rope_triceps_ext: {
    recommendedTipsEn:
      'Recent hypertrophy research shows overhead extensions place the biarticular triceps long head in a deep stretch, producing substantially greater overall triceps growth than pushdowns alone.',
    formSteps: {
      setupEn: [
        'Set a pulley around waist or shoulder height (easier to get into position than the floor notch), face away holding a double-ended rope, step forward into a split stance, and lean forward 30–45 degrees.',
        'Raise your arms overhead and slightly forward so your elbows point forward-and-up rather than flaring wide, aligning your upper arms with the cable line.',
      ],
      executionEn: [
        'Hold your upper arms still and bend your elbows under control, letting your hands drop behind your head into maximal elbow flexion for a deep long-head stretch.',
        'Pause 0.5 seconds in the stretched bottom to eliminate bounce, then extend powerfully forward and overhead, spreading the rope ends slightly at lockout.',
      ],
      breathingEn: 'Exhale as you extend forward, inhale as you bend back into the stretch.',
      cueEn:
        'Own the deep stretch behind your head without letting your upper arms drop into a pullover or press.',
    },
    commonErrors: [
      {
        mistakeEn: 'Flaring the elbows wide out to the sides instead of pointing them forward and up',
        whyBadEn:
          'Reduces long-head stretch and places painful valgus stress across the inner elbow ligaments.',
        fixEn:
          'Keep your elbows tucked near shoulder width and pointed forward-and-up beside your head.',
      },
      {
        mistakeEn: 'Stopping the stretch at a shallow 90-degree elbow bend',
        whyBadEn:
          'The defining benefit of overhead extensions happens in deep elbow flexion behind your head.',
        fixEn:
          'Use a manageable weight so your forearms can fold fully back toward your upper arms, stretching the long head all the way up near the armpit.',
      },
    ],
  },
  ez_skullcrusher: {
    recommendedTipsEn:
      'Pro tip: rather than locking your upper arms straight up at 90 degrees, angle them ~15 degrees back behind your head so the bar lowers past your crown—this keeps constant tension on the long head and eases elbow pain.',
    formSteps: {
      setupEn: [
        'Lie on a flat or slight 15-degree incline bench with feet planted, press an EZ-bar (inner grips) over your eyes, and then angle your upper arms back roughly 15–20 degrees toward the head of the bench.',
      ],
      executionEn: [
        'Lock that slight backward upper-arm angle and bend only at the elbows to lower the bar under control just behind the crown of your head.',
        'Once you feel a deep stretch in the triceps long head, extend your forearms back up to lockout while keeping the upper arms angled back so tension stays live.',
      ],
      breathingEn: 'Inhale as you lower behind your head, exhale as you extend.',
      cueEn:
        'Keep your elbows roughly shoulder-width apart rather than flaring wide; if your elbows ache, warm up with pushdowns first and angle your upper arms further back.',
    },
    commonErrors: [
      {
        mistakeEn:
          'Holding the upper arms straight vertical at 90 degrees and lowering only to the forehead',
        whyBadEn:
          'Stacking the bar vertically over the shoulder removes tension at lockout while abruptly reversing right over the forehead spikes elbow-joint stress.',
        fixEn:
          'Keep your upper arms angled back 15–20 degrees throughout and lower the bar behind the top of your head.',
      },
      {
        mistakeEn: 'Jumping straight into heavy low-rep sets (<8 reps) with cold elbows',
        whyBadEn: 'Cold tendons under heavy eccentric loading are prone to triceps tendinitis.',
        fixEn:
          'Warm up the elbows with 2 light sets of cable pushdowns first, then work in a controlled 10–15 rep range.',
      },
    ],
  },
  single_arm_overhead_db_ext: {
    recommendedTipsEn:
      'Compared with gripping one heavy dumbbell with both hands, working one arm at a time lets each shoulder and elbow track along its most natural, pain-free path.',
    formSteps: {
      setupEn: [
        'Sit on a low-back bench or stand with core braced, pressing one dumbbell overhead while allowing your upper arm to angle naturally ~15–20 degrees forward and outward.',
        'Lightly brace your free hand against your working upper arm or ribs as a positional reminder without helping lift.',
      ],
      executionEn: [
        'Slowly bend your elbow to lower the dumbbell behind your head toward the opposite shoulder, feeling a strong long-head stretch from your armpit down the back of your arm.',
        'Reverse smoothly out of the bottom without bouncing and extend your arm overhead to near-lockout.',
      ],
      breathingEn: 'Inhale as you lower behind your head, exhale as you press up.',
      cueEn:
        'If pinning your arm right beside your ear feels tight in the shoulder, angle your elbow slightly forward into the scapular plane—it will feel smoother immediately.',
    },
    commonErrors: [
      {
        mistakeEn: 'Hyperextending the lower back or craning the neck forward out of the dumbbell’s path',
        whyBadEn: 'Strains the lumbar spine and places unnecessary tension on the neck.',
        fixEn:
          'Use a short-backrest bench, keep your ribs down and core braced, and hold your head neutral facing straight ahead.',
      },
      {
        mistakeEn: 'Letting the elbow drift far out to the side with an unstable upper arm',
        whyBadEn:
          'Turns the movement into a wobbly shoulder press instead of a clean elbow extension.',
        fixEn: 'Use your non-working hand lightly against the upper arm to cue a steady path.',
      },
    ],
  },
  close_grip_bench: {
    recommendedTipsEn:
      'Common myth check: "close grip" does not mean touching your thumbs together (which wrecks your wrists). Shoulder-width—or about one finger inside—is the sweet spot for heavy triceps pressing.',
    formSteps: {
      setupEn: [
        'Set up on a flat bench just like a standard bench press: shoulder blades retracted and depressed, a natural arch, and feet planted firmly.',
        'Grip the bar at roughly shoulder width—about one hand’s width narrower per side than your regular bench grip (usually right around the smooth-to-knurling edge).',
      ],
      executionEn: [
        'Tuck your elbows closer to your torso (around 15–30 degrees from your sides) and lower the bar under control to your lower sternum / upper abs (slightly lower than a flat bench).',
        'Ensure your forearms remain vertical at the bottom, then press explosively with your triceps and chest up to full elbow lockout.',
      ],
      breathingEn: 'Inhale and brace at the top before lowering, and exhale past the sticking point.',
      cueEn:
        'Keep your elbows tracking close to your ribs and touch slightly lower on your torso so your wrists stay stacked and pain-free.',
    },
    commonErrors: [
      {
        mistakeEn: 'Gripping far too narrowly (hands only 10–15 cm apart)',
        whyBadEn:
          'Forces severe wrist ulnar deviation and high elbow shear at the bottom without adding triceps activation.',
        fixEn:
          'Widen to shoulder width so your forearms stay vertical at the bottom while still maximizing elbow range of motion.',
      },
      {
        mistakeEn: 'Flaring the elbows past 60 degrees like a wide-grip bench press',
        whyBadEn: 'Hands the primary workload back to the pectorals.',
        fixEn: 'Actively tuck your elbows close along your sides throughout the descent.',
      },
    ],
  },
  triceps_dips: {
    recommendedTipsEn:
      'Unlike chest dips that lean 30 degrees forward with flared elbows, triceps dips stay upright with elbows tucked straight back, loading the triceps heavily with bodyweight or added weight.',
    formSteps: {
      setupEn: [
        'Mount a narrow set of parallel bars, keep your torso nearly vertical to the floor with gaze forward, and brace your core without kicking your legs far behind you.',
        'Push down through the bars to depress your shoulders away from your ears.',
      ],
      executionEn: [
        'Bend your elbows straight behind you close to your sides (avoiding lateral flare) until your upper arms reach parallel to the floor (~90 degrees).',
        'Press powerfully back up to full lockout, feeling all three heads of the triceps drive your bodyweight up.',
      ],
      breathingEn: 'Inhale as you lower, exhale as you press up.',
      cueEn:
        'The more upright your torso and the tighter your elbows track straight back, the more triceps-dominant the rep; stop at 90 degrees if your front shoulders feel pinched.',
    },
    commonErrors: [
      {
        mistakeEn: 'Shrugging up and letting the shoulders roll forward at the bottom',
        whyBadEn: 'Strains the anterior shoulder capsule and AC joint.',
        fixEn:
          'Actively pack your shoulders down throughout and cap depth around 90 degrees of elbow bend rather than sinking past your mobility.',
      },
      {
        mistakeEn: 'Flaring the elbows out to the sides',
        whyBadEn: 'Shifts the emphasis onto the lower chest and front delts.',
        fixEn:
          'Keep your elbow tips aimed toward the wall directly behind you, brushing past your torso.',
      },
    ],
  },
  machine_triceps_ext: {
    recommendedTipsEn:
      'Provides a stable guided path free of bodyweight limits, making it effortless to push to true failure or run drop sets.',
    formSteps: {
      setupEn: [
        'Adjust the seat height (and lap belt if equipped): on seated dip machines, set the handles above hip level so elbows start bent past 90 degrees; on pad-supported extension machines, align your elbows with the cam pivot.',
        'Press your back firmly into the pad and keep your shoulders depressed.',
      ],
      executionEn: [
        'Keep your elbows tucked at your sides (or planted on the pad) and extend solely through the elbows to lockout.',
        'Pause 0.5 seconds at full extension to squeeze the triceps, then return over 2–3 seconds into a full stretch without letting the stack slam.',
      ],
      breathingEn: 'Exhale as you press to extension, inhale as you return.',
      cueEn: 'Never let your shoulders hike up toward your ears as the handles return!',
    },
    commonErrors: [
      {
        mistakeEn: 'Setting the seat too low so the shoulders start pushed up into a shrug',
        whyBadEn: 'Reduces leverage and places uncomfortable stress on the shoulder joint.',
        fixEn:
          'Raise the seat until your shoulders can stay comfortably depressed at the start of every rep.',
      },
      {
        mistakeEn: 'Using your torso to push down so your hips lift off the seat',
        whyBadEn:
          'Shows the weight exceeds your triceps strength and relies on bodyweight momentum.',
        fixEn:
          'Keep your hips glued to the seat (fasten the belt if provided) and drop a plate so only your triceps do the work.',
      },
    ],
  },
  bb_wrist_curl: {
    recommendedTipsEn:
      'Isolates the thick wrist flexors on the inner forearm, adding noticeable forearm mass while reinforcing grip endurance and wrist stability.',
    formSteps: {
      setupEn: [
        'Sit on or kneel beside a flat bench and rest your forearms flat across your thighs or the bench, letting your wrists and hands hang past the edge palms-up.',
        'Grip a light barbell underhand at shoulder width (or hold light dumbbells in each hand).',
      ],
      executionEn: [
        'Keep your forearms anchored flat as you lower your wrists into full extension—optionally letting the bar roll slightly toward your fingertips for extra finger-flexor range.',
        'Curl your fingers back in and flex your wrists up as high as possible, holding a strong 1-second peak squeeze in the inner forearms.',
      ],
      breathingEn: 'Exhale as you curl your wrists up, inhale as you lower.',
      cueEn:
        'Keep your forearms glued to the bench or your thighs—use a light load that never stabs the wrist tendons and aim for crisp 15–25 rep sets.',
    },
    commonErrors: [
      {
        mistakeEn: 'Loading too heavy and bouncing the bar so your forearms lift off the bench',
        whyBadEn: 'Easily irritates the wrist flexor tendons and carpal tunnel.',
        fixEn:
          'Stick to light loads with slow, high-rep control; if straight bars bother your wrists, switch to dumbbells at a natural slight angle.',
      },
      {
        mistakeEn: 'Using tiny partial reps without extending the wrists fully',
        whyBadEn: 'Wrist flexors respond strongly to a full stretched bottom range.',
        fixEn:
          'Lower smoothly into a clear, comfortable wrist-extension stretch before curling back up.',
      },
    ],
  },
  reverse_wrist_curl: {
    recommendedTipsEn:
      'Balances the wrist flexors by targeting the wrist extensors, filling out the upper forearm while helping prevent tennis elbow and wrist pain on heavy presses and pulls.',
    formSteps: {
      setupEn: [
        'Rest your forearms flat on a bench or your thighs with your wrists hanging over the edge, holding light dumbbells or a light bar with palms facing down.',
      ],
      executionEn: [
        'Keep your forearms stationary, lower the backs of your hands downward into a stretch, then extend your knuckles straight up as high as possible and hold for 1 second.',
      ],
      breathingEn: 'Exhale as you lift your knuckles upward, inhale as you lower.',
      cueEn:
        'Use very light weights (such as 2–5 kg dumbbells) for controlled sets of 15–25 reps so finger grip fatigue does not take over.',
    },
    commonErrors: [
      {
        mistakeEn: 'Using too much weight so the forearms jerk off the support or the fingers open',
        whyBadEn:
          'The wrist extensors are naturally much weaker than the flexors; overloading them rapidly inflames the extensor tendons.',
        fixEn:
          'Choose very light weight, move deliberately, and keep your forearms pressed firmly against the surface.',
      },
      {
        mistakeEn: 'Bouncing rapidly through shaky reps',
        whyBadEn: 'Removes eccentric control and productive time under tension.',
        fixEn:
          'Use a 1-second lift, 1-second pause, and 2-second lowering tempo to build a deep forearm burn.',
      },
    ],
  },
  farmers_walk: {
    recommendedTipsEn:
      'A low-joint-wear, high-return finisher that builds crushing grip strength alongside upper-trap and deep-core isometric endurance.',
    formSteps: {
      setupEn: [
        'Without lifting straps, grip heavy dumbbells, kettlebells, or farmer’s walk handles at your sides and deadlift them up with a flat, braced back.',
        'Pull your shoulders back and down (never rounded forward), brace your abs and glutes to lock your pelvis, and look straight ahead.',
      ],
      executionEn: [
        'Walk briskly for 20–40 meters (or 30–45 seconds) using short, controlled steps while keeping the weights slightly off your thighs and preventing side-to-side sway.',
        'At the finish, hinge and squat the weights back to the floor with a flat back under full control.',
      ],
      breathingEn:
        'Take steady, controlled shallow breaths behind a braced core—never hold your breath until you feel lightheaded.',
      cueEn:
        'Short steady steps, proud chest, crush the handles through the final meter, and set the weights down cleanly.',
    },
    commonErrors: [
      {
        mistakeEn:
          'Letting the weights pull your shoulders into a slump with a rounded upper back and forward head',
        whyBadEn:
          'Strains the cervical and upper-thoracic spine and destroys the postural stability benefit of the carry.',
        fixEn:
          'Reduce the load if you cannot keep your shoulders packed back and down, and actively engage your mid/lower traps.',
      },
      {
        mistakeEn: 'Rounding the spine to drop or dump heavy weights on the floor at the end',
        whyBadEn:
          'Flexing under heavy load while fatigued is a classic way to tweak your lower back or crush a toe.',
        fixEn: 'Always finish with a braced hip hinge and squat to place the weights safely onto the floor.',
      },
    ],
  },
};
