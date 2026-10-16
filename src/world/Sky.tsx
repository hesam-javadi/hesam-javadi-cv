// The sky gradient, drawn as the first thing in the scene. It used to be a CSS gradient behind
// a transparent canvas, which made the browser blend the whole canvas over the page every
// frame and repaint the gradient on every frame of a zone change. Colours are passed through
// as sRGB and interpolated the way CSS interpolates them, so it looks exactly the same.

import { useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import { Color, ShaderMaterial } from 'three'
import { world } from './state'

const vertexShader = /* glsl */ `
  varying float vY;
  void main() {
    vY = uv.y;
    gl_Position = vec4(position.xy, 1.0, 1.0);
  }
`

const fragmentShader = /* glsl */ `
  uniform vec3 top;
  uniform vec3 bottom;
  varying float vY;
  void main() {
    gl_FragColor = vec4(mix(bottom, top, vY), 1.0);
  }
`

export default function Sky() {
  const material = useMemo(
    () =>
      new ShaderMaterial({
        uniforms: { top: { value: new Color() }, bottom: { value: new Color() } },
        vertexShader,
        fragmentShader,
        depthTest: false,
        depthWrite: false,
      }),
    [],
  )
  useFrame(() => {
    // world.sky* hold linear colours; the shader writes sRGB directly, as CSS does.
    material.uniforms.top.value.copy(world.skyTop).convertLinearToSRGB()
    material.uniforms.bottom.value.copy(world.skyBottom).convertLinearToSRGB()
  })
  return (
    <mesh renderOrder={-1000} frustumCulled={false} material={material}>
      <planeGeometry args={[2, 2]} />
    </mesh>
  )
}
