import React, { useState, useRef } from 'react'
import { motion, useReducedMotion } from 'framer-motion'

const EASE_OUT = [0.16, 1, 0.3, 1]

export function PageTransition({ children, className = '' }) {
  const reduced = useReducedMotion()
  return (
    <motion.div
      initial={reduced ? false : { opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      exit={reduced ? undefined : { opacity: 0, y: -4 }}
      transition={{ duration: 0.18, ease: EASE_OUT }}
      className={className}
    >
      {children}
    </motion.div>
  )
}

export function RevealBlock({ children, delay = 0, className = '' }) {
  const reduced = useReducedMotion()
  return (
    <motion.div
      initial={reduced ? false : { opacity: 0, y: 12 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.12 }}
      transition={{ duration: 0.28, delay: Math.min(delay, 0.25), ease: EASE_OUT }}
      className={className}
    >
      {children}
    </motion.div>
  )
}

export function StaggerGrid({ children, className = '' }) {
  return (
    <motion.div
      initial="hidden"
      whileInView="visible"
      viewport={{ once: true, amount: 0.1 }}
      variants={{
        hidden: {},
        visible: {
          transition: {
            staggerChildren: 0.05,
          },
        },
      }}
      className={className}
    >
      {children}
    </motion.div>
  )
}

export function StaggerItem({ children, className = '' }) {
  const reduced = useReducedMotion()
  return (
    <motion.div
      variants={
        reduced
          ? { hidden: { opacity: 1 }, visible: { opacity: 1 } }
          : {
              hidden: { opacity: 0, y: 10 },
              visible: {
                opacity: 1,
                y: 0,
                transition: { duration: 0.24, ease: EASE_OUT },
              },
            }
      }
      className={className}
    >
      {children}
    </motion.div>
  )
}

export function InteractiveCard({ children, className = '', onClick }) {
  const reduced = useReducedMotion()
  return (
    <motion.div
      whileHover={reduced ? undefined : { y: -2 }}
      whileTap={reduced ? undefined : { scale: 0.992 }}
      transition={{ duration: 0.16, ease: EASE_OUT }}
      onClick={onClick}
      className={className}
    >
      {children}
    </motion.div>
  )
}

// L3 Spotlight + subtle ±2.5deg tilt card for interactive showcase grids
export function SpotlightTiltCard({ children, className = '' }) {
  const reduced = useReducedMotion()
  const ref = useRef(null)
  const [coords, setCoords] = useState({ x: 50, y: 50, rx: 0, ry: 0, hovered: false })

  const handleMouseMove = (e) => {
    if (reduced || !ref.current) return
    if (window.matchMedia && !window.matchMedia('(pointer: fine)').matches) return
    const rect = ref.current.getBoundingClientRect()
    const px = ((e.clientX - rect.left) / rect.width) * 100
    const py = ((e.clientY - rect.top) / rect.height) * 100
    const ry = ((px - 50) / 50) * 2.2
    const rx = -((py - 50) / 50) * 2.2
    setCoords({ x: px, y: py, rx, ry, hovered: true })
  }

  const handleMouseLeave = () => {
    setCoords((prev) => ({ ...prev, rx: 0, ry: 0, hovered: false }))
  }

  return (
    <motion.div
      ref={ref}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      animate={
        reduced
          ? undefined
          : {
              rotateX: coords.rx,
              rotateY: coords.ry,
              y: coords.hovered ? -2 : 0,
            }
      }
      transition={{ duration: 0.2, ease: EASE_OUT }}
      style={{ transformPerspective: 900 }}
      className={`relative overflow-hidden ${className}`}
    >
      {!reduced && coords.hovered && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 transition-opacity duration-200"
          style={{
            background: `radial-gradient(360px circle at ${coords.x}% ${coords.y}%, rgba(var(--accent-rgb), 0.065), transparent 65%)`,
          }}
        />
      )}
      <div className="relative z-10 h-full">{children}</div>
    </motion.div>
  )
}
