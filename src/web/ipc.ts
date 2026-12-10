import type { ZodType } from 'zod'
import { IPC } from '@shared/ipc'
import { defaultPrintOptions, PAPER_SIZES, type PrintDocument, type PrintOptions, type PrintRequest } from '@shared/print'
import type { IpcResponse, NewQuestion, PracticeConfig, QuizAnswerInput } from '@shared/types'
import {
  answerSchema,
  examStartSchema,
  finishSchema,
  gradeSchema,
  importCommitSchema,
  importPreviewSchema,
  practiceConfigSchema,
  practiceDiscardDoingSchema,
  practiceDoingSchema,
  printGenerateSchema,
  printRequestSchema,
  printTemplateIdSchema,
  printTemplateListSchema,
  printTemplateSaveSchema,
  printTokenSchema,
  questionFilterSchema,
  questionInputSchema,
  userCreateSchema,
  userUpdateSchema,
  verifyPinSchema,
  wrongFilterSchema
} from '@shared/validators'
import { initBrowserDb, getDb } from './db-connection'
import { setPreloadedFile } from './fs-shim'
import { parseImportSource, commitImportSource } from '../../electron/db/import'
import {
  createUser,
  deleteUser,
  listUsers,
  updateUser,
  verifyPin
} from '../../electron/db/repositories/user.repo'
import { listKnowledgeTree, listSubjects } from '../../electron/db/repositories/content.repo'
import {
  explainWord,
  getCharacterDetail,
  listCharacters
} from '../../electron/db/repositories/character.repo'
import {
  createQuestion,
  deleteQuestion,
  pageQuestions,
  typeStats,
  updateQuestion
} from '../../electron/db/repositories/question.repo'
import {
  answerPracticeQuestion,
  createPracticeSession,
  discardDoingPractices,
  finishPractice,
  getPracticeResult,
  getPracticeSession,
  gradeAnswer,
  listDoingPractices,
  listPracticeHistory
} from '../../electron/db/repositories/practice.repo'
import {
  answerExamQuestion,
  getExamResult,
  getExamSession,
  listExamHistory,
  listExamTemplates,
  startExam,
  submitExam
} from '../../electron/db/repositories/exam.repo'
import {
  pageWrongBook,
  removeWrong,
  setMastered,
  wrongSummary
} from '../../electron/db/repositories/wrong.repo'
import { overview, subjectStats, trend } from '../../electron/db/repositories/stats.repo'
import {
  achievements,
  answerDailyChallenge,
  calendar,
  dailyChallenge,
  growthPoints,
  overview as incentiveOverview
} from '../../electron/db/repositories/incentive.repo'
import { listEnglishWords } from '../../electron/db/repositories/english.repo'
import { getWeeklyGoal, setWeeklyGoal } from '../../electron/db/repositories/goal.repo'
import { listLevels, startLevel, submitLevel } from '../../electron/db/repositories/levels.repo'
import { startTimedChallenge, submitTimedChallenge } from '../../electron/db/repositories/challenge.repo'
import {
  createFamilyMatch,
  getFamilyMatch,
  listFamilyMatches,
  submitFamilyAnswer
} from '../../electron/db/repositories/family.repo'
import { listPrintHistory, recordPrint, removePrintHistory } from '../../electron/db/repositories/portfolio.repo'
import {
  answerRelayTurn,
  createRelayMatch,
  getRelayMatch,
  listRelayMatches,
  voidRelayMatch
} from '../../electron/db/repositories/relay.repo'
import {
  deletePrintTemplate,
  getPrintTemplate,
  listPrintTemplates,
  savePrintTemplate
} from '../../electron/db/repositories/print-template.repo'
import { buildPrintDocument, generateQuestionSources } from '../../electron/print/document'
import { ValidationError } from '../../electron/errors'

type Payload = Record<string, unknown>
type Handler = (payload: Payload) => unknown | Promise<unknown>

const PRINT_STORAGE_PREFIX = 'zx-study:print:'
const strokeCache = new Map<string, string>()

function validate<T>(schema: ZodType<T>, payload: unknown): T {
  const result = schema.safeParse(payload ?? {})
  if (!result.success) {
    const first = result.error.issues[0]
    throw new ValidationError(first?.message ?? 'Invalid parameters')
  }
  return result.data
}

function readAnswers(value: unknown): QuizAnswerInput[] {
  if (!Array.isArray(value)) throw new ValidationError('Invalid answer parameters')
  return value as QuizAnswerInput[]
}

function clamp(value: unknown, min: number, max: number, fallback: number): number {
  const num = typeof value === 'number' ? value : Number(value)
  if (!Number.isFinite(num)) return fallback
  return Math.min(max, Math.max(min, num))
}

function normalizePrintOptions(input: unknown): PrintOptions {
  const base = defaultPrintOptions()
  if (input === null || typeof input !== 'object') return base
  const raw = input as Record<string, unknown>
  const headerRaw =
    raw.header !== null && typeof raw.header === 'object'
      ? (raw.header as Record<string, unknown>)
      : {}
  const size = String(raw.size ?? 'A4')
  const parts = Array.isArray(raw.parts)
    ? (raw.parts as unknown[]).filter(
        (item): item is PrintOptions['parts'][number] =>
          item === 'student' || item === 'answer' || item === 'answerSheet'
      )
    : base.parts
  const answerLines =
    raw.answerLines === 'compact' || raw.answerLines === 'normal' || raw.answerLines === 'loose'
      ? raw.answerLines
      : base.answerLines
  return {
    ...base,
    size: (size in PAPER_SIZES ? size : 'A4') as PrintOptions['size'],
    orientation: raw.orientation === 'landscape' ? 'landscape' : 'portrait',
    columns: raw.columns === 2 ? 2 : 1,
    template:
      raw.template === 'homework' || raw.template === 'worksheet' || raw.template === 'copybook'
        ? raw.template
        : 'exam',
    fontScale: clamp(raw.fontScale, 0.8, 1.3, base.fontScale),
    parts: parts.length > 0 ? parts : base.parts,
    showScore: raw.showScore !== false,
    showDifficulty: raw.showDifficulty === true,
    judgeStyle: raw.judgeStyle === 'options' ? 'options' : 'bracket',
    scratch: raw.scratch === 'below' || raw.scratch === 'page' ? raw.scratch : 'none',
    blankScale: clamp(raw.blankScale, 0.7, 1.6, base.blankScale),
    answerLines,
    showSolution: raw.showSolution !== false,
    pageNumber: raw.pageNumber !== false,
    showScoreTable: raw.showScoreTable !== false,
    scoreTableReviewer: raw.scoreTableReviewer === true,
    oralColumns: clamp(raw.oralColumns, 2, 6, base.oralColumns),
    verticalColumns: clamp(raw.verticalColumns, 2, 6, base.verticalColumns),
    scoreScheme: raw.scoreScheme === 'standard' ? 'standard' : 'source',
    sectionScoreBox: raw.sectionScoreBox === true,
    sectionNaming:
      raw.sectionNaming === 'standard' || raw.sectionNaming === 'primary'
        ? raw.sectionNaming
        : 'auto',
    handwritingScore: [0, 3, 5, 10].includes(Number(raw.handwritingScore))
      ? Number(raw.handwritingScore)
      : 0,
    sealLine: raw.sealLine === true,
    graphPaper:
      raw.graphPaper === 'grid' || raw.graphPaper === 'dot' ? raw.graphPaper : 'none',
    graphPaperHeight: clamp(raw.graphPaperHeight, 30, 160, base.graphPaperHeight),
    bonusScore: [0, 5, 10, 20].includes(Number(raw.bonusScore)) ? Number(raw.bonusScore) : 0,
    essayColumns: raw.essayColumns === 15 ? 15 : 20,
    essayCellMm: clamp(raw.essayCellMm, 7, 12, base.essayCellMm),
    essayMark: raw.essayMark === true,
    answerStandard: raw.answerStandard === true,
    paperKind:
      raw.paperKind === 'unit' ||
      raw.paperKind === 'midterm' ||
      raw.paperKind === 'final' ||
      raw.paperKind === 'monthly' ||
      raw.paperKind === 'practice'
        ? raw.paperKind
        : 'custom',
    printRuler: raw.printRuler !== false,
    choiceColumns:
      raw.choiceColumns === 1 || raw.choiceColumns === 2 || raw.choiceColumns === 4
        ? raw.choiceColumns
        : 'auto',
    header: {
      school: typeof headerRaw.school === 'string' ? headerRaw.school : '',
      title: typeof headerRaw.title === 'string' ? headerRaw.title : '',
      duration:
        Number.isFinite(Number(headerRaw.duration)) && Number(headerRaw.duration) > 0
          ? Number(headerRaw.duration)
          : null,
      totalScore:
        Number.isFinite(Number(headerRaw.totalScore)) && Number(headerRaw.totalScore) > 0
          ? Number(headerRaw.totalScore)
          : null,
      infoLine: headerRaw.infoLine !== false,
      infoLayout: headerRaw.infoLayout === 'left' ? 'left' : 'top',
      notice: typeof headerRaw.notice === 'string' ? headerRaw.notice : ''
    }
  }
}

function normalizePrintRequest(payload: unknown): PrintRequest {
  if (payload === null || typeof payload !== 'object') throw new ValidationError('Invalid print parameters')
  const raw = payload as Record<string, unknown>
  const userId = Number(raw.userId)
  if (!Number.isInteger(userId) || userId <= 0) throw new ValidationError('Invalid print parameters')
  const source = raw.source
  if (source === null || typeof source !== 'object') throw new ValidationError('Invalid print source')
  const kind = String((source as Record<string, unknown>).kind ?? '')
  const allowed = [
    'practice',
    'exam',
    'paper',
    'wrongbook',
    'bank',
    'custom',
    'manual',
    'hanzi',
    'english',
    'oral-card',
    'pinyin-word'
  ]
  if (!allowed.includes(kind)) throw new ValidationError('Invalid print source')
  return {
    userId,
    source: source as PrintRequest['source'],
    options: normalizePrintOptions(raw.options)
  }
}

async function fetchStrokeData(char: string): Promise<string | null> {
  if (!char || [...char].length !== 1) return null
  const cached = strokeCache.get(char)
  if (cached) return cached

  const encoded = encodeURIComponent(char)
  const urls = [
    `https://cdn.jsdelivr.net/npm/hanzi-writer-data@2.0.1/${encoded}.json`,
    `https://registry.npmmirror.com/hanzi-writer-data/2.0.1/files/${encoded}.json`
  ]

  for (const url of urls) {
    try {
      const res = await fetch(url)
      if (!res.ok) continue
      const text = await res.text()
      if (text.trim().startsWith('{')) {
        strokeCache.set(char, text)
        setPreloadedFile(`hanzi-writer-data/${char}.json`, text)
        return text
      }
    } catch {
      // try next mirror
    }
  }
  return null
}

async function preloadHanziForPrint(request: PrintRequest): Promise<void> {
  if (request.source.kind !== 'hanzi') return
  const rows = getDb()
    .prepare('SELECT char FROM ref_hanzi WHERE grade = ? ORDER BY char LIMIT ?')
    .all(request.source.grade, Math.min(60, Math.max(1, request.source.limit))) as Array<{
    char: string
  }>
  await Promise.all(rows.slice(0, 60).map((row) => fetchStrokeData(row.char)))
}

function savePrintJobPayload(document: PrintDocument, userId: number, recorded: boolean): string {
  const token =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID()
      : `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`
  localStorage.setItem(
    `${PRINT_STORAGE_PREFIX}${token}`,
    JSON.stringify({ document, userId, recorded })
  )
  return token
}

function readPrintJobPayload(token: string): {
  document: PrintDocument
  userId: number
  recorded: boolean
} {
  const raw = localStorage.getItem(`${PRINT_STORAGE_PREFIX}${token}`)
  if (!raw) throw new ValidationError('The print job expired, please preview again')
  return JSON.parse(raw) as { document: PrintDocument; userId: number; recorded: boolean }
}

function openPrintRoute(token: string, query: string): void {
  const target = `#/print?token=${encodeURIComponent(token)}&${query}`
  const popup = window.open(target, '_blank')
  if (!popup) {
    window.location.hash = target
  }
}

function recordWebPrint(userId: number, doc: PrintDocument): void {
  try {
    recordPrint({
      userId,
      title: doc.title,
      subjectName: doc.meta.subject,
      grade: doc.meta.grade,
      questionCount: doc.meta.questionCount,
      pages: 0
    })
  } catch (error) {
    console.warn('[web-print] Failed to record the paper portfolio', error)
  }
}

const handlers: Record<string, Handler> = {
  [IPC.userList]: () => listUsers(),
  [IPC.userCreate]: (payload) => createUser(validate(userCreateSchema, payload)),
  [IPC.userUpdate]: (payload) => {
    const input = validate(userUpdateSchema, payload)
    return updateUser(input.id, input.patch)
  },
  [IPC.userDelete]: (payload) => {
    const id = Number(payload.id)
    if (!Number.isInteger(id) || id <= 0) throw new ValidationError('Invalid user ID')
    if (listUsers().length <= 1) throw new ValidationError('At least one account must remain')
    deleteUser(id)
    return { deleted: true }
  },
  [IPC.userVerifyPin]: (payload) => {
    const input = validate(verifyPinSchema, payload)
    return { valid: verifyPin(input.id, input.pin) }
  },

  [IPC.subjectList]: (payload) => {
    const grade = payload.grade === undefined ? undefined : Number(payload.grade)
    return listSubjects('primary', grade)
  },
  [IPC.knowledgeTree]: (payload) => {
    const subjectId = Number(payload.subjectId)
    const grade = Number(payload.grade)
    if (!subjectId || !grade) throw new ValidationError('Please select a subject and grade')
    return listKnowledgeTree(subjectId, grade)
  },

  [IPC.characterList]: (payload) => {
    const grade = Number(payload.grade)
    if (!Number.isInteger(grade) || grade < 1 || grade > 6) throw new ValidationError('Invalid grade')
    return listCharacters(grade)
  },
  [IPC.characterDetail]: (payload) => {
    const detail = getCharacterDetail(String(payload.char ?? '').trim())
    if (!detail) throw new ValidationError('Character not found')
    return detail
  },
  [IPC.characterStrokeData]: async (payload) => {
    const data = await fetchStrokeData(String(payload.char ?? '').trim())
    if (!data) throw new ValidationError('No stroke animation data available')
    return { data }
  },
  [IPC.characterExplain]: async (payload) => {
    const word = String(payload.word ?? '').trim()
    if (!word) throw new ValidationError('The word cannot be empty')
    return { text: await explainWord(word) }
  },

  [IPC.ttsSynthesize]: () => {
    throw new ValidationError('The web version uses the browser voice for reading aloud')
  },

  [IPC.englishWords]: (payload) => {
    if (typeof payload.grade !== 'number' || !Number.isInteger(payload.grade)) {
      throw new ValidationError('Invalid grade')
    }
    if (payload.grade < 1 || payload.grade > 6) throw new ValidationError('Invalid grade')
    return listEnglishWords(payload.grade)
  },

  [IPC.asrStatus]: () => ({ available: false }),
  [IPC.asrTranscribe]: () => {
    throw new ValidationError('Local speech recognition is not supported on the web; use system recognition or replay your recording')
  },

  [IPC.questionPage]: (payload) => pageQuestions(validate(questionFilterSchema, payload)),
  [IPC.questionCreate]: (payload) =>
    createQuestion(validate(questionInputSchema, payload) as NewQuestion),
  [IPC.questionUpdate]: (payload) => {
    const id = Number(payload.id)
    if (!Number.isInteger(id) || id <= 0) throw new ValidationError('Invalid question ID')
    return updateQuestion(id, validate(questionInputSchema, payload.input) as NewQuestion)
  },
  [IPC.questionDelete]: (payload) => {
    const id = Number(payload.id)
    if (!Number.isInteger(id) || id <= 0) throw new ValidationError('Invalid question ID')
    deleteQuestion(id)
    return { deleted: true }
  },
  [IPC.questionTypeStats]: (payload) => typeStats(validate(questionFilterSchema, payload)),

  [IPC.practiceCreate]: (payload) =>
    createPracticeSession(validate(practiceConfigSchema, payload) as PracticeConfig),
  [IPC.practiceGet]: (payload) => {
    const session = getPracticeSession(Number(payload.userId), Number(payload.recordId))
    if (!session) throw new ValidationError('Practice session not found')
    return session
  },
  [IPC.practiceList]: (payload) =>
    listPracticeHistory(Number(payload.userId), Number(payload.limit ?? 20)),
  [IPC.practiceDoing]: (payload) => {
    const input = validate(practiceDoingSchema, payload)
    return listDoingPractices(input.userId, input.limit ?? 5)
  },
  [IPC.practiceDiscardDoing]: (payload) => {
    const input = validate(practiceDiscardDoingSchema, payload)
    return { deleted: discardDoingPractices(input.userId) }
  },
  [IPC.practiceAnswer]: (payload) => answerPracticeQuestion(validate(answerSchema, payload)),
  [IPC.practiceFinish]: (payload) => {
    const input = validate(finishSchema, payload)
    return finishPractice(input.recordId, input.userId, input.durationSec)
  },
  [IPC.practiceGrade]: (payload) => gradeAnswer(validate(gradeSchema, payload)),
  [IPC.practiceResult]: (payload) => {
    const result = getPracticeResult(Number(payload.userId), Number(payload.recordId))
    if (!result) throw new ValidationError('Practice result not found')
    return result
  },

  [IPC.examTemplates]: (payload) => listExamTemplates(Number(payload.userId)),
  [IPC.examStart]: (payload) => {
    const input = validate(examStartSchema, payload)
    return startExam(input.userId, input.paperId)
  },
  [IPC.examGet]: (payload) => {
    const session = getExamSession(Number(payload.userId), Number(payload.recordId))
    if (!session) throw new ValidationError('Exam not found')
    return session
  },
  [IPC.examAnswer]: (payload) => answerExamQuestion(validate(answerSchema, payload)),
  [IPC.examSubmit]: (payload) => {
    const input = validate(finishSchema, payload)
    return submitExam(input.recordId, input.userId, input.durationSec)
  },
  [IPC.examRecords]: (payload) =>
    listExamHistory(Number(payload.userId), Number(payload.limit ?? 20)),
  [IPC.examResult]: (payload) => {
    const result = getExamResult(Number(payload.userId), Number(payload.recordId))
    if (!result) throw new ValidationError('Exam result not found')
    return result
  },

  [IPC.wrongPage]: (payload) =>
    pageWrongBook(validate(wrongFilterSchema, payload) as Parameters<typeof pageWrongBook>[0]),
  [IPC.wrongMaster]: (payload) => {
    const id = Number(payload.id)
    const userId = Number(payload.userId)
    if (!id || !userId) throw new ValidationError('Invalid parameters')
    setMastered(userId, id, Boolean(payload.mastered))
    return { updated: true }
  },
  [IPC.wrongRemove]: (payload) => {
    const id = Number(payload.id)
    const userId = Number(payload.userId)
    if (!id || !userId) throw new ValidationError('Invalid parameters')
    removeWrong(userId, id)
    return { deleted: true }
  },
  [IPC.wrongSummary]: (payload) => wrongSummary(Number(payload.userId)),

  [IPC.statsOverview]: (payload) => overview(Number(payload.userId)),
  [IPC.statsSubjects]: (payload) => subjectStats(Number(payload.userId)),
  [IPC.statsTrend]: (payload) => trend(Number(payload.userId), Number(payload.days ?? 14)),

  [IPC.incentiveOverview]: (payload) => incentiveOverview(Number(payload.userId)),
  [IPC.incentiveAchievements]: (payload) => achievements(Number(payload.userId)),
  [IPC.incentiveDailyGet]: (payload) => dailyChallenge(Number(payload.userId)),
  [IPC.incentiveDailyAnswer]: (payload) => {
    const userId = Number(payload.userId)
    if (!userId) throw new ValidationError('Invalid parameters')
    return answerDailyChallenge(userId, payload.answer)
  },
  [IPC.incentiveCalendar]: (payload) => {
    const month = String(payload.month ?? '')
    if (!/^\d{4}-\d{2}$/.test(month)) throw new ValidationError('Month format should be YYYY-MM')
    return calendar(Number(payload.userId), month)
  },
  [IPC.incentiveGrowth]: (payload) =>
    growthPoints(Number(payload.userId), Number(payload.days ?? 14)),

  [IPC.goalGet]: (payload) => getWeeklyGoal(Number(payload.userId)),
  [IPC.goalSet]: (payload) => {
    const userId = Number(payload.userId)
    const kind = String(payload.kind)
    if (!userId) throw new ValidationError('Invalid parameters')
    if (kind !== 'count' && kind !== 'accuracy') throw new ValidationError('Invalid goal type')
    return setWeeklyGoal(userId, kind, Number(payload.target))
  },

  [IPC.levelList]: (payload) =>
    listLevels(Number(payload.userId), Number(payload.subjectId), Number(payload.grade)),
  [IPC.levelStart]: (payload) =>
    startLevel(
      Number(payload.userId),
      Number(payload.subjectId),
      Number(payload.grade),
      Number(payload.levelIndex)
    ),
  [IPC.levelSubmit]: (payload) =>
    submitLevel(
      Number(payload.userId),
      Number(payload.subjectId),
      Number(payload.grade),
      Number(payload.levelIndex),
      readAnswers(payload.answers)
    ),

  [IPC.challengeStart]: (payload) =>
    startTimedChallenge(Number(payload.userId), Number(payload.subjectId), Number(payload.grade)),
  [IPC.challengeSubmit]: (payload) =>
    submitTimedChallenge(
      Number(payload.userId),
      Number(payload.subjectId),
      Number(payload.grade),
      readAnswers(payload.answers)
    ),

  [IPC.familyList]: (payload) => listFamilyMatches(Number(payload.userId)),
  [IPC.familyCreate]: (payload) =>
    createFamilyMatch({
      userId: Number(payload.userId),
      subjectId: Number(payload.subjectId),
      grade: Number(payload.grade),
      title: String(payload.title ?? ''),
      count: Number(payload.count),
      endDate: payload.endDate ? String(payload.endDate) : null
    }),
  [IPC.familyGet]: (payload) => getFamilyMatch(Number(payload.userId), Number(payload.matchId)),
  [IPC.familySubmit]: (payload) =>
    submitFamilyAnswer({
      userId: Number(payload.userId),
      matchId: Number(payload.matchId),
      answers: readAnswers(payload.answers),
      durationSec: Number(payload.durationSec)
    }),

  [IPC.portfolioList]: (payload) =>
    listPrintHistory(Number(payload.userId), Number(payload.page ?? 1), Number(payload.pageSize ?? 20)),
  [IPC.portfolioRemove]: (payload) =>
    removePrintHistory(Number(payload.userId), Number(payload.id)),

  [IPC.relayCreate]: (payload) =>
    createRelayMatch({
      userA: Number(payload.userA),
      userB: Number(payload.userB),
      subjectId: Number(payload.subjectId),
      grade: Number(payload.grade),
      count: Number(payload.count),
      turnSeconds: Number(payload.turnSeconds)
    }),
  [IPC.relayGet]: (payload) => getRelayMatch(Number(payload.matchId)),
  [IPC.relayAnswer]: (payload) =>
    answerRelayTurn({
      matchId: Number(payload.matchId),
      userId: Number(payload.userId),
      answer: payload.answer,
      timeout: payload.timeout === true
    }),
  [IPC.relayVoid]: (payload) => voidRelayMatch(Number(payload.matchId), Number(payload.userId)),
  [IPC.relayHistory]: (payload) =>
    listRelayMatches(Number(payload.userId), Number(payload.limit ?? 10)),

  [IPC.importPreview]: (payload) => {
    const input = validate(importPreviewSchema, payload)
    return parseImportSource(input.raw, input.fileName)
  },
  [IPC.importCommit]: (payload) => {
    const input = validate(importCommitSchema, payload)
    return commitImportSource(input.raw, input.fileName)
  },

  [IPC.printBuild]: async (payload) => {
    const request = normalizePrintRequest(validate(printRequestSchema, payload))
    await preloadHanziForPrint(request)
    return buildPrintDocument(request)
  },
  [IPC.printGenerate]: (payload) => generateQuestionSources(validate(printGenerateSchema, payload)),
  [IPC.printPreview]: async (payload) => {
    const request = normalizePrintRequest(validate(printRequestSchema, payload))
    await preloadHanziForPrint(request)
    const document = buildPrintDocument(request)
    const token = savePrintJobPayload(document, request.userId, false)
    openPrintRoute(token, 'preview=1')
    return { token }
  },
  [IPC.printSave]: async (payload) => {
    const request = normalizePrintRequest(validate(printRequestSchema, payload))
    await preloadHanziForPrint(request)
    const document = buildPrintDocument(request)
    recordWebPrint(request.userId, document)
    const token = savePrintJobPayload(document, request.userId, true)
    openPrintRoute(token, 'preview=1&autoprint=1')
    return { canceled: false, path: 'Browser print / Save as PDF' }
  },
  [IPC.printPrint]: async (payload) => {
    const request = normalizePrintRequest(validate(printRequestSchema, payload))
    await preloadHanziForPrint(request)
    const document = buildPrintDocument(request)
    recordWebPrint(request.userId, document)
    const token = savePrintJobPayload(document, request.userId, true)
    openPrintRoute(token, 'preview=1&autoprint=1')
    return { ok: true }
  },
  [IPC.printPayload]: (payload) => {
    const { token } = validate(printTokenSchema, payload)
    return readPrintJobPayload(token).document
  },
  [IPC.printReady]: (payload) => {
    validate(printTokenSchema, payload)
    return { ready: true }
  },
  [IPC.printSaveJob]: (payload) => {
    const { token } = validate(printTokenSchema, payload)
    const job = readPrintJobPayload(token)
    if (!job.recorded) {
      recordWebPrint(job.userId, job.document)
      localStorage.setItem(
        `${PRINT_STORAGE_PREFIX}${token}`,
        JSON.stringify({ ...job, recorded: true })
      )
    }
    window.print()
    return { canceled: false, path: 'Browser print / Save as PDF' }
  },
  [IPC.printPreviewPdf]: () => {
    throw new ValidationError('The web version shows the layout preview directly')
  },
  [IPC.printBatch]: () => {
    throw new ValidationError('Batch export folders are desktop-only; preview or print papers one by one')
  },

  [IPC.printTemplateList]: (payload) =>
    listPrintTemplates(validate(printTemplateListSchema, payload).userId),
  [IPC.printTemplateGet]: (payload) => {
    const input = validate(printTemplateIdSchema, payload)
    return getPrintTemplate(input.userId, input.id)
  },
  [IPC.printTemplateSave]: (payload) => savePrintTemplate(validate(printTemplateSaveSchema, payload)),
  [IPC.printTemplateDelete]: (payload) => {
    const input = validate(printTemplateIdSchema, payload)
    return { deleted: deletePrintTemplate(input.userId, input.id) }
  }
}

export async function invokeWebIpc(channel: string, payload?: unknown): Promise<IpcResponse<unknown>> {
  try {
    await initBrowserDb()
    const handler = handlers[channel]
    if (!handler) {
      return { code: 404, message: `Unknown endpoint: ${channel}` }
    }
    const data = await handler((payload ?? {}) as Payload)
    return { code: 200, message: 'Success', data }
  } catch (error) {
    if (error instanceof ValidationError) {
      return { code: 400, message: error.message }
    }
    const message = error instanceof Error ? error.message : 'Operation failed, please try again'
    console.error(`[web-ipc] ${channel} failed:`, error)
    return { code: 500, message }
  }
}
