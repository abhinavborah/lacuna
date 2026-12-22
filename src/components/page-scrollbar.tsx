"use client"

import * as React from "react"

const MIN_THUMB = 32
const HIDE_MS = 1000

/** Thumb size and offset in px for a track of `view` px, or null when the page does not scroll. */
export function thumbGeometry(view: number, total: number, top: number) {
  if (total <= view + 1) return null
  const size = Math.min(view, Math.max(MIN_THUMB, (view * view) / total))
  const max = total - view
  const y = (Math.min(Math.max(top, 0), max) / max) * (view - size)
  return { size, y }
}

/**
 * Overlay scrollbar for the page itself. The native one is hidden in globals.css, so it takes
 * no width. The thumb is invisible at rest, shows while the page scrolls or the pointer is on it.
 */
export function PageScrollbar() {
  const thumb = React.useRef<HTMLDivElement>(null)
  const [shown, setShown] = React.useState(false)
  const [active, setActive] = React.useState(false)
  const timer = React.useRef<ReturnType<typeof setTimeout>>(undefined)
  const drag = React.useRef<{ y: number; top: number } | null>(null)

  React.useEffect(() => {
    const root = document.documentElement
    const place = () => {
      const el = thumb.current
      if (!el) return
      const g = thumbGeometry(root.clientHeight, root.scrollHeight, window.scrollY)
      el.style.display = g ? "" : "none"
      if (g) {
        el.style.height = `${g.size}px`
        el.style.transform = `translateY(${g.y}px)`
      }
    }
    const onScroll = () => {
      place()
      setShown(true)
      clearTimeout(timer.current)
      timer.current = setTimeout(() => setShown(false), HIDE_MS)
    }
    place()
    window.addEventListener("scroll", onScroll, { passive: true })
    window.addEventListener("resize", place)
    // Content height changes (fonts, images, route changes) without any scroll event.
    const ro = new ResizeObserver(place)
    ro.observe(root)
    ro.observe(document.body)
    return () => {
      window.removeEventListener("scroll", onScroll)
      window.removeEventListener("resize", place)
      ro.disconnect()
      clearTimeout(timer.current)
    }
  }, [])

  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId)
    drag.current = { y: e.clientY, top: window.scrollY }
  }
  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const d = drag.current
    const el = thumb.current
    if (!d || !el) return
    const root = document.documentElement
    const view = root.clientHeight
    const total = root.scrollHeight
    const room = view - el.offsetHeight
    if (room <= 0) return
    window.scrollTo({ top: d.top + ((e.clientY - d.y) * (total - view)) / room, behavior: "instant" })
  }
  const onPointerUp = () => {
    drag.current = null
    setActive(false)
  }

  return (
    <div aria-hidden className="pointer-events-none fixed inset-y-0 right-0 z-[60] w-4">
      <div
        ref={thumb}
        data-slot="page-scrollbar-thumb"
        data-visible={shown || active}
        className="pointer-events-auto absolute top-0 right-0 flex w-4 touch-none justify-end p-[3px] opacity-0 transition-opacity duration-200 select-none data-[visible=true]:opacity-100 motion-reduce:transition-none"
        style={{ display: "none" }}
        onPointerEnter={() => setActive(true)}
        onPointerLeave={() => !drag.current && setActive(false)}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
      >
        <div className="h-full w-1.5 rounded-full bg-[rgb(23_24_28/0.55)] shadow-[0_0_0_1px_rgb(255_255_255/0.4)] dark:bg-[rgb(236_229_214/0.45)] dark:shadow-[0_0_0_1px_rgb(0_0_0/0.4)]" />
      </div>
    </div>
  )
}
