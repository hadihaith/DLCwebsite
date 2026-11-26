export type CouncilRole = 'PRESIDENT' | 'VICE_PRESIDENT' | 'SECRETARY' | 'TREASURER' | 'MANAGER' | 'MEMBER'

export interface Profile {
  id: string
  username: string
  first_name: string
  last_name: string
  role: CouncilRole
  is_member: boolean
  is_admin: boolean
  approved_at: string | null
  created_at: string
}

export interface MembershipApplication {
  id: number
  name: string
  student_id: string
  phone: string
  email: string
  gpa: number
  passed_credits: number
  major: string
  notes: string | null
  submitted_at: string
}

export interface DeanListTerm {
  id: number
  semester: 'fall' | 'spring'
  year: number
  student_count: number
}

export interface StudentRanking {
  student_id: string
  student_name: string
  student_major: string
  semester: 'fall' | 'spring'
  year: number
  gpa: number | null
  passed_credits: number
  overall_rank: number
  overall_total: number
  major_rank: number
  major_total: number
}

export interface MergedDeanListRow {
  student_id: string
  student_name: string
  student_major: string
  gpa_fall: number | null
  gpa_spring: number | null
  credits_fall: number | null
  credits_spring: number | null
}

export interface Thread {
  id: number
  title: string
  content: string
  is_resolved: boolean
  created_at: string
}

export interface ThreadReply {
  id: number
  thread_id: number
  author_name: string
  content: string
  created_at: string
}

export interface SiteSettings {
  allow_new_threads: boolean
  closure_message: string
  updated_at: string
}

export interface CouncilEvent {
  id: number
  title: string
  description: string
  starts_at: string
  ends_at: string
  image_url: string | null
  created_at: string
}

export interface EventSection {
  id: number
  event_id: number
  professor_name: string
  section_code: string
}

export interface Attendance {
  id: number
  event_id: number
  student_id: string
  student_name: string
  email: string | null
  code: string
  present_start: boolean
  present_end: boolean
  registered_at: string
  attendance_sections: { section_id: number }[]
}

export interface MemberSnapshot {
  id: number
  semester: 'fall' | 'spring'
  start_year: number
  planned_at: string
  taken_at: string | null
}
