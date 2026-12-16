// Shares the assistant's current speech with the 3D avatar so the mouth can follow it.
// The session context calls setSpeechText() when the reply text arrives and
// startSpeech() / endSpeech() around each TTS audio chunk; the avatar only reads.

import { buildTrack, envelope, type Track } from './lipsyncTrack'

export interface ActiveSpeech {
    track: Track
    /** seconds since the audio actually started playing */
    clock: () => number
}

const CHARS_PER_SECOND = 14 // typical TTS pace, used to guess how much text a chunk covers

let active: ActiveSpeech | null = null
let sentences: string[] = []

/** The text of the reply that is about to be spoken. */
export function setSpeechText(text: string) {
    sentences = (text.match(/[^.!?]+[.!?]*/g) ?? []).map((s) => s.trim()).filter(Boolean)
}

/**
 * Called when a TTS chunk starts playing. A chunk may hold one sentence or the whole
 * reply, so we hand it as many sentences as fit its length.
 */
export function startSpeech(samples: Float32Array, sampleRate: number, clock: () => number) {
    const duration = samples.length / sampleRate
    let text = ''
    while (sentences.length && text.length / CHARS_PER_SECOND < duration * 0.9) {
        text += ' ' + sentences.shift()
    }
    // No text (or the audio arrived first): keep the mouth moving with generic syllables
    if (!text.trim()) text = 'ba de mo li '.repeat(Math.ceil(duration * 4))
    active = { track: buildTrack(text, envelope(samples, sampleRate)), clock }
}

export function endSpeech() {
    active = null
}

export function getActiveSpeech(): ActiveSpeech | null {
    return active
}
