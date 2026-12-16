import { Box, Stack } from '@mui/material'
import { Form, Formik, type FormikHelpers, type FormikProps } from 'formik'
import TextFormInput from '../common/TextFormInput'
import DropdownFormInput from '../common/DropdownFormInput'
import type { RefObject } from 'react'
import type { UseCaseFormValues } from '../../types/usecase'
import * as Yup from 'yup'
import FormErrorMessage from '../common/FormErrorMessage'
import { toScenarioDataForm } from '../../utils/scenarioData'
import ScenarioSections from '../common/ScenarioSections'

type CreateUseCaseFormProps = {
    data: UseCaseFormValues | undefined
    handleSubmit: (values: UseCaseFormValues, formikHelpers: FormikHelpers<UseCaseFormValues>) => void
    formRef?: RefObject<FormikProps<UseCaseFormValues> | null>
}

function CreateUseCaseForm({ handleSubmit, formRef, data }: CreateUseCaseFormProps) {
    const validationSchema = Yup.object().shape({
        name: Yup.string().required('Field is required'),
        characterName: Yup.string(),
        gender: Yup.string()
    })

    return (
        <Box>
            <Formik
                innerRef={formRef}
                initialValues={{
                    name: data?.name || '',
                    characterName: data?.characterName || '',
                    gender: data?.gender || '',
                    scenario: data?.scenario || '',
                    scenarioData: toScenarioDataForm(data?.scenarioData)
                }}
                onSubmit={handleSubmit}
                validateOnChange={false}
                validateOnBlur={true}
                validationSchema={validationSchema}
            >
                {({ handleChange, errors, touched }) => (
                    <Form style={{ width: '100%' }}>
                        <Stack sx={{ display: 'flex', gap: 1.5 }}>
                            <Box>
                                <TextFormInput
                                    label={'Scenario Name'}
                                    name='name'
                                    fullWidth
                                    size='small'
                                    placeholder='Bird Strike Incident During Landing'
                                    type='text'
                                    onChange={handleChange}
                                />
                                {touched.name && errors.name ? <FormErrorMessage msg={errors.name} /> : null}
                            </Box>

                            <Stack direction='row' spacing={2}>
                                <Box sx={{ flex: 1 }}>
                                    <TextFormInput
                                        label={'Character Name'}
                                        name='characterName'
                                        fullWidth
                                        size='small'
                                        type='text'
                                        onChange={handleChange}
                                    />
                                </Box>
                                <DropdownFormInput
                                    options={[
                                        { label: 'Male', value: 'male' },
                                        { label: 'Female', value: 'female' }
                                    ]}
                                    name='gender'
                                    label='Gender'
                                    size='small'
                                    sx={{ minWidth: 150 }}
                                />
                            </Stack>

                            <ScenarioSections />
                        </Stack>
                    </Form>
                )}
            </Formik>
        </Box>
    )
}

export default CreateUseCaseForm
