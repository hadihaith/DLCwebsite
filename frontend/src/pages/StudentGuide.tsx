import { ExternalLink, Eye } from 'lucide-react'
import { AnimatePresence, motion } from 'motion/react'
import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Modal } from '../components/Modal'
import { PageHeader, Section } from '../components/PageHeader'
import { drivePreviewUrl, driveViewUrl, STUDENT_GUIDES, type StudentGuide as Guide } from '../data/studentGuides'

const YEARS = Object.keys(STUDENT_GUIDES).sort().reverse()

export default function StudentGuide() {
  const [params, setParams] = useSearchParams()
  const year = YEARS.includes(params.get('year') ?? '') ? params.get('year')! : YEARS[0]
  const [viewing, setViewing] = useState<Guide | null>(null)

  return (
    <>
      <PageHeader title="Student guides" lead="Pick the year you joined CBA to see the study plan for your major.">
        <div role="tablist" aria-label="Entry year" className="inline-flex rounded-full bg-white/10 p-1">
          {YEARS.map((y) => (
            <button
              key={y}
              role="tab"
              aria-selected={y === year}
              onClick={() => setParams({ year: y })}
              className={`relative rounded-full px-5 py-2 text-sm ${y === year ? 'text-council' : 'text-white hover:bg-white/10'}`}
            >
              {y === year && <motion.span layoutId="guide-year" className="absolute inset-0 rounded-full bg-white" />}
              <span className="relative">{y}</span>
            </button>
          ))}
        </div>
      </PageHeader>

      <Section>
        <AnimatePresence mode="wait">
          <motion.ul
            key={year}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="divide-y divide-ink/10 border-y border-ink/10"
          >
            {STUDENT_GUIDES[year].map((guide) => (
              <li key={guide.driveId} className="flex flex-col gap-4 py-5 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="font-display text-2xl">{guide.major}</p>
                  <p className="mt-0.5 text-muted" dir="rtl" lang="ar">
                    {guide.arabic}
                  </p>
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={() => setViewing(guide)}
                    className="inline-flex items-center gap-2 rounded-md bg-council px-4 py-2 text-sm text-white hover:bg-council-deep"
                  >
                    <Eye className="size-4" /> View
                  </button>
                  <a
                    href={driveViewUrl(guide.driveId)}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-2 rounded-md border border-council/30 px-4 py-2 text-sm text-council hover:bg-council-soft"
                  >
                    <ExternalLink className="size-4" /> Open in Drive
                  </a>
                </div>
              </li>
            ))}
          </motion.ul>
        </AnimatePresence>
      </Section>

      <Modal open={viewing !== null} onClose={() => setViewing(null)} title={viewing ? `${viewing.major}, ${year}` : ''} wide>
        {viewing && <iframe src={drivePreviewUrl(viewing.driveId)} title={viewing.major} className="size-full" allow="autoplay" />}
      </Modal>
    </>
  )
}
