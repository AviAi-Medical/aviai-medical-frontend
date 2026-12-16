import React, { useRef } from 'react'
import { useGLTF } from '@react-three/drei'
import { SkeletonUtils } from 'three-stdlib'
import * as THREE from 'three'
import { useFaceAnimation } from '../../utils/lipsyncAndExpression'
import { useBodyAnimation } from '../../utils/bodyGestures'
import { useConversation } from '../../contexts/ConversationContext'

const MODEL_URL = '/model/patient.glb'

/**
 * The patient avatar (Character Creator 4 export).
 *  - lip sync: follows the live TTS audio (see utils/speechAudio.ts)
 *  - facial expression: from the backend's `avatar_instructions`, plus blinking and eye movement
 *  - body: idle breathing, head movement and hand gestures while speaking
 */
export function Model({ ...props }) {
    const group = useRef<THREE.Group>(null)
    const { scene } = useGLTF(MODEL_URL)
    // Clone so the cached glTF is not shared between mounts (skinned meshes need SkeletonUtils)
    const clone = React.useMemo(() => {
        const copy = SkeletonUtils.clone(scene)
        // The eye-occlusion mesh exports as a milky film over the iris
        copy.traverse((o) => {
            if (/Occlusion/.test(o.name)) o.visible = false
        })
        return copy
    }, [scene])

    const { isSpeaking, facialExpression, gesture } = useConversation()

    const face = useFaceAnimation(group, isSpeaking, facialExpression)
    useBodyAnimation(group, isSpeaking, facialExpression, face, gesture)

    return (
        <group ref={group} {...props} dispose={null}>
            <primitive object={clone} />
        </group>
    )
}

useGLTF.preload(MODEL_URL)
