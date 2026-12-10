import { getDb } from '../connection'
import { getSubject } from './content.repo'
import {
  decodeQuestions,
  encodeQuestions,
  pickQuestions,
  scoreAnswers
} from './quiz.repo'
import { ValidationError } from '../../errors'
import type {
  FamilyEntry,
  FamilyMatchDetail,
  FamilyMatchSummary,
  FamilyOutcome,
  QuizAnswerInput
} from '../../../shared/types'

interface MatchRow {
  id: number
  title: string
  subject_id: number
  subject_name: string
  grade: number
  question_count: number
  payload: string
  end_date: string | null
  created_at: string
  entry_count: number
  joined: number
}

interface EntryRow {
  user_id: number
  name: string | null
  correct: number
  total: number
  duration_sec: number
  finished_at: string
}

const SUMMARY_SELECT = `
  SELECT m.id, m.title, m.subject_id, m.subject_name, m.grade, m.question_count,
         m.payload, m.end_date, m.created_at,
         (SELECT COUNT(*) FROM family_entry e WHERE e.match_id = m.id) AS entry_count,
         EXISTS(SELECT 1 FROM family_entry e WHERE e.match_id = m.id AND e.user_id = ?) AS joined
  FROM family_match m
`

function assertId(value: number, message: string): number {
  const id = Number(value)
  if (!Number.isInteger(id) || id <= 0) throw new ValidationError(message)
  return id
}

function mapSummary(row: MatchRow): FamilyMatchSummary {
  return {
    id: row.id,
    title: row.title,
    subjectId: row.subject_id,
    subjectName: row.subject_name,
    grade: row.grade,
    questionCount: row.question_count,
    endDate: row.end_date,
    createdAt: row.created_at,
    entryCount: row.entry_count,
    joined: Boolean(row.joined)
  }
}

function summaryById(userId: number, matchId: number): FamilyMatchSummary | null {
  const row = getDb()
    .prepare(`${SUMMARY_SELECT} WHERE m.id = ?`)
    .get(userId, matchId) as MatchRow | undefined
  return row ? mapSummary(row) : null
}

function listEntries(matchId: number): FamilyEntry[] {
  const rows = getDb()
    .prepare(
      `SELECT e.user_id, u.name, e.correct, e.total, e.duration_sec, e.finished_at
       FROM family_entry e
       LEFT JOIN user u ON u.id = e.user_id
       WHERE e.match_id = ?
       ORDER BY e.correct DESC, e.duration_sec ASC, e.finished_at ASC`
    )
    .all(matchId) as EntryRow[]
  return rows.map((row) => ({
    userId: row.user_id,
    name: row.name ?? '',
    correct: row.correct,
    total: row.total,
    durationSec: row.duration_sec,
    finishedAt: row.finished_at
  }))
}

function isDateText(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  const [year, month, day] = value.split('-').map(Number)
  const date = new Date(year, month - 1, day)
  return (
    date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day
  )
}

export function listFamilyMatches(userId: number): FamilyMatchSummary[] {
  const uid = assertId(userId, 'Invalid account')
  const rows = getDb()
    .prepare(`${SUMMARY_SELECT} ORDER BY m.created_at DESC, m.id DESC LIMIT 50`)
    .all(uid) as MatchRow[]
  return rows.map(mapSummary)
}

export function createFamilyMatch(input: {
  userId: number
  subjectId: number
  grade: number
  title: string
  count: number
  endDate: string | null
}): FamilyMatchSummary {
  const userId = assertId(input.userId, 'Invalid account')
  const subjectId = assertId(input.subjectId, 'Please select a subject')
  const grade = Number(input.grade)
  if (!Number.isInteger(grade) || grade <= 0) throw new ValidationError('Invalid grade')

  const title = String(input.title ?? '').trim()
  if (title.length === 0) throw new ValidationError('Match name cannot be empty')
  if (title.length > 40) throw new ValidationError('Match name cannot exceed 40 characters')

  const count = Number(input.count)
  if (!Number.isInteger(count) || count < 5 || count > 20) {
    throw new ValidationError('Question count must be between 5 and 20')
  }

  const rawEndDate = input.endDate === null ? '' : String(input.endDate).trim()
  const endDate = rawEndDate === '' ? null : rawEndDate
  if (endDate !== null && !isDateText(endDate)) {
    throw new ValidationError('Deadline format should be YYYY-MM-DD')
  }

  const questions = pickQuestions(subjectId, grade, count)
  if (questions.length === 0) throw new ValidationError('No questions available for these conditions')

  const subjectName = getSubject(subjectId)?.name ?? ''
  const result = getDb()
    .prepare(
      `INSERT INTO family_match(title, subject_id, subject_name, grade, question_count, payload, end_date, created_by)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .run(
      title,
      subjectId,
      subjectName,
      grade,
      questions.length,
      encodeQuestions(questions),
      endDate,
      userId
    )

  const created = summaryById(userId, Number(result.lastInsertRowid))
  if (!created) throw new ValidationError('Match not found')
  return created
}

export function getFamilyMatch(userId: number, matchId: number): FamilyMatchDetail {
  const uid = assertId(userId, 'Invalid account')
  const id = assertId(matchId, 'Invalid match')
  const row = getDb()
    .prepare(`${SUMMARY_SELECT} WHERE m.id = ?`)
    .get(uid, id) as MatchRow | undefined
  if (!row) throw new ValidationError('Match not found')

  return {
    ...mapSummary(row),
    questions: decodeQuestions(row.payload),
    entries: listEntries(id)
  }
}

export function submitFamilyAnswer(input: {
  userId: number
  matchId: number
  answers: QuizAnswerInput[]
  durationSec: number
}): FamilyOutcome {
  const userId = assertId(input.userId, 'Invalid account')
  const matchId = assertId(input.matchId, 'Invalid match')
  const db = getDb()

  const match = db
    .prepare('SELECT id, payload, end_date FROM family_match WHERE id = ?')
    .get(matchId) as { id: number; payload: string; end_date: string | null } | undefined
  if (!match) throw new ValidationError('Match not found')

  if (match.end_date) {
    const today = db.prepare("SELECT date('now','localtime') AS d").get() as { d: string }
    if (today.d > match.end_date) throw new ValidationError('This match is closed')
  }

  const joined = db
    .prepare('SELECT 1 AS ok FROM family_entry WHERE match_id = ? AND user_id = ?')
    .get(matchId, userId)
  if (joined) throw new ValidationError('You have already submitted')

  const questions = decodeQuestions(match.payload)
  if (questions.length === 0) throw new ValidationError('Match not found')

  const given = new Map(input.answers.map((item) => [item.questionId, item.answer]))
  const answers: QuizAnswerInput[] = questions.map((question) => ({
    questionId: question.id,
    answer: given.has(question.id) ? given.get(question.id) : null
  }))

  const scored = scoreAnswers(questions, answers)
  const correct = scored.filter((item) => item.isCorrect === true).length
  const total = questions.length
  const durationSec = Math.max(0, Math.round(Number(input.durationSec) || 0))

  db.prepare(
    'INSERT INTO family_entry(match_id, user_id, correct, total, duration_sec) VALUES (?, ?, ?, ?, ?)'
  ).run(matchId, userId, correct, total, durationSec)

  return { correct, total, durationSec, entries: listEntries(matchId) }
}
