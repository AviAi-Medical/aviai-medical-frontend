import { Accordion, AccordionDetails, AccordionSummary, Stack, Typography } from '@mui/material'
import ExpandMoreIcon from '@mui/icons-material/ExpandMore'
import { parseScenarioText, scenarioDataToBlocks } from '../../utils/scenarioData'
import KeyValuePair from './KeyValuePair'
import type { UseCaseData } from '../../types/usecase'
import modelFemaleImg from '../../assets/model_female.svg'

export interface DetailsSectionProps {
    useCase: UseCaseData
}

function DetailsSection({ useCase }: DetailsSectionProps) {
    const blocks = useCase.scenarioData
        ? scenarioDataToBlocks(useCase.scenarioData)
        : parseScenarioText(useCase.scenario)
    return (
        <Stack direction='row' spacing={5} pt={2} px={2}>
            <Stack direction='column' spacing={4} width='60%'>
                <Stack direction='column' spacing={3}>
                    <Stack direction='row' spacing={20}>
                        <KeyValuePair label='Category' value={useCase.category} variant='chip' />
                    </Stack>

                    <Stack direction='row' spacing={20}>
                        <KeyValuePair label='Character Name' value={useCase.characterName || '-'} variant='normal' />
                        <KeyValuePair
                            label='Gender'
                            value={useCase.gender ? useCase.gender.charAt(0).toUpperCase() + useCase.gender.slice(1) : '-'}
                            variant='normal'
                        />
                    </Stack>

                    {blocks.length > 0 ? (
                        <Stack spacing={1.5}>
                            {blocks.map((block, index) => (
                                <Accordion
                                    key={block.title + index}
                                    defaultExpanded={index === 0}
                                    disableGutters
                                    elevation={0}
                                    sx={{
                                        border: '1px solid #C0C8DB',
                                        borderRadius: '12px !important',
                                        '&:before': { display: 'none' }
                                    }}
                                >
                                    <AccordionSummary expandIcon={<ExpandMoreIcon />}>
                                        <Typography sx={{ fontWeight: 600 }}>{block.title}</Typography>
                                    </AccordionSummary>
                                    <AccordionDetails>
                                        <Stack spacing={0.5}>
                                            {block.lines.map((line, i) => (
                                                <Typography key={i} sx={{ pl: line.depth * 2 }}>
                                                    {line.label ? <b>{line.label}: </b> : '• '}
                                                    {line.text}
                                                </Typography>
                                            ))}
                                        </Stack>
                                    </AccordionDetails>
                                </Accordion>
                            ))}
                        </Stack>
                    ) : (
                        <KeyValuePair
                            label='Scenario Context'
                            value={useCase.scenario && useCase.scenario.length > 0 ? useCase.scenario : '-'}
                            variant='normal'
                        />
                    )}
                </Stack>
            </Stack>

            <img src={modelFemaleImg} height='90%' style={{ maxWidth: '400px', minWidth: '350px' }} />
        </Stack>
    )
}

export default DetailsSection
