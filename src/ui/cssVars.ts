/**
 * Writes CSS custom properties on an element from a per-frame loop, skipping writes that
 * would not change anything. Each write restyles the element's subtree, which adds up on
 * slow devices when a dozen loops write every frame.
 */
export function cssVars(el: HTMLElement) {
  const last = new Map<string, string>()
  return (name: string, value: string) => {
    if (last.get(name) === value) return
    last.set(name, value)
    el.style.setProperty(name, value)
  }
}
