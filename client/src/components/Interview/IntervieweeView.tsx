import { Box, Chip, Container } from '@mui/material'
import { OrbitControls } from '@react-three/drei'
import { Canvas } from '@react-three/fiber'
import { Model } from '../model/Avatar'
import { formatTime } from '../../utils/format'
import { useMeetingContext } from '../../contexts/MeetingContext'
import { RadioButtonCheckedOutlined } from '@mui/icons-material'

// Fixed clinic-room background (was a random office photo from Unsplash)
const MEDICAL_BACKGROUND = '/model/medical-background.png'

function IntervieweeView() {
    const { elapsedTime, isRecord } = useMeetingContext()

    return (
        <Container maxWidth='xl'>
            <Box
                sx={{
                    position: 'relative',
                    width: '100%',
                    height: '75vh',
                    borderRadius: '20px',
                    overflow: 'hidden',
                    border: '3px solid #C0C8DB'
                }}
            >
                <img
                    src={MEDICAL_BACKGROUND}
                    alt='Medical consultation room'
                    style={{
                        position: 'absolute',
                        top: 0,
                        left: 0,
                        width: '100%',
                        height: '100%',
                        objectFit: 'cover',
                        zIndex: 0
                    }}
                />

                <Box
                    sx={{
                        position: 'absolute',
                        top: 0,
                        left: 0,
                        width: '100%',
                        height: '100%',
                        zIndex: 1
                    }}
                >
                    <Chip
                        label={formatTime(elapsedTime)}
                        sx={{
                            position: 'absolute',
                            top: 10,
                            left: 10,
                            backgroundColor: '#FFFFFF80',
                            '& .MuiChip-icon': {
                                color: '#F25D5A'
                            }
                        }}
                        icon={isRecord ? <RadioButtonCheckedOutlined /> : undefined}
                    />

                    <Chip
                        label={'Avi Bot'}
                        sx={{
                            position: 'absolute',
                            bottom: 20,
                            left: 10,
                            backgroundColor: '#FFFFFF80',
                            width: 100,
                            zIndex: 1
                        }}
                    />

                    <Canvas camera={{ position: [0, 1.5, 5], fov: 8 }}>
                        <ambientLight intensity={0.8} />
                        <directionalLight position={[3, 5, 2]} />
                        <Model />
                        <OrbitControls enableZoom={false} enablePan={false} target={[0, 1.5, 0]} />
                    </Canvas>
                </Box>
            </Box>
        </Container>
    )
}

export default IntervieweeView
