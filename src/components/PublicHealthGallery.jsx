import React, { useState, useMemo } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { ExternalLink, BookOpen, Camera } from 'lucide-react'
import {
  HEALTH_GALLERY_ITEMS,
  GALLERY_CATEGORIES,
  PUBLIC_HEALTH_SOURCE_GROUPS,
} from '../lib/publicHealthMedia.js'
import { ResilientImage } from './ResilientImage.jsx'
import { sanitizeSafeUrl } from '../lib/security.js'

const EASE_OUT = [0.16, 1, 0.3, 1]

export function PublicHealthGallery({ showSources = true }) {
  const [sectionView, setSectionView] = useState('gallery')
  const [activeCategory, setActiveCategory] = useState('All media')

  const visibleItems = useMemo(() => {
    if (activeCategory === 'All media') return HEALTH_GALLERY_ITEMS
    return HEALTH_GALLERY_ITEMS.filter((item) => item.category === activeCategory)
  }, [activeCategory])

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-neutral-200 pb-6">
        <div className="space-y-2 max-w-2xl">
          <div className="flex items-center gap-2 text-xs text-neutral-500">
            <Camera className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
            <span>Public health field visuals, IEC posters & photography archives</span>
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-neutral-950">
            Public health media & official source directory
          </h1>
          <p className="text-sm text-neutral-600 leading-relaxed max-w-prose">
            Switch between the visual field gallery and the complete directory of official Zambian
            health channels, IEC poster repositories, and editorial photography collections.
          </p>
        </div>

        {showSources && (
          <div
            role="tablist"
            aria-label="Switch between visual gallery and source directory"
            className="flex items-center gap-1 p-1 bg-neutral-100 border border-neutral-200 rounded-lg self-start md:self-auto"
          >
            <button
              type="button"
              role="tab"
              aria-selected={sectionView === 'gallery'}
              onClick={() => setSectionView('gallery')}
              className={`relative px-3.5 py-2 min-h-[40px] text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 flex items-center gap-1.5 ${
                sectionView === 'gallery' ? 'text-neutral-950' : 'text-neutral-600 hover:text-neutral-950'
              }`}
            >
              {sectionView === 'gallery' && (
                <motion.span
                  layoutId="media-view-tab"
                  transition={{ duration: 0.18, ease: EASE_OUT }}
                  className="absolute inset-0 bg-white border border-neutral-200 rounded-md shadow-xs"
                />
              )}
              <Camera className="relative z-10 w-3.5 h-3.5" />
              <span className="relative z-10">Visual gallery ({HEALTH_GALLERY_ITEMS.length})</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={sectionView === 'sources'}
              onClick={() => setSectionView('sources')}
              className={`relative px-3.5 py-2 min-h-[40px] text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 flex items-center gap-1.5 ${
                sectionView === 'sources' ? 'text-neutral-950' : 'text-neutral-600 hover:text-neutral-950'
              }`}
            >
              {sectionView === 'sources' && (
                <motion.span
                  layoutId="media-view-tab"
                  transition={{ duration: 0.18, ease: EASE_OUT }}
                  className="absolute inset-0 bg-white border border-neutral-200 rounded-md shadow-xs"
                />
              )}
              <BookOpen className="relative z-10 w-3.5 h-3.5" />
              <span className="relative z-10">Official sources (9)</span>
            </button>
          </div>
        )}
      </div>

      <AnimatePresence mode="wait">
        {sectionView === 'gallery' && (
          <motion.div
            key="gallery-view"
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.18, ease: EASE_OUT }}
            className="space-y-6"
          >
            <div
              role="tablist"
              aria-label="Filter media gallery by category"
              className="flex overflow-x-auto no-scrollbar items-center gap-1 p-1 bg-neutral-100 border border-neutral-200 rounded-lg max-w-full w-fit"
            >
              {GALLERY_CATEGORIES.map((cat) => {
                const selected = activeCategory === cat
                return (
                  <button
                    key={cat}
                    type="button"
                    role="tab"
                    aria-selected={selected}
                    onClick={() => setActiveCategory(cat)}
                    className={`relative px-3 py-1.5 min-h-[36px] text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                      selected ? 'text-neutral-950' : 'text-neutral-600 hover:text-neutral-950'
                    }`}
                  >
                    {selected && (
                      <motion.span
                        layoutId="media-cat-tab"
                        transition={{ duration: 0.18, ease: EASE_OUT }}
                        className="absolute inset-0 bg-white border border-neutral-200 rounded-md shadow-xs"
                      />
                    )}
                    <span className="relative z-10">{cat}</span>
                  </button>
                )
              })}
            </div>

            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {visibleItems.map((item) => (
                <motion.article
                  key={item.id}
                  layout
                  initial={{ opacity: 0, scale: 0.98 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ duration: 0.2, ease: EASE_OUT }}
                  whileHover={{ y: -2 }}
                  className="bg-white border border-neutral-200 rounded-lg p-4 flex flex-col justify-between space-y-3"
                >
                  <div className="space-y-3">
                    <ResilientImage
                      src={item.src}
                      alt={item.alt}
                      aspectClass="aspect-[4/3]"
                      figureLabel={item.figureNumber}
                    />
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 text-xs text-neutral-500">
                        <span>{item.category}</span>
                        <span aria-hidden="true">·</span>
                        <span>{item.figureNumber}</span>
                      </div>
                      <h2 className="font-display font-bold text-base text-neutral-950">
                        {item.title}
                      </h2>
                      <p className="text-xs text-neutral-600 leading-relaxed">{item.caption}</p>
                    </div>
                  </div>
                  <p className="text-[11px] text-neutral-500 pt-2.5 border-t border-neutral-200 leading-relaxed">
                    {item.sourceNote}
                  </p>
                </motion.article>
              ))}
            </div>
          </motion.div>
        )}

        {showSources && sectionView === 'sources' && (
          <motion.div
            key="sources-view"
            id="media-sources"
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.18, ease: EASE_OUT }}
            className="space-y-6"
          >
            {PUBLIC_HEALTH_SOURCE_GROUPS.map((group) => (
              <div
                key={group.groupTitle}
                className="bg-white border border-neutral-200 rounded-lg p-5 sm:p-6 space-y-4"
              >
                <div>
                  <h2 className="font-display font-bold text-base text-neutral-950">
                    {group.groupTitle}
                  </h2>
                  <p className="text-xs text-neutral-600 mt-0.5 max-w-prose">
                    {group.groupSummary}
                  </p>
                </div>

                <div className="border border-neutral-200 rounded-md divide-y divide-neutral-200">
                  {group.sources.map((src) => (
                    <div
                      key={src.name}
                      className="p-4 flex flex-col md:flex-row md:items-center justify-between gap-3"
                    >
                      <div className="space-y-1 max-w-3xl">
                        <div className="flex flex-wrap items-center gap-2 text-xs text-neutral-500">
                          <span className="font-semibold text-sm text-neutral-950">
                            {src.name}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>{src.coverage}</span>
                        </div>
                        <p className="text-xs text-neutral-600 leading-relaxed">
                          {src.description}
                        </p>
                      </div>

                      {src.url ? (
                        <a
                          href={sanitizeSafeUrl(src.url)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="btn-secondary text-xs py-1.5 px-3 shrink-0 self-start md:self-center whitespace-nowrap min-h-[38px]"
                        >
                          <span>{src.urlLabel}</span>
                          <ExternalLink className="w-3.5 h-3.5 text-neutral-500" />
                        </a>
                      ) : (
                        <span className="text-xs font-mono text-neutral-500 shrink-0">
                          {src.urlLabel}
                        </span>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  )
}
