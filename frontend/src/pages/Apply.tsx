import { motion } from 'motion/react'
import { useState, type FormEvent } from 'react'
import { PageHeader, Section } from '../components/PageHeader'
import { Button, Field, LinkButton, Notice, Select, TextArea } from '../components/ui'
import { MAJORS, MEMBERSHIP_RULES } from '../lib/council'
import { readableError } from '../lib/errors'
import { supabase } from '../lib/supabase'

export default function Apply() {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [submittedName, setSubmittedName] = useState('')

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const form = new FormData(e.currentTarget)
    const application = {
      name: String(form.get('name')).trim(),
      student_id: String(form.get('student_id')).trim(),
      phone: String(form.get('phone')).trim(),
      email: String(form.get('email')).trim(),
      gpa: Number(form.get('gpa')),
      passed_credits: Number(form.get('passed_credits')),
      major: String(form.get('major')),
      notes: String(form.get('notes')).trim() || null,
    }
    setBusy(true)
    setError('')
    const { error } = await supabase.from('membership_applications').insert(application)
    setBusy(false)
    if (error) return setError(readableError(error, 'An application with this student ID has already been submitted.'))
    setSubmittedName(application.name.split(' ')[0])
  }

  return (
    <>
      <PageHeader
        title="Apply to join the council"
        lead={`Open to full-time CBA students with a GPA of ${MEMBERSHIP_RULES.minGpa} or higher and at least ${MEMBERSHIP_RULES.minCredits} passed credits.`}
      />
      <Section className="max-w-3xl">
        {submittedName ? (
          <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="rounded-lg bg-council-soft p-10 text-center">
            <h2 className="text-3xl text-council">Thank you, {submittedName}</h2>
            <p className="mx-auto mt-3 max-w-md text-ink/75">
              Your application is with the council. We review applications at the start of each semester and will contact you by
              phone or email.
            </p>
            <LinkButton to="/" variant="secondary" className="mt-8">
              Back to the home page
            </LinkButton>
          </motion.div>
        ) : (
          <form onSubmit={submit} className="grid gap-5 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <Field label="Full name" name="name" autoComplete="name" required minLength={2} maxLength={100} />
            </div>
            <Field label="Student ID" name="student_id" inputMode="numeric" required pattern="[0-9A-Za-z-]{3,20}" />
            <Select label="Major" name="major" required defaultValue="">
              <option value="" disabled>
                Choose your major
              </option>
              {MAJORS.map((m) => (
                <option key={m.code} value={m.code}>
                  {m.name}
                </option>
              ))}
            </Select>
            <Field label="Phone number" name="phone" type="tel" autoComplete="tel" required pattern="[0-9+() \-]{6,20}" />
            <Field label="Email" name="email" type="email" autoComplete="email" required />
            <Field label="GPA" name="gpa" type="number" step="0.01" min="0" max="4" required />
            <Field label="Passed credits" name="passed_credits" type="number" min="0" max="250" required />
            <div className="sm:col-span-2">
              <TextArea label="Anything else we should know?" name="notes" maxLength={2000} hint="Optional" />
            </div>
            <div className="space-y-4 sm:col-span-2">
              <Notice tone="error">{error}</Notice>
              <Button type="submit" busy={busy} className="px-6 py-3 text-base">
                Submit application
              </Button>
            </div>
          </form>
        )}
      </Section>
    </>
  )
}
