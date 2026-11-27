interface SupabaseLikeError {
  code?: string
  message?: string
}

// One message per check constraint in supabase/migrations. The database test
// fails if a constraint is added without a message here.
export const CHECK_MESSAGES: Record<string, string> = {
  threads_title_check: 'Write a subject of 3 to 200 characters.',
  threads_content_check: 'Write your question (up to 5,000 characters).',
  thread_replies_content_check: 'Write a reply (up to 5,000 characters).',
  membership_applications_name_check: 'Enter your full name (2 to 100 characters).',
  membership_applications_student_id_check: 'Enter your student ID using numbers only.',
  membership_applications_phone_check: 'Enter a phone number using digits, spaces, + or brackets.',
  membership_applications_email_check: 'Enter a valid email address.',
  membership_applications_gpa_check: 'Enter a GPA between 0 and 4.',
  membership_applications_passed_credits_check: 'Enter your passed credits as a number between 0 and 250.',
  membership_applications_major_check: 'Choose your major from the list.',
  membership_applications_notes_check: 'Keep the extra information under 2,000 characters.',
  events_title_check: 'Give the event a title of 2 to 255 characters.',
  events_description_check: 'Keep the description under 5,000 characters.',
  events_image_url_check: 'Use an image link that starts with https://.',
  events_end_after_start: 'The event must end after it starts.',
  event_sections_section_code_check: 'Enter a section code (up to 50 characters).',
  event_sections_professor_name_check: "Enter the professor's name (up to 200 characters).",
  site_settings_closure_message_check: 'Write a message of up to 500 characters.',
  site_settings_id_check: 'There is only one settings record.',
  profiles_username_check: 'Usernames use 3–40 letters, numbers, dots, dashes or underscores.',
  profiles_first_name_check: 'Enter a first name (up to 60 characters).',
  profiles_last_name_check: 'Enter a last name (up to 60 characters).',
  dean_lists_semester_check: 'Choose fall or spring.',
  dean_lists_year_check: 'Choose an academic year between 1990 and 2100.',
  member_snapshots_semester_check: 'Choose fall or spring.',
  member_snapshots_start_year_check: 'Choose an academic year between 1990 and 2100.',
  academic_years_start_year_check: 'Choose an academic year between 1990 and 2100.',
  academic_calendar_items_term_check: 'Choose fall, spring or summer.',
  academic_calendar_items_title_check: 'Describe the date in 2 to 200 characters.',
  academic_calendar_items_dates: 'The end date must be on or after the start date.',
}

export function readableError(error: unknown, duplicateMessage?: string): string {
  const err = (error ?? {}) as SupabaseLikeError
  if (err.code === '23505' && duplicateMessage) return duplicateMessage
  if (err.code === '23514') {
    const constraint = err.message?.match(/check constraint "([^"]+)"/)?.[1]
    return (constraint && CHECK_MESSAGES[constraint]) || 'Some of the details are not valid. Check the form and try again.'
  }
  if (err.code === '42501') return err.message?.includes('permission denied') ? 'Your account cannot do that.' : err.message ?? 'Your account cannot do that.'
  if (err.message?.includes('Failed to fetch')) return 'Could not reach the server. Check your connection and try again.'
  return err.message || 'Something went wrong. Try again.'
}
