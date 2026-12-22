import { Component, type ReactNode } from 'react'

/**
 * If the 3D world cannot load (a dropped connection) or fails while drawing, the visitor gets
 * the plain resume instead of an empty page.
 */
export default class StageBoundary extends Component<{ onFail: () => void; children: ReactNode }, { failed: boolean }> {
  state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  componentDidCatch() {
    this.props.onFail()
  }

  render() {
    return this.state.failed ? null : this.props.children
  }
}
