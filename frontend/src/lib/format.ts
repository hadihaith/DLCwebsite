const TZ = 'Asia/Kuwait'

const dateFmt = new Intl.DateTimeFormat('en-GB', { timeZone: TZ, day: 'numeric', month: 'long', year: 'numeric' })
const timeFmt = new Intl.DateTimeFormat('en-GB', { timeZone: TZ, hour: 'numeric', minute: '2-digit', hour12: true })
const dayFmt = new Intl.DateTimeFormat('en-GB', { timeZone: TZ, day: '2-digit' })
const monthFmt = new Intl.DateTimeFormat('en-GB', { timeZone: TZ, month: 'short' })
const weekdayFmt = new Intl.DateTimeFormat('en-GB', { timeZone: TZ, weekday: 'long' })

export const formatDate = (iso: string) => dateFmt.format(new Date(iso))
export const formatTime = (iso: string) => timeFmt.format(new Date(iso))
export const formatDay = (iso: string) => dayFmt.format(new Date(iso))
export const formatMonth = (iso: string) => monthFmt.format(new Date(iso))
export const formatWeekday = (iso: string) => weekdayFmt.format(new Date(iso))
export const formatDateTime = (iso: string) => `${formatDate(iso)}, ${formatTime(iso)}`

export function formatEventWindow(startsAt: string, endsAt: string) {
  const sameDay = formatDate(startsAt) === formatDate(endsAt)
  return sameDay
    ? `${formatWeekday(startsAt)} ${formatDate(startsAt)}, ${formatTime(startsAt)} – ${formatTime(endsAt)}`
    : `${formatDateTime(startsAt)} – ${formatDateTime(endsAt)}`
}

// Kuwait has no daylight saving, so local event times are always UTC+3.
export function kuwaitInputToIso(value: string) {
  return new Date(`${value}:00+03:00`).toISOString()
}

export function isoToKuwaitInput(iso: string) {
  const shifted = new Date(new Date(iso).getTime() + 3 * 60 * 60 * 1000)
  return shifted.toISOString().slice(0, 16)
}

// Dean's lists are filed under the year the academic year starts:
// fall 2024 and spring 2024 are both part of 2024/2025.
export const academicYear = (startYear: number) => `${startYear}/${startYear + 1}`

export function termLabel(semester: string, startYear: number) {
  return `${semester === 'fall' ? 'Fall' : 'Spring'} ${academicYear(startYear)}`
}

// Academic years at Kuwait University start in September.
export function currentAcademicYear(today = new Date()) {
  return today.getMonth() >= 8 ? today.getFullYear() : today.getFullYear() - 1
}

export function eventStatus(startsAt: string, endsAt: string, now = Date.now()) {
  if (now > new Date(endsAt).getTime()) return 'past'
  if (now < new Date(startsAt).getTime()) return 'upcoming'
  return 'live'
}
