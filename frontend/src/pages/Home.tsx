import { ChevronDown, Download, Eye } from 'lucide-react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { useState } from 'react'
import { Modal } from '../components/Modal'
import { SocialLinks } from '../components/SocialLinks'
import { LinkButton, LoadState } from '../components/ui'
import { MEMBERSHIP_RULES } from '../lib/council'
import { academicYear } from '../lib/format'
import { supabase } from '../lib/supabase'
import { unwrap, useAsync } from '../lib/useAsync'
import { ABOUT, FAQ, GOALS, TIMELINE_PDF } from '../data/council'
import { asset } from '../lib/assets'

const ease = [0.22, 1, 0.36, 1] as const

// One of the three stars at the foot of the crest.
function Star({ className }: { className: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden className={className}>
      <path d="m12 2 2.9 6.9 7.1.6-5.4 4.7 1.6 7.3L12 17.8 5.8 21.5l1.6-7.3L2 9.5l7.1-.6z" />
    </svg>
  )
}

function Hero() {
  const reduce = useReducedMotion()
  const rise = (delay: number) => ({
    initial: reduce ? false : { opacity: 0, y: 28 },
    animate: { opacity: 1, y: 0 },
    transition: { duration: 0.9, delay, ease },
  })

  return (
    <section className="relative isolate overflow-hidden bg-council-deep text-white">
      {!reduce && (
        <motion.video
          aria-hidden
          className="absolute inset-0 -z-20 size-full object-cover mix-blend-luminosity"
          src={asset('media/campus.mp4')}
          autoPlay
          muted
          loop
          playsInline
          initial={{ opacity: 0 }}
          animate={{ opacity: 0.22 }}
          transition={{ duration: 1.6 }}
        />
      )}
      <div aria-hidden className="absolute inset-0 -z-10 bg-gradient-to-r from-council-deep via-council-deep/85 to-council/40" />

      <div className="mx-auto grid min-h-[calc(100svh-4rem)] max-w-6xl items-center gap-12 px-5 py-16 sm:px-8 lg:grid-cols-[1.15fr_1fr]">
        <div>
          <h1 className="text-5xl sm:text-6xl lg:text-display">
            <motion.span className="block" {...rise(0.55)}>
              Welcome to the
            </motion.span>
            <motion.span className="block" {...rise(0.65)}>
              Dean's List Council.
            </motion.span>
          </h1>
          <motion.p className="mt-6 max-w-md text-lg text-white/75" {...rise(0.8)}>
            Brains, bonding and beyond: where excellence meets enjoyment, at the College of Business Administration.
          </motion.p>
          <motion.div className="mt-10 flex flex-wrap gap-3" {...rise(0.95)}>
            <LinkButton to="/apply" variant="light" className="px-6 py-3 text-base">
              Apply to join
            </LinkButton>
            <LinkButton to="/deans-list" className="border border-white/30 bg-transparent px-6 py-3 text-base hover:bg-white/10">
              Browse the dean's list
            </LinkButton>
          </motion.div>
        </div>

        <ShieldMark />
      </div>
    </section>
  )
}

// The crest's split shield, drawn as the page loads: the hatch wipes down the
// right half, then the crest settles into place in front of it.
function ShieldMark() {
  const reduce = useReducedMotion()
  return (
    <div className="relative mx-auto aspect-square w-full max-w-sm lg:max-w-md">
      <motion.div
        aria-hidden
        className="hatch absolute inset-y-[6%] right-[8%] left-1/2 rounded-r-[40%_60%] [--hatch-color:rgb(255_255_255/0.35)]"
        initial={reduce ? false : { clipPath: 'inset(0 0 100% 0)' }}
        animate={{ clipPath: 'inset(0 0 0% 0)' }}
        transition={{ duration: 1.1, delay: 0.1, ease }}
      />
      <motion.div
        className="absolute inset-[12%] rounded-full bg-white shadow-[0_30px_80px_-20px_rgb(0_0_0/0.6)]"
        initial={reduce ? false : { scale: 0.6, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ type: 'spring', stiffness: 120, damping: 18, delay: 0.3 }}
      >
        <img src={asset('brand/dlc-crest.png')} alt="Dean's List Council crest" className="size-full p-[10%]" />
      </motion.div>
    </div>
  )
}

function About() {
  return (
    <section className="mx-auto grid max-w-6xl gap-12 px-5 py-20 sm:px-8 lg:grid-cols-[1fr_1.1fr] lg:py-28">
      <div>
        <h2 className="text-4xl text-council sm:text-title">Honor students, serving the college since 1998</h2>
        <div className="mt-8 space-y-5 text-lg leading-relaxed text-ink/80">
          {ABOUT.map((p) => (
            <p key={p}>{p}</p>
          ))}
        </div>
      </div>
      <figure className="relative self-start">
        <div aria-hidden className="hatch absolute -top-5 -right-5 h-2/3 w-2/3 rounded-lg" />
        <img
          src={asset('media/council-event.png')}
          alt="Students attending a Dean's List Council seminar"
          className="relative w-full rounded-lg object-cover shadow-xl"
        />
      </figure>
    </section>
  )
}

function Goals() {
  return (
    <section className="bg-council-soft">
      <div className="mx-auto max-w-6xl px-5 py-20 sm:px-8">
        <h2 className="text-4xl text-council sm:text-title">What the council works toward</h2>
        <ul className="mt-10 grid gap-x-12 gap-y-6 md:grid-cols-2">
          {GOALS.map((goal) => (
            <li key={goal} className="flex gap-4 border-t border-council/15 pt-5 text-lg leading-snug">
              <Star className="mt-1.5 size-4 shrink-0 fill-laurel" />
              {goal}
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}

const dayMonth = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' })

type Term = 'fall' | 'spring' | 'summer'

interface CalendarItem {
  term: Term
  position: number
  title: string
  starts_on: string
  ends_on: string | null
}

interface CalendarYear {
  start_year: number
  is_current: boolean
  academic_calendar_items: CalendarItem[]
}

const TERMS: { key: Term; label: string }[] = [
  { key: 'fall', label: 'Fall' },
  { key: 'spring', label: 'Spring' },
  { key: 'summer', label: 'Summer' },
]

// The semester holding the next date still to come, or the first one.
function openingTerm(items: CalendarItem[], today: string): Term {
  const upcoming = items.filter((i) => (i.ends_on ?? i.starts_on) >= today).sort((a, b) => a.starts_on.localeCompare(b.starts_on))
  return upcoming[0]?.term ?? items[0]?.term ?? 'fall'
}

function CalendarView({ years }: { years: CalendarYear[] }) {
  const [today] = useState(() => new Date().toISOString().slice(0, 10))
  const [year, setYear] = useState(() => (years.find((y) => y.is_current) ?? years[years.length - 1]).start_year)
  const items = [...(years.find((y) => y.start_year === year)?.academic_calendar_items ?? [])].sort((a, b) => a.position - b.position)
  const [term, setTerm] = useState<Term>(() => openingTerm(items, today))
  const terms = TERMS.filter((t) => items.some((i) => i.term === t.key))
  const shown = items.filter((i) => i.term === term)
  const next = shown.find((i) => (i.ends_on ?? i.starts_on) >= today)

  function pickYear(value: number) {
    setYear(value)
    setTerm(openingTerm(years.find((y) => y.start_year === value)?.academic_calendar_items ?? [], today))
  }

  return (
    <>
      <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
        <label className="inline-flex items-center gap-3">
          <span className="text-sm text-muted">Academic year</span>
          <select
            value={year}
            onChange={(e) => pickYear(Number(e.target.value))}
            className="rounded-md border border-council/20 bg-white px-3 py-2 font-display text-lg text-council focus:border-council focus:outline-none"
          >
            {years.map((y) => (
              <option key={y.start_year} value={y.start_year}>
                {academicYear(y.start_year)}
                {y.is_current ? ' (current)' : ''}
              </option>
            ))}
          </select>
        </label>
        <div role="tablist" aria-label="Semester" className="flex rounded-full border border-council/20 p-1">
          {terms.map((t) => (
            <button
              key={t.key}
              role="tab"
              aria-selected={t.key === term}
              onClick={() => setTerm(t.key)}
              className={`relative rounded-full px-5 py-2 text-sm transition-colors ${t.key === term ? 'text-white' : 'text-council hover:bg-council-soft'}`}
            >
              {t.key === term && <motion.span layoutId="term-pill" className="absolute inset-0 rounded-full bg-council" />}
              <span className="relative">{t.label}</span>
            </button>
          ))}
        </div>
      </div>

      <AnimatePresence mode="wait">
        <motion.ol
          key={`${year}-${term}`}
          role="tabpanel"
          initial={{ opacity: 0, x: 16 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -16 }}
          transition={{ duration: 0.25 }}
          className="mt-8 divide-y divide-ink/10 border-y border-ink/10"
        >
          {shown.map((item) => {
            const isNext = item === next
            const isPast = (item.ends_on ?? item.starts_on) < today
            return (
              <li key={item.position} className={`grid gap-1 py-4 sm:grid-cols-[13rem_1fr] sm:gap-8 ${isPast ? 'text-muted' : ''}`}>
                <span className={`font-display text-lg ${isNext ? 'text-council' : ''}`}>
                  {dayMonth.format(new Date(item.starts_on))}
                  {item.ends_on && ` – ${dayMonth.format(new Date(item.ends_on))}`}
                </span>
                <span className="flex items-center gap-3">
                  {item.title}
                  {isNext && <span className="rounded-full bg-laurel/15 px-2.5 py-0.5 text-xs font-medium text-laurel">Next up</span>}
                </span>
              </li>
            )
          })}
        </motion.ol>
      </AnimatePresence>
    </>
  )
}

function AcademicCalendar() {
  const { data, error, loading } = useAsync(
    () =>
      unwrap(
        supabase
          .from('academic_years')
          .select('start_year, is_current, academic_calendar_items(term, position, title, starts_on, ends_on)')
          .order('start_year'),
      ) as Promise<CalendarYear[]>,
    [],
  )

  return (
    <section className="mx-auto max-w-6xl px-5 py-20 sm:px-8">
      <h2 className="text-4xl text-council sm:text-title">Academic calendar</h2>
      <p className="mt-2 text-muted">Kuwait University dates for each semester.</p>
      <LoadState loading={loading} error={error}>
        {data && data.length > 0 && <CalendarView years={data} />}
      </LoadState>
    </section>
  )
}

function Timeline() {
  const [open, setOpen] = useState(false)
  return (
    <section className="mx-auto max-w-6xl px-5 pb-20 sm:px-8">
      <div className="grid overflow-hidden rounded-lg bg-council text-white md:grid-cols-[1fr_1.2fr]">
        <div className="hatch flex min-h-48 items-center justify-center [--hatch-color:rgb(255_255_255/0.15)]">
          <p className="font-display text-7xl text-white/90 sm:text-8xl">
            2000
            <span className="block text-right text-3xl text-white/60 sm:text-4xl">to 2025</span>
          </p>
        </div>
        <div className="p-8 sm:p-10">
          <h2 className="text-3xl">Twenty-five years of the council</h2>
          <p className="mt-3 max-w-md text-white/75">
            The council's timeline from 2000 to 2025: milestones, documents and the events that shaped it.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <button
              onClick={() => setOpen(true)}
              className="inline-flex items-center gap-2 rounded-md bg-white px-4 py-2.5 text-sm font-medium text-council hover:bg-council-soft"
            >
              <Eye className="size-4" /> Read the timeline
            </button>
            <a
              href={TIMELINE_PDF}
              download
              className="inline-flex items-center gap-2 rounded-md border border-white/30 px-4 py-2.5 text-sm font-medium hover:bg-white/10"
            >
              <Download className="size-4" /> Download PDF (9 MB)
            </a>
          </div>
        </div>
      </div>
      <Modal open={open} onClose={() => setOpen(false)} title="DLC timeline, 2000–2025" wide>
        <iframe src={TIMELINE_PDF} title="DLC timeline PDF" className="size-full" />
      </Modal>
    </section>
  )
}

function Faq() {
  const [open, setOpen] = useState<number | null>(0)
  return (
    <section className="bg-white">
      <div className="mx-auto grid max-w-6xl gap-10 px-5 py-20 sm:px-8 lg:grid-cols-[1fr_1.4fr]">
        <div>
          <h2 className="text-4xl text-council sm:text-title">Questions students ask</h2>
          <p className="mt-3 text-muted">Still unsure? Ask the council directly on the contact page.</p>
        </div>
        <div dir="rtl" lang="ar" className="divide-y divide-ink/10 border-y border-ink/10">
          {FAQ.map((item, i) => (
            <div key={item.question}>
              <button
                className="flex w-full items-center justify-between gap-4 py-5 text-right text-lg font-medium"
                onClick={() => setOpen(open === i ? null : i)}
                aria-expanded={open === i}
              >
                {item.question}
                <ChevronDown className={`size-5 shrink-0 text-council transition-transform ${open === i ? 'rotate-180' : ''}`} />
              </button>
              <AnimatePresence initial={false}>
                {open === i && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.25, ease }}
                    className="overflow-hidden"
                  >
                    <ul className="space-y-2 pb-6 leading-loose text-ink/75">
                      {item.answer.map((a) => (
                        <li key={a}>{a}</li>
                      ))}
                    </ul>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}

function JoinBand() {
  return (
    <section className="relative overflow-hidden bg-council text-white">
      <div aria-hidden className="hatch absolute inset-y-0 right-0 w-1/2 opacity-20 [--hatch-color:white]" />
      <div className="relative mx-auto grid max-w-6xl gap-10 px-5 py-20 sm:px-8 md:grid-cols-[1.3fr_1fr] md:items-center">
        <div>
          <h2 className="text-4xl sm:text-title">Join the council</h2>
          <p className="mt-4 max-w-lg text-lg text-white/75">
            Applications open at the start of each regular semester, depending on available seats. You can apply if you:
          </p>
          <ul className="mt-6 space-y-2 text-lg">
            {[
              'study full time at the College of Business Administration',
              `have a GPA of ${MEMBERSHIP_RULES.minGpa} or higher`,
              `have passed at least ${MEMBERSHIP_RULES.minCredits} credits`,
            ].map((rule) => (
              <li key={rule} className="flex items-center gap-3">
                <Star className="size-3.5 fill-laurel" />
                {rule}
              </li>
            ))}
          </ul>
          <LinkButton to="/apply" variant="light" className="mt-8 px-6 py-3 text-base">
            Apply to join
          </LinkButton>
        </div>
        <div className="flex flex-col gap-4 md:items-end">
          <p className="text-white/75">Follow what the council is up to</p>
          <SocialLinks className="text-white" />
        </div>
      </div>
    </section>
  )
}

export default function Home() {
  return (
    <>
      <Hero />
      <About />
      <Goals />
      <AcademicCalendar />
      <Timeline />
      <Faq />
      <JoinBand />
    </>
  )
}
