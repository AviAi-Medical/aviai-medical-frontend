import type { Dispatch, SetStateAction } from 'react'

export interface UseCaseData {
    id: string
    name: string
    characterName?: string
    gender?: string
    scenario: string
    presentingComplaint?: string
    /** structured scenario returned by the backend (`scenario_data`) */
    scenarioData?: Record<string, any>
    createdAt: string
    category: string
    createdBy: string
}

export type UseCaseContext = {
    useCases: UseCaseData[]
    setUseCases: Dispatch<SetStateAction<UseCaseData[]>>
    handleUpdateUseCases: () => void // adjust type if needed
    sortUseCase: (name: boolean, date: boolean) => Promise<void>
    searchUseCase: (name: string) => Promise<void>
}

export type UseCaseFormValues = {
    name: string
    characterName: string
    gender: string
    scenario: string
    /** raw `scenario_data` returned by /document/extract */
    scenarioData?: any
}
