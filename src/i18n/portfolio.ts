export const portfolio = {
  title: 'Paper Portfolio',
  desc: 'A record of every paper you saved as PDF or printed',
  eyebrow: 'MY WORK',
  loading: 'Loading your portfolio…',
  errorTitle: 'Cannot load your portfolio right now',
  retry: 'Retry',
  emptyTitle: 'No papers yet',
  emptyHint: 'Create and export a paper in Offline Learning; saving or printing adds it here automatically.',
  emptyAction: 'Go to Offline Learning',

  columnTitle: 'Title',
  columnSubject: 'Subject',
  columnGrade: 'Grade',
  columnQuestionCount: 'Questions',
  columnPages: 'Pages',
  columnCreatedAt: 'Created At',
  columnActions: 'Actions',

  questionCount: (count: number): string => `${count} questions`,
  pageCount: (count: number): string => `${count} pages`,
  gradeText: (grade: number): string => `Grade ${grade}`,
  unknown: '—',

  delete: 'Delete',
  confirmDelete: 'Confirm Deletion',
  deleteFailed: 'Deletion failed, please try again',

  pageInfo: (page: number, total: number): string => `Page ${page} / ${total} entries`,
  prevPage: 'Previous Page',
  nextPage: 'Next Page'
}
