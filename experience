import { Suspense } from 'react'
import { Canvas } from '@react-three/fiber'
import TypographicPortrait from './components/TypographicPortrait'

export default function App() {
  return (
    <Canvas
      dpr={[1, 2]}
      gl={{ antialias: true, powerPreference: 'high-performance' }}
      camera={{ fov: 38, near: 0.1, far: 30, position: [0, 0, 5.2] }}
    >
      <color attach="background" args={['#000000']} />
      <Suspense fallback={null}>
        <TypographicPortrait />
      </Suspense>
    </Canvas>
  )
}
