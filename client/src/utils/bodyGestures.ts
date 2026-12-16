import { useFrame } from '@react-three/fiber'
import { useEffect, useRef } from 'react'
import * as THREE from 'three'
import { EXPRESSIONS, resolveExpression, type FaceState } from './lipsyncAndExpression'

// patient.glb has no animation clips, so the body is driven procedurally by rotating the
// Character Creator skeleton: idle breathing and sway, head movement while talking, and
// hand gestures that fire every couple of seconds during speech.
//
// Every rotation is expressed in WORLD axes (x = person's left-right, y = up, z = forward)
// and converted to each bone's local space, so we don't depend on CC4's bone axes.
//
// If a pose looks off in the browser, the numbers to tune are ARM_DROP and GESTURES below.

/**
 * How far the arms are lowered from the A-pose of the file (radians). The file has the arms
 * 30° below horizontal; this plus SHOULDER_DROP (~1.1 rad, ~63°) makes them hang straight down.
 * Lower this if the arms clip into the body.
 */
const ARM_DROP = 0.9
/** Collarbone tilt; 0 = off. Tilting them down (0.3) made the shoulders look worse, so it is disabled. */
const SHOULDER_DROP = 0.1
/** Slight natural bend of the elbows at rest. */
const REST_ELBOW = 0.1

// ----- pose parameters -------------------------------------------------------
// Everything animated is a named number; gestures just set some of them.
// For arms, L/R refer to the character's left/right (L is on +x in this file).
//   abd   = arm raised sideways      fwd  = arm swung forward
//   flex  = elbow bent (hand up)     wrist = hand waggle
type PoseKey =
    | 'L.abd'
    | 'L.fwd'
    | 'L.flex'
    | 'L.wrist'
    | 'R.abd'
    | 'R.fwd'
    | 'R.flex'
    | 'R.wrist'
    | 'shrug'
    | 'headPitch'
    | 'headYaw'
    | 'headRoll'
    | 'spineYaw'
type Pose = Partial<Record<PoseKey, number>>

interface Gesture {
    name: string
    duration: number
    pose: Pose
    /** Small repeating motion on the elbows/wrists while the gesture is held (beats emphasis) */
    beat?: number
    /** Which moods use this gesture; default is all */
    moods?: string[]
}

const GESTURES: Gesture[] = [
    {
        name: 'explain-right',
        duration: 2.4,
        pose: { 'R.abd': 0.5, 'R.fwd': 0.5, 'R.flex': 1.0, headYaw: -0.05 },
        beat: 0.12
    },
    {
        name: 'explain-left',
        duration: 2.4,
        pose: { 'L.abd': 0.5, 'L.fwd': 0.5, 'L.flex': 1.0, headYaw: 0.05 },
        beat: 0.12
    },
    {
        name: 'open-hands',
        duration: 2.6,
        pose: {
            'L.abd': 0.4,
            'L.fwd': 0.45,
            'L.flex': 0.95,
            'R.abd': 0.4,
            'R.fwd': 0.45,
            'R.flex': 0.95,
            headPitch: -0.03
        },
        beat: 0.08
    },
    {
        name: 'point-at-chest',
        duration: 2.2,
        pose: { 'R.abd': -0.2, 'R.fwd': 0.7, 'R.flex': 1.9, headPitch: 0.06 },
        beat: 0.05,
        moods: ['pain', 'distressed', 'nauseous', 'breathless', 'worried', 'fear', 'sad', 'tired']
    },
    {
        // right hand resting on the right ribs, e.g. pain on the right side
        name: 'hand-on-side',
        duration: 3,
        pose: { 'R.abd': -0.25, 'R.fwd': 0.45, 'R.flex': 1.5, headPitch: 0.05 },
        moods: []
    },
    {
        name: 'shrug',
        duration: 1.7,
        pose: { shrug: 1, 'L.abd': 0.15, 'R.abd': 0.15, 'L.flex': 0.5, 'R.flex': 0.5, headRoll: 0.07 },
        moods: ['neutral', 'confused', 'tired', 'sad', 'embarrassed', 'guarded']
    },
    {
        name: 'small-beat',
        duration: 1.3,
        pose: { 'L.flex': 0.35, 'R.flex': 0.35, 'L.fwd': 0.1, 'R.fwd': 0.1 },
        beat: 0.07
    }
]

// Names the backend uses for `gesture`, mapped to the gestures above
const GESTURE_ALIASES: Record<string, string> = {
    explain: 'explain-right',
    open: 'open-hands',
    chest: 'point-at-chest',
    side: 'hand-on-side'
}

const smoothstep =(a: number, b: number, x: number) => {
    const t = Math.min(1, Math.max(0, (x - a) / (b - a)))
    return t * t * (3 - 2 * t)
}
/** rises over the first 25% of the gesture, holds, falls over the last 30% */
const envelope = (p: number) => smoothstep(0, 0.25, p) * (1 - smoothstep(0.7, 1, p))

// ----- skeleton helpers -------------------------------------------------------
const BONE_NAMES = {
    spine01: 'CC_Base_Spine01',
    spine02: 'CC_Base_Spine02',
    neck: 'CC_Base_NeckTwist01',
    head: 'CC_Base_Head',
    jaw: 'CC_Base_JawRoot',
    tongue: 'CC_Base_Tongue01',
    clavL: 'CC_Base_L_Clavicle',
    clavR: 'CC_Base_R_Clavicle',
    armL: 'CC_Base_L_Upperarm',
    armR: 'CC_Base_R_Upperarm',
    foreL: 'CC_Base_L_Forearm',
    foreR: 'CC_Base_R_Forearm',
    handL: 'CC_Base_L_Hand',
    handR: 'CC_Base_R_Hand'
} as const
type BoneKey = keyof typeof BONE_NAMES
interface Bone {
    node: THREE.Object3D
    rest: THREE.Quaternion
}

const _parent = new THREE.Quaternion()
const _local = new THREE.Quaternion()
const _delta = new THREE.Quaternion()
const _euler = new THREE.Euler()

/** Rotates `bone` away from its rest orientation by a rotation given in world axes. */
function rotateWorld(bone: Bone | undefined, rx: number, ry: number, rz: number) {
    if (!bone || !bone.node.parent) return
    bone.node.parent.getWorldQuaternion(_parent)
    _delta.setFromEuler(_euler.set(rx, ry, rz, 'XYZ'))
    // local = parent^-1 * delta * parent * rest
    _local.copy(_parent).invert().multiply(_delta).multiply(_parent).multiply(bone.rest)
    bone.node.quaternion.copy(_local)
}

const RATE_POSE = 7

export function useBodyAnimation(
    root: React.RefObject<THREE.Object3D | null>,
    isSpeaking: boolean,
    expression: string,
    face: React.RefObject<FaceState>,
    /** gesture asked for by the backend with the current reply: '' = pick one for the mood, 'none' = stay still */
    requestedGesture = ''
) {
    const bones = useRef<Partial<Record<BoneKey, Bone>>>({})
    const speakingRef = useRef(isSpeaking)
    const expressionRef = useRef(resolveExpression(expression))
    const clock = useRef(0)
    const pose = useRef<Record<string, number>>({})
    const gesture = useRef<{ def: Gesture; age: number; amp: number } | null>(null)
    const nextGesture = useRef(1)

    // The backend's gesture is played once per reply, then we go back to mood-based gestures
    const requested = useRef('')
    const requestedUsed = useRef(false)
    useEffect(() => {
        requested.current = requestedGesture.trim().toLowerCase()
        requestedUsed.current = false
        nextGesture.current = 0.3 // start soon after the reply begins
    }, [requestedGesture])

    useEffect(() => {
        speakingRef.current = isSpeaking
    }, [isSpeaking])
    useEffect(() => {
        expressionRef.current = resolveExpression(expression)
    }, [expression])

    // Remember each bone's rest orientation once the model is in the scene
    useEffect(() => {
        const found: Partial<Record<BoneKey, Bone>> = {}
        for (const key of Object.keys(BONE_NAMES) as BoneKey[]) {
            const node = root.current?.getObjectByName(BONE_NAMES[key])
            if (node) found[key] = { node, rest: node.quaternion.clone() }
        }
        bones.current = found
        if (!found.head) console.warn('Avatar: skeleton bones not found, body animation disabled')

        // Lower the arms right away, so the file's A-pose is never drawn before the first frame
        root.current?.updateMatrixWorld(true)
        rotateWorld(found.clavL, 0, 0, -SHOULDER_DROP)
        rotateWorld(found.clavR, 0, 0, SHOULDER_DROP)
        rotateWorld(found.armL, 0, 0, -ARM_DROP)
        rotateWorld(found.armR, 0, 0, ARM_DROP)
        rotateWorld(found.foreL, -REST_ELBOW, 0, 0)
        rotateWorld(found.foreR, -REST_ELBOW, 0, 0)

        // Debug: how far below the shoulder the hands hang. A straight arm is ~0.5 m (0.5 = straight down).
        if (found.armL && found.handL) {
            root.current?.updateMatrixWorld(true)
            const shoulder = found.armL.node.getWorldPosition(new THREE.Vector3())
            const hand = found.handL.node.getWorldPosition(new THREE.Vector3())
        }
        return () => {
            // put the skeleton back so a remount starts from the rest pose
            for (const bone of Object.values(found)) bone.node.quaternion.copy(bone.rest)
        }
    }, [root])

    useFrame((_, rawDelta) => {
        const b = bones.current
        if (!b.head) return
        const dt = Math.min(rawDelta, 0.1)
        clock.current += dt
        const t = clock.current
        const speaking = speakingRef.current
        const mood = EXPRESSIONS[expressionRef.current]
        const moodName = expressionRef.current
        const level = face.current?.speechLevel ?? 0
        const talk = speaking ? Math.max(level, 0.25) : 0

        // ---------- pick and run gestures ----------
        nextGesture.current -= dt
        if (!gesture.current && speaking && nextGesture.current <= 0) {
            const wanted = GESTURE_ALIASES[requested.current] ?? requested.current
            let def: Gesture | undefined
            if (wanted === 'none') {
                nextGesture.current = 1 // the backend wants the patient to stay still
            } else if (wanted && !requestedUsed.current) {
                def = GESTURES.find((g) => g.name === wanted)
                requestedUsed.current = true
            }
            if (!def && wanted !== 'none') {
                const options = GESTURES.filter((g) => g.moods?.length !== 0 && (!g.moods || g.moods.includes(moodName)))
                def = options[Math.floor(Math.random() * options.length)]
            }
            if (def) gesture.current = { def, age: 0, amp: mood.energy * (0.8 + Math.random() * 0.4) }
        }

        const target: Record<string, number> = {}
        const g = gesture.current
        if (g) {
            g.age += dt
            const p = g.age / g.def.duration
            const e = envelope(p) * g.amp
            for (const [key, value] of Object.entries(g.def.pose)) target[key] = value * e
            if (g.def.beat) {
                // gentle beat on the elbows and wrists, in time with the speech loudness
                const beat = Math.sin(t * 7) * g.def.beat * envelope(p) * g.amp * (0.4 + level)
                target['L.flex'] = (target['L.flex'] ?? 0) + (g.def.pose['L.flex'] ? beat : 0)
                target['R.flex'] = (target['R.flex'] ?? 0) + (g.def.pose['R.flex'] ? beat : 0)
                target['L.wrist'] = beat * 2
                target['R.wrist'] = beat * 2
            }
            if (p >= 1) {
                gesture.current = null
                nextGesture.current = (1.0 + Math.random() * 2.2) / Math.max(0.4, mood.energy)
            }
        }

        // ---------- continuous head / torso motion ----------
        target.headPitch =
            (target.headPitch ?? 0) +
            mood.headPitch +
            Math.sin(t * 0.5) * 0.01 +
            talk * (Math.sin(t * 2.4) * 0.028 + Math.sin(t * 5.1) * 0.01) // nods in time with speech
        target.headYaw =
            (target.headYaw ?? 0) + Math.sin(t * 0.6) * 0.03 + talk * Math.sin(t * 1.3 + 1) * 0.05
        target.headRoll = (target.headRoll ?? 0) + Math.sin(t * 0.45) * 0.015 + talk * Math.sin(t * 0.9) * 0.02
        target.spineYaw = Math.sin(t * 0.4) * 0.012 + talk * Math.sin(t * 0.8 + 2) * 0.025

        // ---------- smooth every parameter ----------
        const cur = pose.current
        for (const key of Object.keys(cur)) if (!(key in target)) target[key] = 0
        for (const [key, goal] of Object.entries(target)) {
            const from = cur[key] ?? 0
            cur[key] = from + (goal - from) * (1 - Math.exp(-RATE_POSE * dt))
        }
        const v = (key: string) => cur[key] ?? 0

        // ---------- write bones (parents before children) ----------
        // jaw and tongue follow the lip sync (the face morphs move the lips; the bones move teeth and tongue)
        const jaw = face.current?.jaw ?? 0
        rotateWorld(b.jaw, jaw * 0.2, 0, 0)
        rotateWorld(b.tongue, 0.12 + jaw * 0.6, 0, 0)

        const breathe = Math.sin(t * 1.7) * 0.012
        rotateWorld(b.spine01, breathe * 0.5, v('spineYaw') * 0.5, 0)
        rotateWorld(b.spine02, breathe, v('spineYaw'), 0)

        for (const [side, s] of [['L', 1], ['R', -1]] as const) {
            const clav = side === 'L' ? b.clavL : b.clavR
            const arm = side === 'L' ? b.armL : b.armR
            const fore = side === 'L' ? b.foreL : b.foreR
            const hand = side === 'L' ? b.handL : b.handR

            // shoulder lift (shrug) plus a tiny rise and fall with the breath
            rotateWorld(clav, 0, 0, s * (v('shrug') * 0.13 + breathe * 0.4 - SHOULDER_DROP))
            // upper arm: lowered from the A-pose, then raised/swung by the gesture
            // While an arm is gesturing (elbow bent) most of the drop is released, so the hand
            // comes up into view instead of staying low at the hip
            const gesturing = Math.min(1, v(`${side}.flex`) / 0.6)
            const drop = ARM_DROP * (1 - 0.7 * gesturing)
            rotateWorld(arm, -v(`${side}.fwd`), 0, s * (v(`${side}.abd`) - drop))
            // elbow bends forward and up
            rotateWorld(fore, -(REST_ELBOW + v(`${side}.flex`)), 0, 0)
            // wrist
            rotateWorld(hand, 0, s * v(`${side}.wrist`), 0)
        }

        // neck takes part of the head movement so the turn looks natural
        const hp = v('headPitch')
        const hy = v('headYaw')
        const hr = v('headRoll')
        if (b.neck) {
            rotateWorld(b.neck, hp * 0.4, hy * 0.4, hr * 0.4)
            rotateWorld(b.head, hp * 0.6, hy * 0.6, hr * 0.6)
        } else {
            rotateWorld(b.head, hp, hy, hr)
        }
    })
}
