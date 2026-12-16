import { useCallback, useEffect, useMemo, useState } from 'react'
import HistoryTable from '../components/History/HistoryTable'
import PageLayout from '../components/layout/PageLayout'
import { getUserSessions } from '../api/session'
import { useUseCasesContext } from '../contexts/UseCasesContext'
import type { Session } from '../types/session'
import { useLoading } from '../contexts/LoadingContext'
import FullPageLoader from '../components/common/FullPageLoader'

// Last fetched sessions, kept between visits so the page can render immediately on re-entry
let cachedSessions: Session[] | null = null

function History() {
    const [sessions, setSessions] = useState<Session[]>(cachedSessions ?? [])
    const { useCases } = useUseCasesContext()
    const { loading, setLoading } = useLoading()

    // Derived from the scenario list, so a scenario refresh does not re-fetch the sessions
    const usecaseMap = useMemo(() => {
        const map: Record<string, { name: string; category: string }> = {}
        useCases.forEach((uc) => {
            map[uc.id] = { name: uc.name, category: uc.category }
        })
        return map
    }, [useCases])

    const fetchData = useCallback(
        async (showLoader = true) => {
            try {
                if (showLoader) setLoading(true)
                const sessionData = await getUserSessions()

                const sortedSessions = sessionData.sort((a, b) => {
                    const dateA = new Date(a.createdAt ?? 0).getTime()
                    const dateB = new Date(b.createdAt ?? 0).getTime()
                    return dateB - dateA
                })

                cachedSessions = sortedSessions
                setSessions(sortedSessions)
            } catch (err) {
                console.error('Error fetching history', err)
            } finally {
                if (showLoader) setLoading(false)
            }
        },
        [setLoading]
    )

    useEffect(() => {
        // show the overlay only on the very first visit; otherwise refresh behind the cached table
        fetchData(cachedSessions === null)
    }, [fetchData])

    // Refresh quietly (no overlay, no page reload) when returning to this tab
    useEffect(() => {
        const handleVisibilityChange = () => {
            if (document.visibilityState === 'visible') {
                fetchData(false)
            }
        }

        document.addEventListener('visibilitychange', handleVisibilityChange)
        return () => document.removeEventListener('visibilitychange', handleVisibilityChange)
    }, [fetchData])

    return (
        <PageLayout headerProps={{ title: 'History', total: sessions.length, pageType: 'Histories' }}>
            <HistoryTable sessions={sessions} useCaseMap={usecaseMap} />
            {loading && <FullPageLoader loading={loading} />}
        </PageLayout>
    )
}

export default History
