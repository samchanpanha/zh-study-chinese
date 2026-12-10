import { subjectLabel } from '@shared/constants'
import type { PaperSize, PrintGrid, PrintOptions, PrintOrientation } from '@shared/print'

export const SIZE_OPTIONS = [
  { label: 'A4 (210×297)', value: 'A4' },
  { label: 'A3 (297×420)', value: 'A3' },
  { label: 'B4 (257×364)', value: 'B4' },
  { label: '8K (270×390)', value: '8K' },
  { label: '16K (195×270)', value: '16K' },
  { label: 'B5 (176×250)', value: 'B5' }
]

export interface LayoutPreset {
  label: string
  value: string
  size: PaperSize
  orientation: PrintOrientation
  columns: 1 | 2
}

export const LAYOUT_PRESETS: LayoutPreset[] = [
  { label: 'A4 Portrait · 1 Column', value: 'a4', size: 'A4', orientation: 'portrait', columns: 1 },
  { label: 'A4 Landscape · 2 Columns', value: 'a4-wide', size: 'A4', orientation: 'landscape', columns: 2 },
  { label: 'A3 Landscape · 2 Columns (fold to A4)', value: 'a3-wide', size: 'A3', orientation: 'landscape', columns: 2 },
  { label: '8K Landscape · 2 Columns (common exam paper)', value: '8k-wide', size: '8K', orientation: 'landscape', columns: 2 },
  { label: 'B4 Landscape · 2 Columns', value: 'b4-wide', size: 'B4', orientation: 'landscape', columns: 2 },
  { label: '16K Portrait · 1 Column', value: '16k', size: '16K', orientation: 'portrait', columns: 1 }
]

export const ORIENTATION_OPTIONS = [
  { label: 'Portrait', value: 'portrait' },
  { label: 'Landscape', value: 'landscape' }
]

export const COLUMN_OPTIONS = [
  { label: '1 Column', value: 1 },
  { label: '2 Columns', value: 2 }
]

export const TEMPLATE_OPTIONS = [
  { label: 'Standard Exam', value: 'exam' },
  { label: 'Homework', value: 'homework' },
  { label: 'Focused Practice', value: 'worksheet' }
]

export const FONT_OPTIONS = [
  { label: 'Small', value: 0.9 },
  { label: 'Standard', value: 1 },
  { label: 'Large', value: 1.1 }
]

export const LINE_OPTIONS = [
  { label: 'Compact', value: 'compact' },
  { label: 'Standard', value: 'normal' },
  { label: 'Loose', value: 'loose' }
]

export const SCRATCH_OPTIONS = [
  { label: 'None', value: 'none' },
  { label: 'Below Each Question', value: 'below' },
  { label: 'Separate Page', value: 'page' }
]

export const JUDGE_OPTIONS = [
  { label: 'Answer in Brackets', value: 'bracket' },
  { label: 'True / False', value: 'options' }
]

export const BLANK_OPTIONS = [
  { label: 'Narrow', value: 0.8 },
  { label: 'Standard', value: 1 },
  { label: 'Wide', value: 1.3 }
]

export const HEADER_INFO_OPTIONS = [
  { label: 'Above Title', value: 'top' },
  { label: 'Left of Title', value: 'left' }
]

export const SCORE_SCHEME_OPTIONS = [
  { label: 'Original Question Scores', value: 'source' },
  { label: 'Common Primary School Scores', value: 'standard' }
]

export const ORAL_COLUMN_OPTIONS = [
  { label: '3 per Row', value: 3 },
  { label: '4 per Row', value: 4 },
  { label: '5 per Row', value: 5 }
]

export const VERTICAL_COLUMN_OPTIONS = [
  { label: '3 per Row', value: 3 },
  { label: '4 per Row', value: 4 }
]

export const SECTION_NAMING_OPTIONS = [
  { label: 'Auto (simple names for grades 1-2)', value: 'auto' },
  { label: 'Standard (Multiple Choice / Fill in the Blank)', value: 'standard' },
  { label: 'Primary School (Choose / Fill In)', value: 'primary' }
]

export const HANDWRITING_OPTIONS = [
  { label: 'Not Counted', value: 0 },
  { label: '3 pts', value: 3 },
  { label: '5 pts', value: 5 },
  { label: '10 pts', value: 10 }
]

export const GRAPH_PAPER_OPTIONS = [
  { label: 'No Drawing Area', value: 'none' },
  { label: 'Grid Paper (5mm / 1cm)', value: 'grid' },
  { label: 'Dot Paper (1cm spacing)', value: 'dot' }
]

export const GRAPH_HEIGHT_OPTIONS = [
  { label: '40 mm', value: 40 },
  { label: '60 mm', value: 60 },
  { label: '80 mm', value: 80 },
  { label: '120 mm', value: 120 }
]

export const BONUS_OPTIONS = [
  { label: 'No Bonus Question', value: 0 },
  { label: '5 pts', value: 5 },
  { label: '10 pts', value: 10 },
  { label: '20 pts', value: 20 }
]

export const CHOICE_COLUMN_OPTIONS = [
  { label: 'Auto', value: 'auto' },
  { label: '1 Column', value: 1 },
  { label: '2 Columns', value: 2 },
  { label: '1 Row', value: 4 }
]

export const ESSAY_COLUMN_OPTIONS = [
  { label: '15 Cells per Row', value: 15 },
  { label: '20 Cells per Row', value: 20 }
]

export const ESSAY_CELL_OPTIONS = [
  { label: '8 mm', value: 8 },
  { label: '9 mm', value: 9 },
  { label: '10 mm', value: 10 }
]

export const PAPER_KIND_OPTIONS = [
  { label: 'Custom', value: 'custom' },
  { label: 'Unit Test', value: 'unit' },
  { label: 'Monthly Test', value: 'monthly' },
  { label: 'Midterm', value: 'midterm' },
  { label: 'Final', value: 'final' },
  { label: 'Focused Practice', value: 'practice' }
]

const PAPER_KIND_NAMES: Record<string, string> = {
  unit: 'Unit Test',
  monthly: 'Monthly Test',
  midterm: 'Midterm Exam',
  final: 'Final Exam',
  practice: 'Focused Practice'
}

const PAPER_KIND_PRESETS: Record<
  string,
  { duration: number; sealLine: boolean; handwriting: number; scoreScheme: 'source' | 'standard' }
> = {
  unit: { duration: 60, sealLine: false, handwriting: 0, scoreScheme: 'standard' },
  monthly: { duration: 60, sealLine: false, handwriting: 0, scoreScheme: 'standard' },
  midterm: { duration: 90, sealLine: true, handwriting: 5, scoreScheme: 'standard' },
  final: { duration: 90, sealLine: true, handwriting: 5, scoreScheme: 'standard' },
  practice: { duration: 0, sealLine: false, handwriting: 0, scoreScheme: 'source' }
}

/** Apply the common settings of real exam papers for the chosen paper kind. */
export function applyPaperKind(
  options: PrintOptions,
  kind: string,
  meta: { subject?: string; grade?: number }
): void {
  const preset = PAPER_KIND_PRESETS[kind]
  if (!preset) return
  options.header.duration = preset.duration > 0 ? preset.duration : null
  options.sealLine = preset.sealLine
  options.scoreScheme = preset.scoreScheme
  options.showScoreTable = true
  if (meta.subject === '语文') options.handwritingScore = preset.handwriting
  if (!options.header.title.trim() && meta.subject && meta.grade) {
    const name = PAPER_KIND_NAMES[kind]
    if (name) options.header.title = `Grade ${meta.grade} ${subjectLabel(meta.subject)} ${name}`
  }
}

export const GRID_OPTIONS: Array<{ label: string; value: PrintGrid }> = [
  { label: 'Tian Grid', value: 'tian' },
  { label: 'Mi Grid', value: 'mi' },
  { label: 'Hui Gong Grid', value: 'huigong' },
  { label: 'Pinyin Tian Grid', value: 'pinyin-tian' }
]

export const ENGLISH_OPTIONS = [
  { label: 'Word Writing', value: 'word' },
  { label: 'Sentence Writing', value: 'sentence' },
  { label: 'Dictation Sheet', value: 'dictation' }
]
