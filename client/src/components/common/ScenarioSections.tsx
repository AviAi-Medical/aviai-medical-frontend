import { Accordion, AccordionDetails, AccordionSummary, Box, Button, Stack, Typography } from '@mui/material'
import ExpandMoreIcon from '@mui/icons-material/ExpandMore'
import { FieldArray, getIn, useFormikContext } from 'formik'
import TextFormInput from './TextFormInput'
import Textarea from './Textarea'
import { SCENARIO_SECTIONS, type MedicationForm } from '../../utils/scenarioData'

const emptyMedication: MedicationForm = { name: '', dosage: '', route: '', frequency: '', indication: '' }

const medicationFields: { key: keyof MedicationForm; label: string }[] = [
    { key: 'name', label: 'Name' },
    { key: 'dosage', label: 'Dosage' },
    { key: 'route', label: 'Route' },
    { key: 'frequency', label: 'Frequency' },
    { key: 'indication', label: 'Indication' }
]

function SectionCard({
    title,
    children,
    defaultExpanded = false,
    flat = false
}: {
    title: string
    children: React.ReactNode
    defaultExpanded?: boolean
    flat?: boolean
}) {
    if (flat) {
        return (
            <Box sx={{ border: '1px solid #C0C8DB', borderRadius: '12px', px: 2, py: 1.5 }}>
                <Typography sx={{ fontWeight: 600, mb: 1 }}>{title}</Typography>
                {children}
            </Box>
        )
    }
    return (
        <Accordion
            defaultExpanded={defaultExpanded}
            disableGutters
            elevation={0}
            sx={{ border: '1px solid #C0C8DB', borderRadius: '12px !important', '&:before': { display: 'none' } }}
        >
            <AccordionSummary expandIcon={<ExpandMoreIcon />}>
                <Typography sx={{ fontWeight: 600 }}>{title}</Typography>
            </AccordionSummary>
            <AccordionDetails>{children}</AccordionDetails>
        </Accordion>
    )
}

function ListField({ label, name, items }: { label: string; name: string; items: string[] }) {
    return (
        <FieldArray name={name}>
            {({ push, remove }) => (
                <Box>
                    <Typography sx={{ fontWeight: 'bold', color: '#29293A' }}>{label}</Typography>
                    {(items ?? []).map((_, i) => (
                        <Stack key={i} direction='row' spacing={1} alignItems='center'>
                            <Box sx={{ flex: 1 }}>
                                <TextFormInput name={`${name}.${i}`} size='small' />
                            </Box>
                            <Button size='small' color='error' onClick={() => remove(i)}>
                                Remove
                            </Button>
                        </Stack>
                    ))}
                    <Button size='small' onClick={() => push('')}>
                        + Add item
                    </Button>
                </Box>
            )}
        </FieldArray>
    )
}

/** Editable scenario sections. Reads and writes `scenarioData.*` of the surrounding Formik form. */
function ScenarioSections() {
    const { values, handleChange } = useFormikContext<any>()
    return (
        <>
    {SCENARIO_SECTIONS.map((section, index) => (
                                <SectionCard key={section.id} title={section.title} defaultExpanded={index === 0} flat={section.flat}>
                                    {section.medications ? (
                                        <FieldArray name='scenarioData.medications'>
                                            {({ push, remove }) => (
                                                <Stack spacing={2}>
                                                    {values.scenarioData.medications.map((_: MedicationForm, i: number) => (
                                                        <Box
                                                            key={i}
                                                            sx={{ border: '1px solid #E3E7F1', borderRadius: 2, p: 1.5 }}
                                                        >
                                                            <Box
                                                                sx={{
                                                                    display: 'grid',
                                                                    gridTemplateColumns: '1fr 1fr',
                                                                    columnGap: 2
                                                                }}
                                                            >
                                                                {medicationFields.map((f) => (
                                                                    <TextFormInput
                                                                        key={f.key}
                                                                        label={f.label}
                                                                        name={`scenarioData.medications.${i}.${f.key}`}
                                                                        size='small'
                                                                    />
                                                                ))}
                                                            </Box>
                                                            <Button size='small' color='error' onClick={() => remove(i)}>
                                                                Remove
                                                            </Button>
                                                        </Box>
                                                    ))}
                                                    <Box>
                                                        <Button size='small' onClick={() => push({ ...emptyMedication })}>
                                                            + Add medication
                                                        </Button>
                                                    </Box>
                                                </Stack>
                                            )}
                                        </FieldArray>
                                    ) : (
                                        <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', columnGap: 2, rowGap: 1 }}>
                                            {section.fields.map((f) => {
                                                const name = `scenarioData.${f.path}`
                                                return (
                                                    <Box key={f.path} sx={{ gridColumn: f.short ? 'auto' : '1 / -1' }}>
                                                        {f.list ? (
                                                            <ListField label={f.label} name={name} items={getIn(values, name)} />
                                                        ) : f.multiline ? (
                                                            <Textarea label={f.label} name={name} onChange={handleChange} />
                                                        ) : (
                                                            <TextFormInput
                                                                label={f.label}
                                                                name={name}
                                                                size='small'
                                                                onChange={handleChange}
                                                            />
                                                        )}
                                                    </Box>
                                                )
                                            })}
                                        </Box>
                                    )}
                                </SectionCard>
                            ))}
        </>
    )
}

export default ScenarioSections
