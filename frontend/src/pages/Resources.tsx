import { Link } from 'react-router-dom'
import { PageHeader, Section } from '../components/PageHeader'

const COMING = [
  { title: 'Course catalog', text: 'Course descriptions and syllabuses for every CBA department.' },
  { title: 'Major sheet', text: 'Plan your course sequence and track your progress toward graduation.' },
]

export default function Resources() {
  return (
    <>
      <PageHeader title="Resources" lead="Material from the council to help you plan your studies at CBA." />
      <Section>
        <Link
          to="/resources/student-guide"
          className="group relative grid overflow-hidden rounded-lg bg-council text-white md:grid-cols-[1.5fr_1fr]"
        >
          <div className="p-8 sm:p-12">
            <h2 className="text-4xl">Student guides</h2>
            <p className="mt-4 max-w-md text-lg text-white/75">
              The official study plan for each of the eight CBA majors, by entry year, in Arabic.
            </p>
            <span className="mt-8 inline-block rounded-md bg-white px-5 py-2.5 text-sm font-medium text-council transition-colors group-hover:bg-council-soft">
              Open the guides
            </span>
          </div>
          <div aria-hidden className="hatch hidden opacity-30 transition-opacity group-hover:opacity-50 md:block [--hatch-color:white]" />
        </Link>

        <h2 className="mt-16 text-2xl text-council">In preparation</h2>
        <ul className="mt-4 divide-y divide-ink/10 border-y border-ink/10">
          {COMING.map((item) => (
            <li key={item.title} className="flex flex-col gap-1 py-5 sm:flex-row sm:items-baseline sm:gap-8">
              <span className="font-display text-xl sm:w-48">{item.title}</span>
              <span className="text-muted">{item.text}</span>
            </li>
          ))}
        </ul>
      </Section>
    </>
  )
}
