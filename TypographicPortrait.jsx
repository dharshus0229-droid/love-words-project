import { useEffect, useMemo, useState } from 'react'
import { useLoader } from '@react-three/fiber'
import * as THREE from 'three'
import { TextureLoader } from 'three'
import languages from '../utils/languageData.json'
import { loadFonts } from '../utils/fonts'

// Turns the supplied photograph into horizontal rows of the 117 native-script
// translations. The source photo controls the brightness of every text mark.
function makePortraitTexture(image, stacks) {
  const width = 1200
  const height = Math.round(width * image.height / image.width)
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d', { willReadFrequently: true })

  // Sample the original photo at the final canvas size.
  const sample = document.createElement('canvas')
  sample.width = width
  sample.height = height
  const sctx = sample.getContext('2d', { willReadFrequently: true })
  sctx.drawImage(image, 0, 0, width, height)
  const pixels = sctx.getImageData(0, 0, width, height).data

  ctx.fillStyle = '#020202'
  ctx.fillRect(0, 0, width, height)
  const lineHeight = 7
  const fontSize = 7.2
  let phraseIndex = 0

  for (let y = 4; y < height; y += lineHeight) {
    let x = 0
    let guard = 0
    while (x < width && guard++ < 900) {
      const item = languages[phraseIndex % languages.length]
      phraseIndex++
      const family = stacks[item.font] || 'serif'
      ctx.font = `600 ${fontSize}px ${family}`
      const word = `${item.text}  `
      const measured = Math.max(ctx.measureText(word).width, 10)
      const sampleX = Math.min(width - 1, Math.max(0, Math.floor(x + measured * 0.48)))
      const sampleY = Math.min(height - 1, y)
      const p = (sampleY * width + sampleX) * 4
      const lum = (pixels[p] * 0.2126 + pixels[p + 1] * 0.7152 + pixels[p + 2] * 0.0722) / 255
      // Keep dark areas almost black and let highlights carry brighter lettering.
      const alpha = Math.max(0.035, Math.pow(lum, 1.15) * 0.9)
      const shade = Math.round(105 + lum * 150)
      ctx.fillStyle = `rgba(${shade},${shade},${shade},${alpha})`
      ctx.fillText(word, x, y)
      x += measured
    }
  }

  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  texture.minFilter = THREE.LinearMipmapLinearFilter
  texture.magFilter = THREE.LinearFilter
  texture.generateMipmaps = true
  return texture
}

export default function TypographicPortrait() {
  const image = useLoader(TextureLoader, '/myphoto.webp')
  const [texture, setTexture] = useState(null)

  useEffect(() => {
    let active = true
    loadFonts().then((stacks) => {
      if (active) setTexture(makePortraitTexture(image.image, stacks))
    })
    return () => { active = false }
  }, [image])

  useEffect(() => () => texture?.dispose(), [texture])

  const aspect = image.image.height / image.image.width
  const geometry = useMemo(() => new THREE.PlaneGeometry(3.15, 3.15 * aspect), [aspect])

  if (!texture) return null
  return (
    <mesh geometry={geometry} position={[0, 0, 0]}>
      <meshBasicMaterial map={texture} toneMapped={false} />
    </mesh>
  )
}
