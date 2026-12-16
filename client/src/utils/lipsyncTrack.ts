// Turns text plus (optionally) audio into a timed track of mouth shapes.
// Ported from the reference patient demo (lipsync.js); morph names are those of patient.glb.

/** Shape weights per mouth shape, plus how far the jaw opens (`jaw`). */
const V: Record<string, Record<string, number>> = {
    open: { V_Open: 0.35, V_Lip_Open: 0.2, jaw: 0.42 },
    eh: { V_Wide: 0.4, V_Lip_Open: 0.4, jaw: 0.3 },
    ih: { V_Wide: 0.5, V_Lip_Open: 0.45, jaw: 0.16 },
    ee: { V_Wide: 0.85, V_Lip_Open: 0.35, jaw: 0.1 },
    oh: { V_Tight_O: 0.8, jaw: 0.32 },
    oo: { V_Tight: 0.85, jaw: 0.12 },
    er: { V_Tight: 0.4, V_Lip_Open: 0.4, jaw: 0.16 },
    mbp: { V_Explosive: 1, jaw: 0 },
    fv: { V_Dental_Lip: 1, jaw: 0.05 },
    ch: { V_Affricate: 0.9, jaw: 0.08 },
    th: { V_Tongue_Out: 0.2, V_Lip_Open: 0.4, jaw: 0.16 },
    tdn: { V_Lip_Open: 0.45, V_Tongue_up: 0.6, jaw: 0.12 },
    sz: { V_Lip_Open: 0.5, V_Wide: 0.3, jaw: 0.04 },
    kg: { V_Lip_Open: 0.4, jaw: 0.18 },
    w: { V_Tight: 0.95, jaw: 0.06 }
}

// [letters, mouth shape, relative length]; first match wins, so longer spellings come first
const RULES: [string, string, number?][] = [
    ['tion', 'ch', 1.4], ['igh', 'open', 1.2], ['eigh', 'eh', 1.2], ['ough', 'oh', 1.2], ['augh', 'oh', 1.2],
    ['tch', 'ch'], ['sch', 'sz'], ['ch', 'ch'], ['sh', 'ch'], ['th', 'th', 0.8], ['ph', 'fv'], ['wh', 'w', 0.8],
    ['ck', 'kg'], ['ng', 'kg'], ['qu', 'w'],
    ['ee', 'ee', 1.3], ['ea', 'ee', 1.3], ['ie', 'ee', 1.2], ['oo', 'oo', 1.3], ['ou', 'open', 1.3],
    ['ow', 'oh', 1.3], ['oa', 'oh', 1.3], ['oi', 'oh', 1.3], ['oy', 'oh', 1.3], ['ai', 'eh', 1.3],
    ['ay', 'eh', 1.3], ['ei', 'eh', 1.3], ['ey', 'ee', 1.2], ['au', 'oh', 1.3], ['aw', 'oh', 1.3],
    ['ar', 'open', 1.2], ['er', 'er', 1.2], ['ir', 'er', 1.2], ['ur', 'er', 1.2], ['or', 'oh', 1.2],
    ['a', 'open'], ['e', 'eh'], ['i', 'ih'], ['o', 'oh'], ['u', 'open', 0.8], ['y', 'ee', 0.8],
    ['b', 'mbp', 0.75], ['m', 'mbp', 0.8], ['p', 'mbp', 0.75], ['f', 'fv', 0.8], ['v', 'fv', 0.7],
    ['j', 'ch', 0.8], ['t', 'tdn', 0.55], ['d', 'tdn', 0.55], ['n', 'tdn', 0.6], ['l', 'tdn', 0.65],
    ['s', 'sz', 0.75], ['z', 'sz', 0.7], ['c', 'kg', 0.6], ['k', 'kg', 0.6], ['g', 'kg', 0.6],
    ['x', 'sz', 0.9], ['r', 'er', 0.6], ['w', 'w', 0.7], ['h', 'kg', 0.35], ['q', 'kg', 0.5]
]

export interface Viseme {
    v: string | null
    w: number
    char: number
}
export interface Key {
    t: number
    d: number
    v: string
    char: number
}
export interface Track {
    keys: Key[]
    duration: number
    /** loudness 0..1, 100 samples a second; null when built without audio */
    env: Float32Array | null
}

export function visemes(text: string): Viseme[] {
    const out: Viseme[] = []
    const s = text.toLowerCase()
    for (let i = 0; i < s.length; ) {
        const c = s[i]
        if (/[.,!?;:]/.test(c)) {
            out.push({ v: null, w: 0, char: i++ })
            continue
        }
        if (!/[a-z]/.test(c)) {
            if (/\d/.test(c)) out.push({ v: 'eh', w: 1.5, char: i })
            i++
            continue
        }
        // silent final e
        if (c === 'e' && !/[a-z]/.test(s[i + 1] || ' ') && /[a-z]{2}$/.test(s.slice(0, i))) {
            i++
            continue
        }
        // double consonant
        if (c === s[i + 1] && !/[eo]/.test(c)) {
            i++
            continue
        }
        const r = RULES.find(([k]) => s.startsWith(k, i))!
        out.push({ v: r[1], w: r[2] || 1, char: i })
        i += r[0].length
    }
    return out
}

/** Loudness of the audio, 100 times a second, scaled 0 to 1. */
export function envelope(samples: Float32Array, rate: number): Float32Array {
    const hop = Math.round(rate / 100)
    const env = new Float32Array(Math.ceil(samples.length / hop))
    let max = 1e-6
    for (let i = 0; i < env.length; i++) {
        let e = 0
        const a = i * hop
        const b = Math.min(samples.length, a + hop * 2)
        for (let k = a; k < b; k++) e += samples[k] ** 2
        env[i] = Math.sqrt(e / Math.max(1, b - a))
        max = Math.max(max, env[i])
    }
    for (let i = 0; i < env.length; i++) env[i] = Math.min(1, env[i] / (max * 0.55))
    return env
}

/** With audio, shapes are spread over the voiced parts only, so the mouth rests in pauses. */
export function buildTrack(text: string, env: Float32Array | null): Track {
    const list = visemes(text)
    const keys: Key[] = []

    if (!env) {
        let t = 0.05
        for (const x of list) {
            const d = x.v ? x.w * 0.078 : 0.28
            if (x.v) keys.push({ t, d, v: x.v, char: x.char })
            t += d
        }
        return { keys, duration: t + 0.2, env: null }
    }

    // Split speech at real pauses, and text at punctuation, then match the two.
    const runs: [number, number][] = []
    let s = -1
    let quiet = 0
    for (let i = 0; i <= env.length; i++) {
        const loud = i < env.length && env[i] > 0.06
        if (loud) {
            if (s < 0) s = i
            quiet = 0
        } else if (s >= 0 && (++quiet > 14 || i === env.length)) {
            runs.push([s, i - quiet + 1])
            s = -1
            quiet = 0
        }
    }
    const phrases: Viseme[][] = [[]]
    for (const x of list) {
        if (x.v) phrases[phrases.length - 1].push(x)
        else if (phrases[phrases.length - 1].length) phrases.push([])
    }
    if (!phrases[phrases.length - 1].length) phrases.pop()

    const place = (items: Viseme[], rs: [number, number][]) => {
        const total = items.reduce((a, x) => a + x.w, 0) || 1
        const len = rs.reduce((a, r) => a + r[1] - r[0], 0)
        const at = (p: number) => {
            for (const r of rs) {
                const n = r[1] - r[0]
                if (p <= n) return r[0] + p
                p -= n
            }
            return rs[rs.length - 1][1]
        }
        let acc = 0
        for (const x of items) {
            const a = at((acc / total) * len)
            acc += x.w
            const b = at((acc / total) * len)
            keys.push({ t: a / 100, d: Math.min(0.22, Math.max(0.03, (b - a) / 100)), v: x.v!, char: x.char })
        }
    }
    if (runs.length) {
        if (phrases.length === runs.length) phrases.forEach((p, i) => place(p, [runs[i]]))
        else place(phrases.flat(), runs)
    }
    return { keys, duration: env.length / 100, env }
}

/** Mouth shape weights at time t (seconds from the start of the audio). Writes into `out`. */
export function sample(track: Track, t: number, out: Record<string, number> = {}) {
    for (const k in out) out[k] = 0
    out.jaw = 0
    for (const k of track.keys) {
        if (k.t > t + 0.15) break
        const half = k.d * 0.5 + 0.05
        const x = Math.abs(t - (k.t + k.d * 0.5) + 0.015) / half
        if (x >= 1) continue
        const w = 0.5 + 0.5 * Math.cos(Math.PI * x)
        for (const n in V[k.v]) out[n] = Math.min(1, (out[n] || 0) + V[k.v][n] * w)
    }
    // lips pressed together: the jaw and open shapes close
    if ((out.V_Explosive || 0) > 0.4) {
        const c = 1 - out.V_Explosive
        out.jaw *= c
        out.V_Open = (out.V_Open || 0) * c
        out.V_Lip_Open = (out.V_Lip_Open || 0) * c
    }
    if (track.env) {
        const e = track.env[Math.min(track.env.length - 1, Math.max(0, Math.round(t * 100)))] || 0
        out.jaw *= 0.4 + 0.5 * e
    }
    return out
}
