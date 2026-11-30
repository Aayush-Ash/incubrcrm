import { useEffect, useRef, useState } from 'react'

export function EditorialCursor() {
  const cursorRef = useRef<HTMLDivElement | null>(null)
  const [enabled, setEnabled] = useState(false)
  const [isHoveringInteractive, setIsHoveringInteractive] = useState(false)
  const [isVisible, setIsVisible] = useState(false)

  useEffect(() => {
    const finePointer = window.matchMedia('(pointer: fine)').matches
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (!finePointer || reducedMotion) return

    setEnabled(true)

    let mouseX = -100
    let mouseY = -100
    let currentX = -100
    let currentY = -100
    let rafId = 0

    const onMouseMove = (e: MouseEvent) => {
      mouseX = e.clientX
      mouseY = e.clientY
      setIsVisible(true)

      const target = e.target as HTMLElement | null
      const interactive = Boolean(
        target?.closest('button, a, input, select, label, [role="button"]')
      )
      setIsHoveringInteractive(interactive)
    }

    const onMouseLeave = () => {
      setIsVisible(false)
    }

    const animate = () => {
      currentX += (mouseX - currentX) * 0.18
      currentY += (mouseY - currentY) * 0.18

      if (cursorRef.current) {
        const half = cursorRef.current.offsetWidth / 2
        cursorRef.current.style.transform = `translate3d(${currentX - half}px, ${currentY - half}px, 0)`
      }
      rafId = requestAnimationFrame(animate)
    }

    window.addEventListener('mousemove', onMouseMove, { passive: true })
    document.addEventListener('mouseleave', onMouseLeave)
    rafId = requestAnimationFrame(animate)

    return () => {
      cancelAnimationFrame(rafId)
      window.removeEventListener('mousemove', onMouseMove)
      document.removeEventListener('mouseleave', onMouseLeave)
    }
  }, [])

  if (!enabled) return null

  return (
    <div
      ref={cursorRef}
      aria-hidden="true"
      className={`editorial-cursor ${isHoveringInteractive ? 'editorial-cursor--active' : ''}`}
      style={{ opacity: isVisible ? 1 : 0 }}
    />
  )
}
