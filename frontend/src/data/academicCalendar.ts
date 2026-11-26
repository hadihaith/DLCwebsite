// Kuwait University academic calendar, 2025/2026. Update each year.
export interface CalendarItem {
  title: string
  from: string
  to?: string
}

export interface CalendarTerm {
  name: string
  items: CalendarItem[]
}

export const ACADEMIC_YEAR = '2025/2026'

export const ACADEMIC_CALENDAR: CalendarTerm[] = [
  {
    name: 'Fall',
    items: [
      { title: 'Administrative leaders and newly appointed faculty report', from: '2025-09-07' },
      { title: 'Finalizing student schedules and add/drop', from: '2025-09-07', to: '2025-09-11' },
      { title: 'Classes begin', from: '2025-09-14' },
      { title: 'Deadline for enrollment suspension', from: '2025-10-23' },
      { title: 'Deadline for course withdrawal', from: '2025-10-25' },
      { title: 'Deadline for complete withdrawal petitions', from: '2025-11-27' },
      { title: 'Last day of classes', from: '2025-12-22' },
      { title: 'Final examinations', from: '2025-12-24', to: '2026-01-05' },
      { title: 'Last day for grade submission', from: '2026-01-10' },
      { title: 'Transfer period', from: '2026-01-13', to: '2026-01-15' },
      { title: 'Faculty and student vacation', from: '2026-01-11', to: '2026-01-31' },
    ],
  },
  {
    name: 'Spring',
    items: [
      { title: 'Administrative leaders and newly appointed faculty report', from: '2026-01-25' },
      { title: 'Finalizing student schedules and add/drop', from: '2026-01-25', to: '2026-01-29' },
      { title: 'Classes begin', from: '2026-02-01' },
      { title: 'Deadline for enrollment suspension', from: '2026-03-12' },
      { title: 'Deadline for course withdrawal', from: '2026-03-14' },
      { title: 'Deadline for complete withdrawal petitions', from: '2026-04-16' },
      { title: 'Last day of classes', from: '2026-05-07' },
      { title: 'Final examinations begin', from: '2026-05-23' },
      { title: 'Last day for grade submission', from: '2026-05-30' },
      { title: 'Transfer period', from: '2026-06-02', to: '2026-06-04' },
      { title: 'Faculty and student vacation', from: '2026-05-31', to: '2026-09-12' },
    ],
  },
  {
    name: 'Summer',
    items: [
      { title: 'Classes begin', from: '2026-06-07' },
      { title: 'Add/drop', from: '2026-06-07', to: '2026-06-09' },
      { title: 'Last day of classes', from: '2026-07-23' },
      { title: 'Final examinations', from: '2026-07-25', to: '2026-07-28' },
      { title: 'Grade submission window', from: '2026-08-01', to: '2026-09-12' },
      { title: 'Transfer period', from: '2026-08-04', to: '2026-08-06' },
      { title: 'Summer break for faculty', from: '2026-08-02', to: '2026-09-12' },
    ],
  },
]
