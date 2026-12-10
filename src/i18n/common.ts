import { DIFFICULTY_LABELS, QUESTION_TYPE_LABELS } from '@shared/constants'

export const common = {
  appName: 'Zhengxian Study',
  appSubtitle: 'Primary School · Chinese, Math, English',
  brandMark: 'Z',
  actions: {
    save: 'Save',
    cancel: 'Cancel',
    confirm: 'Confirm',
    delete: 'Delete',
    edit: 'Edit',
    back: 'Back',
    retry: 'Retry',
    start: 'Start',
    submit: 'Submit',
    close: 'Close',
    import: 'Import',
    search: 'Search',
    reset: 'Reset',
    add: 'Add',
    print: 'Print',
    exportPdf: 'Export PDF'
  },
  status: {
    loading: 'Loading…',
    empty: 'No data yet',
    error: 'Operation failed',
    success: 'Operation succeeded',
    saving: 'Saving…'
  },
  speech: {
    engine: 'Speech engine',
    system: 'System voice',
    edge: 'Edge voice'
  },
  units: {
    question: 'questions',
    minute: 'min',
    second: 'sec',
    score: 'pts',
    times: 'times',
    day: 'days'
  },
  difficulty: DIFFICULTY_LABELS,
  questionTypes: QUESTION_TYPE_LABELS,
  generated: 'Generated questions',
  empty: {
    title: 'Nothing here yet',
    hint: 'After you finish a practice session, data will appear here automatically.'
  },
  confirmDelete: 'This cannot be undone. Continue?',
  formatDuration: (seconds: number): string => {
    const total = Math.max(0, Math.round(seconds))
    if (total < 60) return `${total} sec`
    const minutes = Math.floor(total / 60)
    const rest = total % 60
    return rest === 0 ? `${minutes} min` : `${minutes} min ${rest} sec`
  },
  formatDateTime: (value: string | null): string => (value ? value.slice(0, 16) : '—'),
  gradeText: (grade: number): string => `Grade ${grade}`,
  typeCountText: (count: number): string => `${count} types`,
  correctCountText: (count: number): string => `${count} correct`,
  availableText: 'available',
  studentFallback: 'Student',
  formatDate: (date: Date): string => {
    const weekday = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][date.getDay()]
    return `${date.getFullYear()}/${date.getMonth() + 1}/${date.getDate()} · ${weekday}`
  }
}
