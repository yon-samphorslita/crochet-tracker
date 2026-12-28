import { type KeyboardEvent, type PointerEvent, type RefObject, useRef } from 'react'
import type { Point } from '../lib/grid'

// How far one arrow key press moves the handle, as a fraction of the image.
const KEYBOARD_STEP = 0.002

const ARROW_KEY_MOVES: Record<string, Point> = {
  ArrowLeft: { x: -KEYBOARD_STEP, y: 0 },
  ArrowRight: { x: KEYBOARD_STEP, y: 0 },
  ArrowUp: { x: 0, y: -KEYBOARD_STEP },
  ArrowDown: { x: 0, y: KEYBOARD_STEP },
}

interface DragHandleProps {
  label: string
  position: Point
  areaRef: RefObject<HTMLDivElement | null>
  onMove: (point: Point) => void
}

interface DragStart {
  pointerId: number
  pointerX: number
  pointerY: number
  position: Point
}

/** A circle on the chart that can be dragged, or moved with the arrow keys. */
export function DragHandle({ label, position, areaRef, onMove }: DragHandleProps) {
  const dragStartRef = useRef<DragStart | null>(null)

  function handlePointerDown(event: PointerEvent<HTMLButtonElement>) {
    // Capture keeps the drag going when the finger slides off the handle.
    event.currentTarget.setPointerCapture(event.pointerId)
    dragStartRef.current = {
      pointerId: event.pointerId,
      pointerX: event.clientX,
      pointerY: event.clientY,
      position,
    }
  }

  function handlePointerMove(event: PointerEvent<HTMLButtonElement>) {
    const dragStart = dragStartRef.current
    const area = areaRef.current?.getBoundingClientRect()
    if (!dragStart || !area || dragStart.pointerId !== event.pointerId) {
      return
    }

    // Move by the dragged distance instead of jumping to the finger. That way
    // the user can hold the side of the handle and still see the spot under it.
    onMove({
      x: dragStart.position.x + (event.clientX - dragStart.pointerX) / area.width,
      y: dragStart.position.y + (event.clientY - dragStart.pointerY) / area.height,
    })
  }

  function handleDragEnd() {
    dragStartRef.current = null
  }

  function handleKeyDown(event: KeyboardEvent<HTMLButtonElement>) {
    const move = ARROW_KEY_MOVES[event.key]
    if (!move) {
      return
    }

    // Stops the arrow keys from scrolling the page too.
    event.preventDefault()
    onMove({ x: position.x + move.x, y: position.y + move.y })
  }

  // touch-none stops the page from scrolling while the handle is dragged.
  // The middle is see-through so the chart stays visible.
  return (
    <button
      type="button"
      aria-label={label}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handleDragEnd}
      onPointerCancel={handleDragEnd}
      onKeyDown={handleKeyDown}
      style={{ left: `${position.x * 100}%`, top: `${position.y * 100}%` }}
      className="absolute flex size-12 -translate-1/2 cursor-move touch-none items-center justify-center rounded-full"
    >
      <span className="size-8 rounded-full border-3 border-berry ring-2 ring-white" />
    </button>
  )
}
