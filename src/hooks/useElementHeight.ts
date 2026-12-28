import { type RefObject, useEffect } from 'react'

/** Reports the height of an element now and whenever it changes. */
export function useElementHeight(
  elementRef: RefObject<HTMLElement | null>,
  onHeightChange?: (height: number) => void,
) {
  useEffect(() => {
    const element = elementRef.current
    if (!element || !onHeightChange) {
      return
    }

    const observer = new ResizeObserver(() => onHeightChange(element.offsetHeight))
    observer.observe(element)

    return () => observer.disconnect()
  }, [elementRef, onHeightChange])
}
