import type { CouncilRole } from './types'

export const ROLE_LABELS: Record<CouncilRole, string> = {
  PRESIDENT: 'President',
  VICE_PRESIDENT: 'Vice president',
  SECRETARY: 'General secretary',
  TREASURER: 'Treasurer',
  MANAGER: 'Manager',
  MEMBER: 'Member',
}

export const ROLE_ORDER: CouncilRole[] = ['PRESIDENT', 'VICE_PRESIDENT', 'SECRETARY', 'TREASURER', 'MANAGER', 'MEMBER']

export const MAJORS = [
  { code: 'ACC', name: 'Accounting' },
  { code: 'ECO', name: 'Economics' },
  { code: 'FIN', name: 'Finance' },
  { code: 'MGT', name: 'Management' },
  { code: 'MIS', name: 'Management Information Systems' },
  { code: 'MKT', name: 'Marketing' },
  { code: 'OM', name: 'Operations Management' },
  { code: 'PMGT', name: 'Public Management' },
] as const

export function majorName(code: string) {
  return MAJORS.find((m) => m.code === code)?.name ?? code
}

export const MEMBERSHIP_RULES = {
  minGpa: 3.5,
  minCredits: 30,
}
