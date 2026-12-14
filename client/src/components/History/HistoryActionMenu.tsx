import { FolderZip, OpenInNew, SaveAlt } from '@mui/icons-material'
import { Menu, MenuItem } from '@mui/material'
import JSZip from 'jszip'
import { useCallback } from 'react'
import { getConversationPDF, getEmotionAnalysis, getPerformanceAnalysis } from '../../api/session'
import { downloadBase64PDF } from '../../utils/interview'
import { useUserContext } from '../../contexts/UserContext'
import { useApiNotification } from '../../contexts/ApiNotificationContext'
import { API_ORIGIN } from '../../api/axios'

export interface HistoryActionMenuProps {
    anchorEl: HTMLElement | null
    handleMenuClose: () => void
    conversationHistoryId: string
    recording: string | null
    setDownloadingLabel: (label: string | null) => void
    scenarioMap: Record<string, { name: string; category: string }>
    scenarioId: string
}

const actions = [
    {
        key: 'record',
        label: 'Open record',
        icon: <OpenInNew fontSize='small' sx={{ mr: 1, color: 'text.secondary' }} />
    },
    {
        key: 'transcript',
        label: 'Transcript',
        icon: <SaveAlt fontSize='small' sx={{ mr: 1, color: 'text.secondary' }} />
    },
    {
        key: 'performance',
        label: 'Performance analysis',
        icon: <SaveAlt fontSize='small' sx={{ mr: 1, color: 'text.secondary' }} />
    },
    {
        key: 'zip',
        label: 'Download as ZIP',
        icon: <FolderZip fontSize='small' sx={{ mr: 1, color: 'text.secondary' }} />
    }
]

function HistoryActionMenu({ anchorEl, handleMenuClose, conversationHistoryId, recording, setDownloadingLabel, scenarioMap, scenarioId }: HistoryActionMenuProps) {
    const { user } = useUserContext()
    const { addNotification } = useApiNotification()
    if (!user) return

    const handleDownloadTranscript = async (conversationHistoryId: string) => {
        try {
            setDownloadingLabel('Preparing transcript...')
            const { pdf_base64, filename } = await getConversationPDF(conversationHistoryId)
            downloadBase64PDF(pdf_base64, filename)
            addNotification('Download Transcript', 200)
        } catch (err: any) {
            addNotification('Download Transcript', err?.response?.status ?? 500)
            console.error('Failed to download transcript:', err)
        } finally {
            setDownloadingLabel(null)
        }
    }

    const handleDownloadEmotionAnalysis = async (conversationHistoryId: string) => {
        try {
            setDownloadingLabel('Preparing emotion analysis...')
            const { pdf_base64, filename } = await getEmotionAnalysis(conversationHistoryId)
            downloadBase64PDF(pdf_base64, filename)
            addNotification('Download Emotion Analysis', 200)
        } catch (err: any) {
            addNotification('Download Emotion Analysis', err?.response?.status ?? 500)
            console.error('Failed to download emotion analysis:', err)
        } finally {
            setDownloadingLabel(null)
        }
    }

    const handleOpenRecording = () => {
        if (recording) {
            window.open(`${API_ORIGIN}/recordings/${recording}`, '_blank', 'noopener,noreferrer')
        }
    }

    const handleDownloadZip = async (conversationHistoryId: string) => {
        try {
            setDownloadingLabel('Preparing ZIP...')
            const zip = new JSZip()
            const [transcript, performance] = await Promise.allSettled([
                getConversationPDF(conversationHistoryId),
                getPerformanceAnalysis(conversationHistoryId, user.id)
            ])

            if (transcript.status === 'fulfilled') {
                const { pdf_base64, filename } = transcript.value
                const byteCharacters = atob(pdf_base64)
                const byteArray = new Uint8Array(Array.from(byteCharacters, (c) => c.charCodeAt(0)))
                zip.file(filename, byteArray)
            }

            if (performance.status === 'fulfilled') {
                const { pdf_base64, filename } = performance.value
                const byteCharacters = atob(pdf_base64)
                const byteArray = new Uint8Array(Array.from(byteCharacters, (c) => c.charCodeAt(0)))
                zip.file(filename, byteArray)
            }

            const blob = await zip.generateAsync({ type: 'blob' })
            const link = document.createElement('a')
            link.href = URL.createObjectURL(blob)
            link.download = `session-${conversationHistoryId}.zip`
            document.body.appendChild(link)
            link.click()
            document.body.removeChild(link)
            addNotification('Download ZIP', 200)
        } catch (err: any) {
            addNotification('Download ZIP', err?.response?.status ?? 500)
            console.error('Failed to download ZIP:', err)
        } finally {
            setDownloadingLabel(null)
        }
    }

    const handleDownloadPerformanceAnalysis = async (conversationHistoryId: string) => {
        try {
            setDownloadingLabel('Preparing performance analysis...')
            const { pdf_base64, filename } = await getPerformanceAnalysis(conversationHistoryId, user.id)
            downloadBase64PDF(pdf_base64, filename)
            addNotification('Download Performance Analysis', 200)
        } catch (err: any) {
            addNotification('Download Performance Analysis', err?.response?.status ?? 500)
            console.error('Failed to download performance analysis:', err)
        } finally {
            setDownloadingLabel(null)
        }
    }

    const renderActions = useCallback(
        () =>
            actions
                .filter((action) => action.key !== 'record' || recording)
                .filter((action) => action.key !== 'emotion')
                .filter((action) => action.key !== 'performance' || scenarioMap[scenarioId]?.category === 'Aviation')
                .map((action) => {
                    const handleClick = async () => {
                        handleMenuClose()
                        if (action.key === 'transcript') {
                            await handleDownloadTranscript(conversationHistoryId)
                        }
                        if (action.key === 'emotion') {
                            await handleDownloadEmotionAnalysis(conversationHistoryId)
                        }
                        if (action.key === 'record') {
                            handleOpenRecording()
                        }
                        if (action.key === 'performance') {
                            await handleDownloadPerformanceAnalysis(conversationHistoryId)
                        }
                        if (action.key === 'zip') {
                            await handleDownloadZip(conversationHistoryId)
                        }
                    }

                    return (
                        <MenuItem
                            key={action.key}
                            onClick={handleClick}
                            sx={{
                                fontSize: '12px',
                                fontWeight: '500',
                                color: 'text.secondary',
                                mx: 1,
                                transition: 'background-color 0.1s ease, transform 0.1s ease',

                                '&:hover': {
                                    backgroundColor: 'primary.main',
                                    borderRadius: '5px',
                                    color: 'white',

                                    '& .MuiSvgIcon-root': {
                                        color: 'white'
                                    }
                                }
                            }}
                        >
                            {action.icon}
                            {action.label}
                        </MenuItem>
                    )
                }),
        [conversationHistoryId, handleMenuClose, recording, scenarioId, scenarioMap]
    )

    return (
        <Menu
            anchorEl={anchorEl}
            open={Boolean(anchorEl)}
            onClose={handleMenuClose}
            anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
            transformOrigin={{ vertical: 'top', horizontal: 'right' }}
            sx={{ borderRadius: '100px' }}
            slotProps={{
                paper: {
                    sx: {
                        borderRadius: '12px',
                        boxShadow: '0px 4px 20px rgba(0, 0, 0, 0.1)',
                        minWidth: 200,
                        mt: 1
                    }
                }
            }}
        >
            {renderActions()}
        </Menu>
    )
}

export default HistoryActionMenu
