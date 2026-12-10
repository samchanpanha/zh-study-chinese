import type { QuestionType, Stage } from './types'

export const STAGE_LABELS: Record<Stage, string> = {
  primary: 'Primary School',
  junior: 'Middle School',
  senior: 'High School'
}

/**
 * 自定义组卷题目使用独立 ID 段，避免与 bank.question 的自增 ID 冲突。
 * answer_record / paper 等表直接用这个 ID 引用自定义题。
 */
export const CUSTOM_QUESTION_ID_BASE = 1_000_000_000

export function isCustomQuestionId(id: number): boolean {
  return id >= CUSTOM_QUESTION_ID_BASE
}

/**
 * 学段配置。本次只实现小学语数英，
 * 后续加初高中 / 加科目只需在此处补配置，不改引擎代码。
 */
export const STAGE_CONFIG: Record<
  Stage,
  {
    name: string
    grades: number[]
    subjectsByGrade: Record<number, string[]>
  }
> = {
  primary: {
    name: 'Primary School',
    grades: [1, 2, 3, 4, 5, 6],
    subjectsByGrade: {
      1: ['语文', '数学', '英语'],
      2: ['语文', '数学', '英语'],
      3: ['语文', '数学', '英语'],
      4: ['语文', '数学', '英语'],
      5: ['语文', '数学', '英语'],
      6: ['语文', '数学', '英语']
    }
  },
  junior: {
    name: 'Middle School',
    grades: [7, 8, 9],
    subjectsByGrade: {
      7: ['语文', '数学', '英语', '道德与法治', '历史', '地理', '生物'],
      8: ['语文', '数学', '英语', '道德与法治', '历史', '地理', '生物', '物理'],
      9: ['语文', '数学', '英语', '道德与法治', '历史', '物理', '化学']
    }
  },
  senior: {
    name: 'High School',
    grades: [10, 11, 12],
    subjectsByGrade: {
      10: ['语文', '数学', '英语', '物理', '化学', '生物', '政治', '历史', '地理'],
      11: ['语文', '数学', '英语', '物理', '化学', '生物', '政治', '历史', '地理'],
      12: ['语文', '数学', '英语', '物理', '化学', '生物', '政治', '历史', '地理']
    }
  }
}

export const ACTIVE_STAGE: Stage = 'primary'

export const SUBJECT_STYLE: Record<string, { icon: string; color: string; soft: string }> = {
  语文: { icon: 'pi pi-book', color: '#b0432a', soft: '#f7e6df' },
  数学: { icon: 'pi pi-calculator', color: '#1f6f5c', soft: '#dfeee9' },
  英语: { icon: 'pi pi-globe', color: '#2f5d8a', soft: '#e2ebf4' }
}

/** Subject names in the database stay in Chinese (they are data keys); UI shows English. */
export const SUBJECT_LABELS: Record<string, string> = {
  语文: 'Chinese',
  数学: 'Math',
  英语: 'English',
  道德与法治: 'Ethics & Law',
  历史: 'History',
  地理: 'Geography',
  生物: 'Biology',
  物理: 'Physics',
  化学: 'Chemistry',
  政治: 'Politics'
}

export function subjectLabel(name: string): string {
  return SUBJECT_LABELS[name] ?? name
}

export const QUESTION_TYPE_LABELS: Record<QuestionType, string> = {
  single: 'Single Choice',
  multiple: 'Multiple Choice',
  judge: 'True or False',
  fill: 'Fill in the Blank',
  short_answer: 'Short Answer',
  cloze: 'Cloze',
  matching: 'Matching',
  sorting: 'Ordering',
  calculation: 'Calculation',
  pinyin_word: 'Write Words from Pinyin'
}

export const QUESTION_TYPE_HINT: Record<QuestionType, string> = {
  single: 'Choose one of four options',
  multiple: 'More than one answer',
  judge: 'Decide whether it is correct',
  fill: 'Write the answer in the blank',
  short_answer: 'Answer in your own words',
  cloze: 'Fill in the blanks in order',
  matching: 'Pair items on the left with those on the right',
  sorting: 'Drag to change the order',
  calculation: 'Write the result of the calculation',
  pinyin_word: 'Write the word in the grid based on its pinyin'
}

export const DIFFICULTY_LABELS: Record<number, string> = {
  1: 'Easy',
  2: 'Medium',
  3: 'Hard'
}

export const ALL_TYPES: QuestionType[] = [
  'single',
  'multiple',
  'judge',
  'fill',
  'short_answer',
  'cloze',
  'matching',
  'sorting',
  'calculation',
  'pinyin_word'
]

export const TYPES_BY_SUBJECT: Record<string, QuestionType[]> = {
  语文: [
    'single',
    'multiple',
    'judge',
    'fill',
    'pinyin_word',
    'cloze',
    'matching',
    'sorting',
    'short_answer'
  ],
  数学: ['single', 'multiple', 'judge', 'fill', 'calculation', 'matching', 'sorting'],
  英语: ['single', 'multiple', 'judge', 'fill', 'cloze', 'matching', 'sorting', 'short_answer']
}

export const GRADE_LABEL = (grade: number): string => {
  if (grade <= 6) return `Grade ${grade}`
  const stage = grade <= 9 ? 'Middle' : 'High'
  const local = grade <= 9 ? grade - 6 : grade - 9
  return `${stage} School Grade ${local}`
}

/** 成长值等级：只做展示，不附带权限 */
export const GROWTH_LEVELS: Array<{ min: number; name: string }> = [
  { min: 0, name: 'Beginner' },
  { min: 100, name: 'Diligent' },
  { min: 300, name: 'Improving' },
  { min: 700, name: 'Scholar' },
  { min: 1500, name: 'Excellent' }
]

/** 连击倍率：连续答对达到阈值后，答对得分按倍率计算 */
export const COMBO_RULES: Array<{ streak: number; multiplier: number }> = [
  { streak: 10, multiplier: 2 },
  { streak: 5, multiplier: 1.5 },
  { streak: 3, multiplier: 1.2 }
]

export function comboMultiplier(streak: number): number {
  const rule = COMBO_RULES.find((item) => streak >= item.streak)
  return rule ? rule.multiplier : 1
}

/** 成就定义：代码、标题、达成条件说明 */
export const ACHIEVEMENTS: Array<{ code: string; title: string; description: string }> = [
  { code: 'hundred', title: 'Century', description: 'Answer 100 questions correctly in total' },
  { code: 'perfect', title: 'Perfect Score', description: 'Get 100% on any exam' },
  { code: 'week7', title: 'Seven-Day Streak', description: 'Study for 7 days in a row' },
  { code: 'wrong_clear', title: 'All Cleared', description: 'Bring unmastered mistakes down to zero' },
  { code: 'month20', title: 'Study Star', description: 'Study on more than 20 days in a month' },
  { code: 'all_right20', title: 'Rock Solid', description: 'Answer 20 questions in one session with no mistakes' }
]

export function achievementTitle(code: string): string {
  return ACHIEVEMENTS.find((item) => item.code === code)?.title ?? code
}
