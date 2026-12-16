import { Form, Formik, type FormikValues } from 'formik'
import { Accordion, AccordionDetails, AccordionSummary, Typography } from '@mui/material'
import ExpandMoreIcon from '@mui/icons-material/ExpandMore'
import {
    joinScenarioBlocks,
    scenarioDataToPayload,
    splitScenarioBlocks,
    toScenarioDataForm
} from '../../utils/scenarioData'
import ScenarioSections from '../common/ScenarioSections'
import type { UseCaseData } from '../../types/usecase'
import Textarea from '../common/Textarea'
import { Box, Stack } from '@mui/material'
import TextFormInput from '../common/TextFormInput'
import DropdownFormInput from '../common/DropdownFormInput'
import { majorOptions } from '../../constants/texts'
import { useCallback, useMemo, type Dispatch, type SetStateAction, useState, useEffect } from 'react'
import { Mode } from '../../constants/notes'
import { useLoading } from '../../contexts/LoadingContext'
import { updateUseCase } from '../../api/usecase'
import ActionButton from '../common/ActionButton'
import { useNotification } from '../../contexts/NotificationContext'
import ConfirmationDialog from '../common/ConfirmationDialog'
import { useDirtyForm } from '../../contexts/DirtyFormContext'

export interface EditFormProps {
    useCase: UseCaseData
    setMode: Dispatch<SetStateAction<keyof typeof Mode>>
    onUpdateUseCase: (useCase: UseCaseData) => void
}

function EditForm({ useCase, setMode, onUpdateUseCase }: EditFormProps) {
    const { setLoading } = useLoading()
    const { setNotify } = useNotification()
    const [dialogOpen, setDialogOpen] = useState(false)
    const { setIsDirty } = useDirtyForm()

    const handleConfirmDiscard = useCallback((resetForm: () => void) => {
        setIsDirty(false)
        resetForm()
        setDialogOpen(false)
        setMode(Mode.View)
        
    }, [])

    const handleSubmit = useCallback(
        async (values: FormikValues) => {
            try {
                setLoading(true)
                const { blocks, scenarioData, ...rest } = values
                const editedUseCase = {
                    ...useCase,
                    ...rest,
                    scenario: blocks?.length ? joinScenarioBlocks(blocks) : rest.scenario,
                    scenarioData: scenarioData ? scenarioDataToPayload(scenarioData) : useCase.scenarioData
                }
                console.log('Update scenario:', editedUseCase)

                await updateUseCase(editedUseCase)
                onUpdateUseCase(editedUseCase)

                setMode(Mode.View)
            } catch (err) {
                setNotify({ message: 'Failed to save use case', type: 'error', open: true })
                console.error('Failed to update use case', err)
            } finally {
                setIsDirty(false)
                setLoading(false)
            }
        },
        [setMode, useCase]
    )
    const initialValues = useMemo(
        () => ({
            ...useCase,
            blocks: splitScenarioBlocks(useCase.scenario),
            scenarioData: useCase.scenarioData ? toScenarioDataForm(useCase.scenarioData) : undefined
        }),
        [useCase]
    )
    return (
        <Stack direction='column' spacing={4} px={2} py={1}>
            <Formik enableReinitialize initialValues={initialValues} onSubmit={handleSubmit}>
                {({ dirty, resetForm, values }) => {
                    useEffect(() => {
                        setIsDirty(dirty)
                    }, [dirty, setIsDirty])

                    return (
                        <Form>
                            <Stack direction='column' spacing={4}>
                                <Stack maxWidth='80%'>
                                    <TextFormInput label='Scenario Name' name='name' size='small' />
                                </Stack>
                                <Stack direction='row' spacing={10}>
                                    <TextFormInput label='Character Name' name='characterName' size='small' />
                                    <DropdownFormInput
                                        options={[
                                            { label: 'Male', value: 'male' },
                                            { label: 'Female', value: 'female' }
                                        ]}
                                        name='gender'
                                        label='Gender'
                                    />

                                    <DropdownFormInput options={majorOptions} name='industry' label='Industry' />
                                </Stack>
                                <Stack maxWidth='80%'>
                                    {values.scenarioData ? (
                                        <ScenarioSections />
                                    ) : values.blocks.length > 0 ? (
                                        <Stack spacing={1.5}>
                                            {values.blocks.map((block: { title: string }, i: number) => (
                                                <Accordion
                                                    key={block.title + i}
                                                    defaultExpanded={i === 0}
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
                                                        <Textarea label={block.title} name={`blocks.${i}.body`} />
                                                    </AccordionDetails>
                                                </Accordion>
                                            ))}
                                        </Stack>
                                    ) : (
                                        <Textarea label='Scenario Context' name='scenario' />
                                    )}
                                </Stack>
                                <Box maxWidth='80%' display='flex' justifyContent='end' gap={2}>
                                    <ActionButton
                                        onClick={() => {
                                            if (dirty) {
                                                setDialogOpen(true)
                                            } else {
                                                setMode(Mode.View)
                                            }
                                        }}
                                        actionType='secondary'
                                    >
                                        Cancel
                                    </ActionButton>
                                    <ActionButton type='submit' actionType='primary'>
                                        Save
                                    </ActionButton>
                                </Box>
                            </Stack>
                            <ConfirmationDialog
                                dialogType='Exit'
                                open={dialogOpen}
                                onClose={() => setDialogOpen(false)}
                                onConfirm={() => handleConfirmDiscard(resetForm)}
                            />
                        </Form>
                    )
                }}
            </Formik>
        </Stack>
    )
}

export default EditForm
