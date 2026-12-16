export type MedicationForm = {
    name: string
    dosage: string
    route: string
    frequency: string
    indication: string
}

export type ScenarioDataForm = {
    patient_identity: Record<string, string>
    medical_history: { diagnosed_conditions: string[]; allergies_status: string }
    medications: MedicationForm[]
    presenting_complaint: string
    physical_exam_findings: string[]
    history_of_present_illness: Record<string, string>
    surgical_history: string
    recent_health_events: string
    social_history: string[]
    obstetric_gynecologic_history: string
    contraception: string
    sexual_health: string
    concerns: string
    diet: string
    exercise: string
    stress: string
    sleep: string
    activities_of_daily_living: string
    psychological_state: string
    behavior_observation: string
    speech_style: string
}

export type ScenarioField = {
    /** formik / object path inside ScenarioDataForm */
    path: string
    label: string
    /** textarea instead of single line input */
    multiline?: boolean
    /** half-width input when true */
    short?: boolean
    /** editable list of single-line items */
    list?: boolean
}

export type ScenarioSection = {
    id: string
    title: string
    fields: ScenarioField[]
    /** special section rendered as a repeatable list */
    medications?: boolean
    /** always visible, not a collapsible card */
    flat?: boolean
}

export const SCENARIO_SECTIONS: ScenarioSection[] = [
    {
        id: 'patient_identity',
        title: 'Patient Identity',
        fields: [
            { path: 'patient_identity.title', label: 'Title', short: true },
            { path: 'patient_identity.full_name', label: 'Full name', short: true },
            { path: 'patient_identity.age', label: 'Age', short: true },
            { path: 'patient_identity.date_of_birth', label: 'Date of birth', short: true },
            { path: 'patient_identity.gender', label: 'Gender', short: true },
            { path: 'patient_identity.height_cm', label: 'Height (cm)', short: true },
            { path: 'patient_identity.weight_kg', label: 'Weight (kg)', short: true },
            { path: 'patient_identity.marital_status', label: 'Marital status', short: true }
        ]
    },
    {
        id: 'medical_history',
        title: 'Medical History',
        fields: [
            { path: 'medical_history.diagnosed_conditions', label: 'Diagnosed conditions', list: true },
            { path: 'medical_history.allergies_status', label: 'Allergies' }
        ]
    },
    { id: 'medications', title: 'Current Medications', fields: [], medications: true },
    {
        id: 'presenting_complaint',
        title: 'Presenting Complaint & Exam',
        fields: [
            { path: 'presenting_complaint', label: 'Presenting complaint', multiline: true },
            { path: 'physical_exam_findings', label: 'Physical exam findings', list: true }
        ]
    },
    {
        id: 'history_of_present_illness',
        title: 'History of Present Illness',
        fields: [
            { path: 'history_of_present_illness.onset', label: 'Onset', short: true },
            { path: 'history_of_present_illness.location', label: 'Location', short: true },
            { path: 'history_of_present_illness.duration', label: 'Duration', short: true },
            { path: 'history_of_present_illness.character', label: 'Character', short: true },
            { path: 'history_of_present_illness.aggravating_factors', label: 'Aggravating factors', short: true },
            { path: 'history_of_present_illness.relieving_factors', label: 'Relieving factors', short: true },
            { path: 'history_of_present_illness.timing', label: 'Timing', short: true },
            { path: 'history_of_present_illness.severity', label: 'Severity', short: true },
            { path: 'history_of_present_illness.impact_on_daily_life', label: 'Impact on daily life', multiline: true }
        ]
    },
    {
        id: 'past_history',
        title: 'Surgical & Recent History',
        fields: [
            { path: 'surgical_history', label: 'Surgical history', multiline: true },
            { path: 'recent_health_events', label: 'Recent health events', multiline: true }
        ]
    },
    {
        id: 'social_history',
        title: 'Social History',
        fields: [{ path: 'social_history', label: 'Social history', list: true }]
    },
    {
        id: 'sexual_reproductive',
        title: 'Obstetric, Gynecologic & Sexual Health',
        fields: [
            { path: 'obstetric_gynecologic_history', label: 'Obstetric gynecologic history', multiline: true },
            { path: 'contraception', label: 'Contraception', multiline: true },
            { path: 'sexual_health', label: 'Sexual health', multiline: true },
            { path: 'concerns', label: 'Concerns', multiline: true }
        ]
    },
    {
        id: 'lifestyle',
        title: 'Lifestyle',
        fields: [
            { path: 'diet', label: 'Diet', multiline: true },
            { path: 'exercise', label: 'Exercise', multiline: true },
            { path: 'stress', label: 'Stress', multiline: true },
            { path: 'sleep', label: 'Sleep', multiline: true },
            { path: 'activities_of_daily_living', label: 'Activities of daily living', multiline: true }
        ]
    },
    {
        id: 'mental_behavior',
        title: 'Psychological State & Behavior',
        fields: [
            { path: 'psychological_state', label: 'Psychological state', multiline: true },
            { path: 'behavior_observation', label: 'Behavior observation', multiline: true },
            { path: 'speech_style', label: 'Speech style', multiline: true }
        ]
    }
]

const str = (v: unknown): string => (v === null || v === undefined ? '' : Array.isArray(v) ? v.join('\n') : String(v))

const pick = (obj: any, keys: string[]): Record<string, string> =>
    Object.fromEntries(keys.map((k) => [k, str(obj?.[k])]))

/** Accept an array, a newline separated string, or an object of key -> text, and return a list of items. */
const toList = (v: unknown): string[] => {
    if (v === null || v === undefined) return []
    const items = Array.isArray(v)
        ? v
        : typeof v === 'object'
          ? Object.values(v as Record<string, unknown>)
          : String(v).split('\n')
    return items.map(str).map((x) => x.trim()).filter(Boolean)
}

/** Convert the raw `scenario_data` from /document/extract into string-only form values. */
export function toScenarioDataForm(raw: any = {}): ScenarioDataForm {
    const s = (k: string) => str(raw?.[k])
    return {
        patient_identity: pick(raw?.patient_identity, [
            'title',
            'full_name',
            'age',
            'date_of_birth',
            'gender',
            'height_cm',
            'weight_kg',
            'marital_status'
        ]),
        medical_history: {
            diagnosed_conditions: toList(raw?.medical_history?.diagnosed_conditions),
            allergies_status: str(raw?.medical_history?.allergies?.status)
        },
        medications: (raw?.medications ?? []).map((m: any) => ({
            name: str(m?.name),
            dosage: str(m?.dosage),
            route: str(m?.route),
            frequency: str(m?.frequency),
            indication: str(m?.indication)
        })),
        presenting_complaint: s('presenting_complaint'),
        physical_exam_findings: toList(raw?.physical_exam_findings),
        history_of_present_illness: pick(raw?.history_of_present_illness, [
            'onset',
            'location',
            'duration',
            'character',
            'aggravating_factors',
            'relieving_factors',
            'timing',
            'severity',
            'impact_on_daily_life'
        ]),
        surgical_history: s('surgical_history'),
        recent_health_events: s('recent_health_events'),
        social_history: toList(raw?.social_history),
        obstetric_gynecologic_history: s('obstetric_gynecologic_history'),
        contraception: s('contraception'),
        sexual_health: s('sexual_health'),
        concerns: s('concerns'),
        diet: s('diet') || s('diet_details'),
        exercise: s('exercise'),
        stress: s('stress'),
        sleep: s('sleep'),
        activities_of_daily_living: s('activities_of_daily_living'),
        psychological_state: s('psychological_state') || s('mental_status') || s('mental_health'),
        behavior_observation: s('behavior_observation') || s('behavioral_observations'),
        speech_style: s('speech_style')
    }
}

const nullable = (v: string): string | null => (v.trim() ? v.trim() : null)
const numeric = (v: string): number | string | null => {
    const t = v.trim()
    if (!t) return null
    return Number.isFinite(Number(t)) ? Number(t) : t
}
const compact = (list: string[]): string[] => list.map((x) => x.trim()).filter(Boolean)

/** Turn the edited form values back into the structured `scenario_data` object the backend expects. */
export function scenarioDataToPayload(data: ScenarioDataForm): Record<string, unknown> {
    const id = data.patient_identity
    const hpi = data.history_of_present_illness

    const payload: Record<string, unknown> = {
        patient_identity: {
            title: nullable(id.title ?? ''),
            full_name: nullable(id.full_name ?? ''),
            age: numeric(id.age ?? ''),
            date_of_birth: nullable(id.date_of_birth ?? ''),
            gender: nullable(id.gender ?? ''),
            height_cm: numeric(id.height_cm ?? ''),
            weight_kg: numeric(id.weight_kg ?? ''),
            marital_status: nullable(id.marital_status ?? '')
        },
        medical_history: {
            diagnosed_conditions: compact(data.medical_history.diagnosed_conditions),
            allergies: { status: nullable(data.medical_history.allergies_status) }
        },
        medications: data.medications
            .filter((m) => m.name.trim())
            .map((m) => ({
                name: m.name.trim(),
                dosage: nullable(m.dosage),
                route: nullable(m.route),
                frequency: nullable(m.frequency),
                indication: nullable(m.indication)
            })),
        physical_exam_findings: compact(data.physical_exam_findings),
        history_of_present_illness: Object.fromEntries(Object.entries(hpi).map(([k, v]) => [k, nullable(v)])),
        social_history: compact(data.social_history)
    }

    // plain text fields: only send the ones that have content
    const textKeys = [
        'presenting_complaint',
        'surgical_history',
        'recent_health_events',
        'obstetric_gynecologic_history',
        'contraception',
        'sexual_health',
        'concerns',
        'diet',
        'exercise',
        'stress',
        'sleep',
        'activities_of_daily_living',
        'psychological_state',
        'behavior_observation',
        'speech_style'
    ] as const
    for (const k of textKeys) {
        const v = data[k].trim()
        if (v) payload[k] = v
    }

    return payload
}

export type ParsedLine = { depth: number; label?: string; text: string }
export type ParsedBlock = { title: string; lines: ParsedLine[] }

/**
 * Split stored `scenario_text` into blocks. A block starts at an unindented line ending in ":" ("Medical History:")
 * and holds the bullet lines under it ("- Label: value", "  - nested"). Returns [] if no block is found.
 */
export function parseScenarioText(text: string | undefined): ParsedBlock[] {
    const blocks: ParsedBlock[] = []
    for (const raw of (text ?? '').split('\n')) {
        if (!raw.trim()) continue
        const heading = raw.match(/^([^\s-][^:]*):\s*$/)
        if (heading) {
            blocks.push({ title: heading[1].trim(), lines: [] })
            continue
        }
        const current = blocks[blocks.length - 1]
        if (!current) continue
        const depth = Math.floor((raw.match(/^\s*/)?.[0].length ?? 0) / 2)
        const body = raw.replace(/^\s*-\s*/, '').trim()
        const kv = body.match(/^([^:]{1,60}):\s+(.+)$/)
        current.lines.push(kv ? { depth, label: kv[1], text: kv[2] } : { depth, text: body.replace(/:$/, '') })
    }
    return blocks.filter((b) => b.lines.length > 0)
}

export type RawBlock = { title: string; body: string }

/** Split `scenario_text` into editable blocks, keeping each block's body exactly as stored. */
export function splitScenarioBlocks(text: string | undefined): RawBlock[] {
    const blocks: RawBlock[] = []
    let preface: string[] = []
    for (const raw of (text ?? '').split('\n')) {
        const heading = raw.match(/^([^\s-][^:]*):\s*$/)
        if (heading) {
            blocks.push({ title: heading[1].trim(), body: '' })
        } else if (blocks.length) {
            const last = blocks[blocks.length - 1]
            last.body = last.body ? `${last.body}\n${raw}` : raw
        } else {
            preface.push(raw)
        }
    }
    // text before the first heading is kept as its own block so nothing is lost
    if (preface.some((l) => l.trim())) blocks.unshift({ title: 'Notes', body: preface.join('\n').trim() })
    return blocks.map((b) => ({ ...b, body: b.body.replace(/\n+$/, '').replace(/^\n+/, '') }))
}

export const joinScenarioBlocks = (blocks: RawBlock[]): string =>
    blocks
        .filter((b) => b.body.trim())
        .map((b) => `${b.title}:\n${b.body.trim()}`)
        .join('\n\n')

/** Main line for scenario cards: `scenario_data.presenting_complaint`, else the "Presenting complaint" block of the stored text. */
export function getPresentingComplaint(item: any): string {
    const fromData = item?.scenario_data?.presenting_complaint
    if (typeof fromData === 'string' && fromData.trim()) return fromData.trim()

    const text: string = item?.scenario_text ?? item?.scenario ?? ''
    const block = splitScenarioBlocks(text).find((b) => /^presenting complaint/i.test(b.title))
    return (
        block?.body
            .split('\n')
            .map((l) => l.replace(/^\s*-\s*/, '').trim())
            .filter(Boolean)
            .join(' ') ?? ''
    )
}

const getPathValue = (obj: any, path: string): any => path.split('.').reduce((o, k) => o?.[k], obj)

/** Read-only blocks for the details page, built from the stored `scenario_data`. */
export function scenarioDataToBlocks(raw: any): ParsedBlock[] {
    const data = toScenarioDataForm(raw)
    const blocks: ParsedBlock[] = []

    for (const section of SCENARIO_SECTIONS) {
        const lines: ParsedLine[] = []

        if (section.medications) {
            for (const m of data.medications) {
                if (!m.name.trim()) continue
                lines.push({ depth: 0, text: m.name })
                const details: [string, string][] = [
                    ['Dosage', m.dosage],
                    ['Route', m.route],
                    ['Frequency', m.frequency],
                    ['Indication', m.indication]
                ]
                for (const [label, value] of details) {
                    if (value.trim()) lines.push({ depth: 1, label, text: value })
                }
            }
        }

        for (const f of section.fields) {
            const value = getPathValue(data, f.path)
            if (f.list) {
                const items = (value as string[]).filter((x) => x.trim())
                if (!items.length) continue
                lines.push({ depth: 0, label: f.label, text: '' })
                items.forEach((item) => lines.push({ depth: 1, text: item }))
            } else if (String(value ?? '').trim()) {
                lines.push({ depth: 0, label: f.label, text: String(value).trim() })
            }
        }

        if (lines.length) blocks.push({ title: section.title, lines })
    }
    return blocks
}
