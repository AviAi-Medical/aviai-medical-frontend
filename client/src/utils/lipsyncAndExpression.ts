import { useFrame } from '@react-three/fiber'
import { useEffect, useRef } from 'react'
import * as THREE from 'three'
import { getActiveSpeech } from './speechAudio'
import { sample } from './lipsyncTrack'

// All names below are the morph targets of patient.glb (Character Creator 4 export).

type MorphWeights = Record<string, number>

export type ExpressionName =
    | 'neutral'
    | 'happy'
    | 'sad'
    | 'angry'
    | 'disgust'
    | 'fear'
    | 'surprised'
    | 'pain'
    | 'worried'
    | 'confused'
    | 'tired'
    | 'distressed'
    | 'nauseous'
    | 'breathless'
    | 'relieved'
    | 'embarrassed'
    | 'guarded'

/** Weights are 0..1. `energy` scales how big the body gestures are for this mood. */
export const EXPRESSIONS: Record<ExpressionName, { face: MorphWeights; energy: number; headPitch: number }> = {
    neutral: { face: {}, energy: 0.8, headPitch: 0 },
    happy: {
        face: {
            Mouth_Smile_L: 0.7,
            Mouth_Smile_R: 0.7,
            Cheek_Raise_L: 0.5,
            Cheek_Raise_R: 0.5,
            Eye_Squint_L: 0.2,
            Eye_Squint_R: 0.2,
            Brow_Raise_Outer_L: 0.2,
            Brow_Raise_Outer_R: 0.2
        },
        energy: 1,
        headPitch: -0.03
    },
    sad: {
        face: {
            Brow_Raise_Inner_L: 0.7,
            Brow_Raise_Inner_R: 0.7,
            Brow_Drop_L: 0.2,
            Brow_Drop_R: 0.2,
            Mouth_Frown_L: 0.6,
            Mouth_Frown_R: 0.6,
            Mouth_Down_Lower_L: 0.2,
            Mouth_Down_Lower_R: 0.2,
            Eye_Squint_L: 0.15,
            Eye_Squint_R: 0.15
        },
        energy: 0.45,
        headPitch: 0.08
    },
    angry: {
        face: {
            Brow_Drop_L: 0.8,
            Brow_Drop_R: 0.8,
            Brow_Compress_L: 0.5,
            Brow_Compress_R: 0.5,
            Eye_Squint_L: 0.35,
            Eye_Squint_R: 0.35,
            Nose_Sneer_L: 0.4,
            Nose_Sneer_R: 0.4,
            Mouth_Press_L: 0.3,
            Mouth_Press_R: 0.3,
            Mouth_Frown_L: 0.3,
            Mouth_Frown_R: 0.3
        },
        energy: 1.3,
        headPitch: 0.03
    },
    disgust: {
        face: {
            Nose_Sneer_L: 0.9,
            Nose_Sneer_R: 0.9,
            Cheek_Raise_L: 0.5,
            Cheek_Raise_R: 0.5,
            Mouth_Up_Upper_L: 0.5,
            Mouth_Up_Upper_R: 0.5,
            Mouth_Frown_L: 0.3,
            Mouth_Frown_R: 0.3,
            Brow_Drop_L: 0.4,
            Brow_Drop_R: 0.4
        },
        energy: 0.7,
        headPitch: -0.04
    },
    fear: {
        face: {
            Brow_Raise_Inner_L: 0.9,
            Brow_Raise_Inner_R: 0.9,
            Brow_Raise_Outer_L: 0.5,
            Brow_Raise_Outer_R: 0.5,
            Eye_Wide_L: 0.7,
            Eye_Wide_R: 0.7,
            Mouth_Stretch_L: 0.4,
            Mouth_Stretch_R: 0.4,
            Mouth_Tighten_L: 0.3,
            Mouth_Tighten_R: 0.3
        },
        energy: 0.9,
        headPitch: 0.04
    },
    surprised: {
        face: {
            Brow_Raise_Inner_L: 1,
            Brow_Raise_Inner_R: 1,
            Brow_Raise_Outer_L: 1,
            Brow_Raise_Outer_R: 1,
            Eye_Wide_L: 1,
            Eye_Wide_R: 1,
            Mouth_Funnel_Up_L: 0.2,
            Mouth_Funnel_Up_R: 0.2,
            Jaw_Open: 0.2
        },
        energy: 1.2,
        headPitch: -0.05
    },
    // Patient-specific moods
    pain: {
        face: {
            Brow_Drop_L: 0.6,
            Brow_Drop_R: 0.6,
            Brow_Compress_L: 0.8,
            Brow_Compress_R: 0.8,
            Brow_Raise_Inner_L: 0.4,
            Brow_Raise_Inner_R: 0.4,
            Eye_Squint_L: 0.7,
            Eye_Squint_R: 0.7,
            Nose_Sneer_L: 0.3,
            Nose_Sneer_R: 0.3,
            Mouth_Stretch_L: 0.3,
            Mouth_Stretch_R: 0.3,
            Mouth_Frown_L: 0.4,
            Mouth_Frown_R: 0.4
        },
        energy: 0.5,
        headPitch: 0.1
    },
    worried: {
        face: {
            Brow_Raise_Inner_L: 0.8,
            Brow_Raise_Inner_R: 0.8,
            Brow_Compress_L: 0.3,
            Brow_Compress_R: 0.3,
            Eye_Wide_L: 0.25,
            Eye_Wide_R: 0.25,
            Mouth_Frown_L: 0.35,
            Mouth_Frown_R: 0.35,
            Mouth_Press_L: 0.15,
            Mouth_Press_R: 0.15
        },
        energy: 0.7,
        headPitch: 0.05
    },
    confused: {
        face: {
            Brow_Raise_Inner_L: 0.5,
            Brow_Raise_Outer_L: 0.7,
            Brow_Drop_R: 0.6,
            Eye_Squint_R: 0.3,
            Mouth_Frown_L: 0.2,
            Mouth_Shrug_Lower: 0.2
        },
        energy: 0.8,
        headPitch: 0
    },
    tired: {
        face: {
            // slightly low lids and a slack face; no frown or raised inner brows (those read as sad)
            Eye_Blink_L: 0.18,
            Eye_Blink_R: 0.18,
            Brow_Drop_L: 0.12,
            Brow_Drop_R: 0.12,
            Cheek_Raise_L: 0.05,
            Cheek_Raise_R: 0.05,
            Mouth_Frown_L: 0.06,
            Mouth_Frown_R: 0.06
        },
        energy: 0.35,
        headPitch: 0.1
    },
    // Severe distress: crying-face tension, brows pulled up and together, mouth pulled down
    distressed: {
        face: {
            Brow_Raise_Inner_L: 1,
            Brow_Raise_Inner_R: 1,
            Brow_Compress_L: 0.4,
            Brow_Compress_R: 0.4,
            Eye_Squint_L: 0.4,
            Eye_Squint_R: 0.4,
            Mouth_Frown_L: 0.7,
            Mouth_Frown_R: 0.7,
            Mouth_Down_Lower_L: 0.3,
            Mouth_Down_Lower_R: 0.3,
            Mouth_Press_L: 0.2,
            Mouth_Press_R: 0.2
        },
        energy: 0.6,
        headPitch: 0.09
    },
    // Wrinkled nose, tight lips, a little pallor in the expression rather than a smile or frown
    nauseous: {
        face: {
            Nose_Sneer_L: 0.35,
            Nose_Sneer_R: 0.35,
            Brow_Drop_L: 0.3,
            Brow_Drop_R: 0.3,
            Brow_Raise_Inner_L: 0.3,
            Brow_Raise_Inner_R: 0.3,
            Eye_Squint_L: 0.3,
            Eye_Squint_R: 0.3,
            Mouth_Press_L: 0.4,
            Mouth_Press_R: 0.4,
            Mouth_Frown_L: 0.3,
            Mouth_Frown_R: 0.3,
            Cheek_Suck_L: 0.2,
            Cheek_Suck_R: 0.2
        },
        energy: 0.4,
        headPitch: 0.1
    },
    // Short of breath: wide eyes, brows up, lips slightly parted
    breathless: {
        face: {
            Eye_Wide_L: 0.4,
            Eye_Wide_R: 0.4,
            Brow_Raise_Inner_L: 0.6,
            Brow_Raise_Inner_R: 0.6,
            Brow_Raise_Outer_L: 0.3,
            Brow_Raise_Outer_R: 0.3,
            Nose_Sneer_L: 0.15,
            Nose_Sneer_R: 0.15,
            Mouth_Stretch_L: 0.25,
            Mouth_Stretch_R: 0.25,
            Jaw_Open: 0.12
        },
        energy: 0.45,
        headPitch: -0.03
    },
    relieved: {
        face: {
            Brow_Raise_Inner_L: 0.25,
            Brow_Raise_Inner_R: 0.25,
            Mouth_Smile_L: 0.3,
            Mouth_Smile_R: 0.3,
            Cheek_Raise_L: 0.15,
            Cheek_Raise_R: 0.15,
            Eye_Blink_L: 0.15,
            Eye_Blink_R: 0.15
        },
        energy: 0.6,
        headPitch: 0
    },
    // Sensitive topics (sexual health, alcohol, mental health): looks down, tight half-smile
    embarrassed: {
        face: {
            Mouth_Smile_L: 0.25,
            Mouth_Press_L: 0.3,
            Mouth_Press_R: 0.3,
            Brow_Raise_Inner_L: 0.4,
            Brow_Raise_Inner_R: 0.4,
            Eye_Squint_L: 0.2,
            Eye_Squint_R: 0.2,
            Cheek_Raise_L: 0.2,
            Cheek_Raise_R: 0.2
        },
        energy: 0.5,
        headPitch: 0.12
    },
    // Reluctant to share (denial, defensive): flat mouth, slightly lowered brows
    guarded: {
        face: {
            Brow_Drop_L: 0.3,
            Brow_Drop_R: 0.3,
            Eye_Squint_L: 0.2,
            Eye_Squint_R: 0.2,
            Mouth_Press_L: 0.35,
            Mouth_Press_R: 0.35,
            Mouth_Frown_L: 0.1,
            Mouth_Frown_R: 0.1
        },
        energy: 0.4,
        headPitch: -0.02
    }
}

// The backend sends free text in `avatar_instructions`; map common words onto the moods above.
const EXPRESSION_ALIASES: Record<string, ExpressionName> = {
    // pain
    uncomfortable: 'pain',
    hurting: 'pain',
    hurts: 'pain',
    painful: 'pain',
    discomfort: 'pain',
    sore: 'pain',
    grimacing: 'pain',
    wincing: 'pain',
    agony: 'pain',
    // distress
    distress: 'distressed',
    crying: 'distressed',
    tearful: 'distressed',
    upset: 'distressed',
    panicked: 'distressed',
    panic: 'distressed',
    // anxiety
    anxious: 'worried',
    nervous: 'worried',
    concerned: 'worried',
    uneasy: 'worried',
    apprehensive: 'worried',
    scared: 'fear',
    afraid: 'fear',
    frightened: 'fear',
    terrified: 'fear',
    // symptoms
    nausea: 'nauseous',
    queasy: 'nauseous',
    sick: 'nauseous',
    dizzy: 'nauseous',
    lightheaded: 'nauseous',
    faint: 'nauseous',
    wheezy: 'breathless',
    wheezing: 'breathless',
    gasping: 'breathless',
    short: 'breathless',
    winded: 'breathless',
    // energy / mood
    fatigued: 'tired',
    exhausted: 'tired',
    weak: 'tired',
    drowsy: 'tired',
    sleepy: 'tired',
    low: 'sad',
    down: 'sad',
    depressed: 'sad',
    hopeless: 'sad',
    // conversation
    relief: 'relieved',
    reassured: 'relieved',
    comforted: 'relieved',
    calm: 'neutral',
    relaxed: 'neutral',
    shy: 'embarrassed',
    awkward: 'embarrassed',
    ashamed: 'embarrassed',
    defensive: 'guarded',
    reluctant: 'guarded',
    evasive: 'guarded',
    hesitant: 'guarded',
    puzzled: 'confused',
    unsure: 'confused',
    uncertain: 'confused',
    mad: 'angry',
    frustrated: 'angry',
    irritated: 'angry',
    annoyed: 'angry',
    suprised: 'surprised',
    shocked: 'surprised',
    joyful: 'happy'
}

// When a phrase mentions several moods ("anxious and in pain"), the more clinically
// significant one wins, not whichever word comes first.
const PRIORITY: ExpressionName[] = [
    'pain',
    'distressed',
    'breathless',
    'nauseous',
    'fear',
    'worried',
    'angry',
    'sad',
    'embarrassed',
    'guarded',
    'confused',
    'tired',
    'relieved',
    'surprised',
    'disgust',
    'happy',
    'neutral'
]

/** What the patient looks like when the backend doesn't say (or sends "default"). */
export const DEFAULT_EXPRESSION: ExpressionName = 'worried'

/**
 * The backend can describe the patient's mood in several fields. Use the first one that
 * says something: `emotion`, then `avatar_instructions`, then `state.mood`.
 * Placeholder values like "default" are skipped.
 */
export function pickAvatarMood(msg: {
    emotion?: unknown
    avatar_instructions?: unknown
    state?: { mood?: unknown } | null
}): string {
    const candidates = [msg.emotion, msg.avatar_instructions, msg.state?.mood]
    for (const c of candidates) {
        if (typeof c !== 'string') continue
        const text = c.trim().toLowerCase()
        if (text && text !== 'default' && text !== 'none') return text
    }
    return DEFAULT_EXPRESSION
}

export function resolveExpression(raw: string | undefined | null): ExpressionName {
    const text = (raw ?? '').toLowerCase().trim()
    if (text in EXPRESSIONS) return text as ExpressionName
    if (text in EXPRESSION_ALIASES) return EXPRESSION_ALIASES[text]
    const found = new Set<ExpressionName>()
    for (const word of text.split(/[^a-z]+/)) {
        if (word in EXPRESSIONS) found.add(word as ExpressionName)
        else if (word in EXPRESSION_ALIASES) found.add(EXPRESSION_ALIASES[word])
    }
    return PRIORITY.find((m) => found.has(m)) ?? DEFAULT_EXPRESSION
}

// How fast each morph moves toward its target (higher = snappier)
const RATE_MOUTH = 60 // the lip-sync track is already smooth, so follow it almost directly
const RATE_BLINK = 35
const RATE_EXPRESSION = 5
const RATE_GAZE = 12

const MOUTH_MORPHS = new Set([
    'Jaw_Open',
    'V_Open',
    'V_Lip_Open',
    'V_Tight_O',
    'V_Tight',
    'V_Wide',
    'V_Explosive',
    'V_Dental_Lip',
    'V_Affricate',
    'V_Tongue_Out',
    'V_Tongue_up'
])

const GAZE_DIRECTIONS = [
    ['Eye_L_Look_L', 'Eye_R_Look_L'],
    ['Eye_L_Look_R', 'Eye_R_Look_R'],
    ['Eye_L_Look_Up', 'Eye_R_Look_Up'],
    ['Eye_L_Look_Down', 'Eye_R_Look_Down']
]

const rateFor = (name: string) => {
    if (MOUTH_MORPHS.has(name)) return RATE_MOUTH
    if (name.startsWith('Eye_Blink')) return RATE_BLINK
    if (name.startsWith('Eye_') && name.includes('Look')) return RATE_GAZE
    return RATE_EXPRESSION
}

export interface FaceState {
    /** smoothed speech loudness 0..1 (0 when silent) — the body uses this to time its gestures */
    speechLevel: number
    /** how far the jaw is open 0..1; the body hook moves the jaw and tongue bones with it */
    jaw: number
}

/**
 * Drives every facial morph of the avatar from one place: expression, lip sync, blinking
 * and eye movement. Lip sync reads the real TTS audio; when no audio analyser is
 * available (LiveKit mode) it falls back to a synthetic talking motion while `isSpeaking`.
 */
export function useFaceAnimation(root: React.RefObject<THREE.Object3D | null>, isSpeaking: boolean, expression: string) {
    const state = useRef<FaceState>({ speechLevel: 0, jaw: 0 })
    const mouth = useRef<Record<string, number>>({})
    const speakingRef = useRef(isSpeaking)
    const expressionRef = useRef<ExpressionName>(resolveExpression(expression))

    useEffect(() => {
        speakingRef.current = isSpeaking
    }, [isSpeaking])
    useEffect(() => {
        expressionRef.current = resolveExpression(expression)
    }, [expression])

    // Every skinned mesh that has morph targets (face, eyes, teeth, tongue, lashes, brows...)
    const meshes = useRef<THREE.SkinnedMesh[]>([])
    const current = useRef<MorphWeights>({})
    const timers = useRef({ blink: 2, nextBlink: 3, gaze: 1, blinkValue: 0, talk: 0 })
    const gaze = useRef<string[] | null>(null)

    useEffect(() => {
        const list: THREE.SkinnedMesh[] = []
        root.current?.traverse((child) => {
            const mesh = child as THREE.SkinnedMesh
            if (mesh.isSkinnedMesh && mesh.morphTargetDictionary && mesh.morphTargetInfluences) list.push(mesh)
        })
        meshes.current = list
        current.current = {}
    }, [root])

    useFrame((_, rawDelta) => {
        const list = meshes.current
        if (list.length === 0) return
        const dt = Math.min(rawDelta, 0.1)
        const t = timers.current
        const speaking = speakingRef.current
        const mood = EXPRESSIONS[expressionRef.current]

        // ---------- Lip sync ----------
        const target: MorphWeights = {}
        const speech = getActiveSpeech()
        let level = 0
        let jaw = 0

        if (speech) {
            // Mouth shapes timed from the reply text and matched to the audio (see lipsyncTrack.ts)
            const at = speech.clock()
            if (at >= 0) {
                const shapes = sample(speech.track, at, mouth.current)
                for (const name in shapes) if (name !== 'jaw') target[name] = shapes[name]
                jaw = shapes.jaw
                const env = speech.track.env
                level = env ? env[Math.min(env.length - 1, Math.round(at * 100))] || 0 : 0.5
            }
        } else if (speaking) {
            // No audio track (LiveKit mode): cycle through mouth shapes at a speech-like rhythm
            t.talk += dt
            const syllable = Math.abs(Math.sin(t.talk * 9)) * (0.6 + 0.4 * Math.sin(t.talk * 2.3))
            level = 0.4 + 0.3 * syllable
            const shape = Math.floor(t.talk * 4.5) % 3
            jaw = syllable * 0.5
            target.V_Open = shape === 0 ? syllable * 0.9 : 0
            target.V_Tight_O = shape === 1 ? syllable * 0.7 : 0
            target.V_Wide = shape === 2 ? syllable * 0.7 : 0
        }
        target.Jaw_Open = jaw
        state.current.jaw = jaw
        state.current.speechLevel = THREE.MathUtils.lerp(state.current.speechLevel, level, 1 - Math.exp(-10 * dt))

        // ---------- Expression ----------
        // Mouth-area expression is toned down while talking so it doesn't fight the lip sync
        const speakingDamp = speaking ? 0.35 : 1
        for (const [name, weight] of Object.entries(mood.face)) {
            const isMouthArea = name.startsWith('Mouth_') || name === 'Jaw_Open'
            target[name] = Math.min(1, (target[name] ?? 0) + weight * (isMouthArea ? speakingDamp : 1))
        }

        // ---------- Blinking ----------
        t.blink += dt
        if (t.blink >= t.nextBlink) {
            t.blink = 0
            t.nextBlink = 2.5 + Math.random() * 3.5
            t.blinkValue = 1
        }
        t.blinkValue = Math.max(0, t.blinkValue - dt * 6)
        const blink = Math.sin(t.blinkValue * Math.PI) // 0 -> 1 -> 0 over one blink
        const baseBlink = target.Eye_Blink_L ?? 0
        target.Eye_Blink_L = Math.max(baseBlink, blink)
        target.Eye_Blink_R = Math.max(target.Eye_Blink_R ?? 0, blink)

        // ---------- Eye movement ----------
        t.gaze -= dt
        if (t.gaze <= 0) {
            // While talking, mostly keep eye contact and only glance away now and then
            const glanceAway = Math.random() < (speaking ? 0.35 : 0.6)
            gaze.current = glanceAway ? GAZE_DIRECTIONS[Math.floor(Math.random() * GAZE_DIRECTIONS.length)] : null
            t.gaze = 1.2 + Math.random() * 2.5
        }
        for (const dir of GAZE_DIRECTIONS) {
            for (const name of dir) target[name] = gaze.current?.includes(name) ? 0.35 : 0
        }

        // ---------- Apply ----------
        const cur = current.current
        for (const name of Object.keys(cur)) if (!(name in target)) target[name] = 0
        for (const [name, goal] of Object.entries(target)) {
            const from = cur[name] ?? 0
            cur[name] = from + (goal - from) * (1 - Math.exp(-rateFor(name) * dt))
        }
        for (const mesh of list) {
            const dict = mesh.morphTargetDictionary!
            const influences = mesh.morphTargetInfluences!
            for (const name in cur) {
                const index = dict[name]
                if (index !== undefined) influences[index] = cur[name]
            }
        }
    })

    return state
}
