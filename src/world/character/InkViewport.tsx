import { useLayoutEffect } from 'react'
import { useThree } from '@react-three/fiber'
import { inkSize } from './ink'

/** Keeps the ink lines' viewport size (CSS pixels) current, so every outline keeps its weight. Mount once per canvas. */
export default function InkViewport() {
  const size = useThree((st) => st.size)
  useLayoutEffect(() => {
    inkSize.value.set(Math.max(1, size.width), Math.max(1, size.height))
  }, [size])
  return null
}
