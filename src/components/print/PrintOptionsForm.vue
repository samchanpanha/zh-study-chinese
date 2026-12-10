<template>
  <div class="print-options">
    <section class="form-block">
      <h4>Paper & Layout</h4>
      <div class="form-grid">
        <label class="field">
          <span>Paper Preset</span>
          <Select
            v-model="options.paperKind"
            :options="PAPER_KIND_OPTIONS"
            option-label="label"
            option-value="value"
            size="small"
          />
        </label>
        <label class="field">
          <span>Layout Preset</span>
          <Select
            v-model="layoutPreset"
            :options="LAYOUT_PRESETS"
            option-label="label"
            option-value="value"
            size="small"
            placeholder="Custom"
          />
        </label>
        <label class="field">
          <span>Paper Size</span>
          <Select v-model="options.size" :options="SIZE_OPTIONS" option-label="label" option-value="value" size="small" />
        </label>
        <label class="field">
          <span>Orientation</span>
          <Select
            v-model="options.orientation"
            :options="ORIENTATION_OPTIONS"
            option-label="label"
            option-value="value"
            size="small"
          />
        </label>
        <label v-if="canColumns" class="field">
          <span>Columns</span>
          <Select
            v-model.number="options.columns"
            :options="COLUMN_OPTIONS"
            option-label="label"
            option-value="value"
            size="small"
          />
        </label>
        <label v-if="!practice" class="field">
          <span>Template</span>
          <Select
            v-model="options.template"
            :options="TEMPLATE_OPTIONS"
            option-label="label"
            option-value="value"
            size="small"
          />
        </label>
        <label class="field">
          <span>Font Size</span>
          <Select
            v-model.number="options.fontScale"
            :options="FONT_OPTIONS"
            option-label="label"
            option-value="value"
            size="small"
          />
        </label>
        <label v-if="sourceKind === 'hanzi'" class="field">
          <span>Character Grid</span>
          <Select
            v-model="hanziGrid"
            :options="GRID_OPTIONS"
            option-label="label"
            option-value="value"
            size="small"
          />
        </label>
        <label v-if="sourceKind === 'english'" class="field">
          <span>Content</span>
          <Select
            v-model="englishMode"
            :options="ENGLISH_OPTIONS"
            option-label="label"
            option-value="value"
            size="small"
          />
        </label>
      </div>
    </section>

    <section v-if="!practice" class="form-block">
      <h4>Print Content</h4>
      <div class="check-row">
        <label class="check"><Checkbox v-model="options.parts" value="student" />Student Paper</label>
        <label class="check"><Checkbox v-model="options.parts" value="answer" />Answer Page</label>
        <label class="check"><Checkbox v-model="options.parts" value="answerSheet" />Answer Sheet</label>
      </div>
      <div class="check-row">
        <label class="check"><Checkbox v-model="options.showScore" binary />Show Scores</label>
        <label class="check"><Checkbox v-model="options.showDifficulty" binary />Show Difficulty</label>
        <label class="check"><Checkbox v-model="options.showSolution" binary />Explanations in Answers</label>
        <label class="check"><Checkbox v-model="options.pageNumber" binary />Page Numbers</label>
        <label class="check"><Checkbox v-model="options.showScoreTable" binary />Score Table</label>
        <label v-if="options.showScoreTable" class="check">
          <Checkbox v-model="options.scoreTableReviewer" binary />Grader Row
        </label>
        <label class="check"><Checkbox v-model="options.sectionScoreBox" binary />Section Score Boxes</label>
        <label class="check"><Checkbox v-model="options.sealLine" binary />Seal Line on the Left</label>
        <label class="check"><Checkbox v-model="options.answerStandard" binary />Scoring Guide in Answers</label>
        <label class="check"><Checkbox v-model="options.printRuler" binary />Print Ruler</label>
      </div>
      <div class="form-grid">
        <label class="field">
          <span>Score Scheme</span>
          <Select
            v-model="options.scoreScheme"
            :options="SCORE_SCHEME_OPTIONS"
            option-label="label"
            option-value="value"
            size="small"
          />
        </label>
        <label class="field">
          <span>Section Names</span>
          <Select
            v-model="options.sectionNaming"
            :options="SECTION_NAMING_OPTIONS"
            option-label="label"
            option-value="value"
            size="small"
          />
        </label>
        <label class="field">
          <span>Handwriting Score (Chinese)</span>
          <Select
            v-model.number="options.handwritingScore"
            :options="HANDWRITING_OPTIONS"
            option-label="label"
            option-value="value"
            size="small"
          />
        </label>
        <label class="field">
          <span>Bonus Question</span>
          <Select
            v-model.number="options.bonusScore"
            :options="BONUS_OPTIONS"
            option-label="label"
            option-value="value"
            size="small"
          />
        </label>
      </div>
    </section>

    <section v-if="!practice" class="form-block">
      <h4>Answer Space</h4>
      <div class="form-grid">
        <label class="field">
          <span>Answer Lines</span>
          <Select v-model="options.answerLines" :options="LINE_OPTIONS" option-label="label" option-value="value" size="small" />
        </label>
        <label class="field">
          <span>Vertical Calculation Space</span>
          <Select v-model="options.scratch" :options="SCRATCH_OPTIONS" option-label="label" option-value="value" size="small" />
        </label>
        <label class="field">
          <span>True / False Style</span>
          <Select v-model="options.judgeStyle" :options="JUDGE_OPTIONS" option-label="label" option-value="value" size="small" />
        </label>
        <label class="field">
          <span>Option Layout</span>
          <Select
            v-model="options.choiceColumns"
            :options="CHOICE_COLUMN_OPTIONS"
            option-label="label"
            option-value="value"
            size="small"
          />
        </label>
        <label class="field">
          <span>Blank Width</span>
          <Select
            v-model.number="options.blankScale"
            :options="BLANK_OPTIONS"
            option-label="label"
            option-value="value"
            size="small"
          />
        </label>
        <label class="field">
          <span>Oral Questions per Row</span>
          <Select
            v-model.number="options.oralColumns"
            :options="ORAL_COLUMN_OPTIONS"
            option-label="label"
            option-value="value"
            size="small"
          />
        </label>
        <label class="field">
          <span>Vertical Calculations per Row</span>
          <Select
            v-model.number="options.verticalColumns"
            :options="VERTICAL_COLUMN_OPTIONS"
            option-label="label"
            option-value="value"
            size="small"
          />
        </label>
        <label class="field">
          <span>Drawing Area at End</span>
          <Select
            v-model="options.graphPaper"
            :options="GRAPH_PAPER_OPTIONS"
            option-label="label"
            option-value="value"
            size="small"
          />
        </label>
        <label v-if="options.graphPaper !== 'none'" class="field">
          <span>Drawing Area Height</span>
          <Select
            v-model.number="options.graphPaperHeight"
            :options="GRAPH_HEIGHT_OPTIONS"
            option-label="label"
            option-value="value"
            size="small"
          />
        </label>
        <label class="field">
          <span>Essay Cells per Row</span>
          <Select
            v-model.number="options.essayColumns"
            :options="ESSAY_COLUMN_OPTIONS"
            option-label="label"
            option-value="value"
            size="small"
          />
        </label>
        <label class="field">
          <span>Essay Cell Size</span>
          <Select
            v-model.number="options.essayCellMm"
            :options="ESSAY_CELL_OPTIONS"
            option-label="label"
            option-value="value"
            size="small"
          />
        </label>
      </div>
      <div class="check-row">
        <label class="check"><Checkbox v-model="options.essayMark" binary />Essay Grid Marks Every 100 Characters</label>
      </div>
    </section>

    <section class="form-block">
      <h4>Header</h4>
      <div class="form-grid">
        <label class="field">
          <span>School</span>
          <InputText v-model="options.header.school" size="small" placeholder="Optional" />
        </label>
        <label v-if="showTitle" class="field">
          <span>Title</span>
          <InputText v-model="options.header.title" size="small" :placeholder="titlePlaceholder" />
        </label>
        <label class="field">
          <span>Time (minutes)</span>
          <InputNumber v-model="options.header.duration" size="small" :min="0" :max="300" placeholder="Optional" />
        </label>
        <label class="field">
          <span>Total Score</span>
          <InputNumber v-model="options.header.totalScore" size="small" :min="0" :max="300" placeholder="Auto" />
        </label>
        <label class="field wide">
          <span>Instructions / Notes</span>
          <Textarea
            v-model="options.header.notice"
            size="small"
            rows="2"
            auto-resize
            placeholder="e.g. 4 pages, 100 points, 90 minutes."
          />
        </label>
      </div>
      <div class="check-row">
        <label class="check"><Checkbox v-model="options.header.infoLine" binary />Name / Class / Student ID Fields</label>
        <label v-if="options.header.infoLine" class="check">
          Position
          <Select
            v-model="options.header.infoLayout"
            :options="HEADER_INFO_OPTIONS"
            option-label="label"
            option-value="value"
            size="small"
          />
        </label>
      </div>
    </section>
  </div>
</template>

<script setup lang="ts">
import { computed, watch } from 'vue'
import Select from 'primevue/select'
import InputText from 'primevue/inputtext'
import InputNumber from 'primevue/inputnumber'
import Textarea from 'primevue/textarea'
import Checkbox from 'primevue/checkbox'
import type { PrintOptions } from '@shared/print'
import {
  BONUS_OPTIONS,
  BLANK_OPTIONS,
  CHOICE_COLUMN_OPTIONS,
  COLUMN_OPTIONS,
  ENGLISH_OPTIONS,
  ESSAY_CELL_OPTIONS,
  ESSAY_COLUMN_OPTIONS,
  FONT_OPTIONS,
  GRAPH_HEIGHT_OPTIONS,
  GRAPH_PAPER_OPTIONS,
  GRID_OPTIONS,
  HANDWRITING_OPTIONS,
  HEADER_INFO_OPTIONS,
  JUDGE_OPTIONS,
  LAYOUT_PRESETS,
  LINE_OPTIONS,
  ORAL_COLUMN_OPTIONS,
  ORIENTATION_OPTIONS,
  PAPER_KIND_OPTIONS,
  SCORE_SCHEME_OPTIONS,
  SECTION_NAMING_OPTIONS,
  SCRATCH_OPTIONS,
  SIZE_OPTIONS,
  TEMPLATE_OPTIONS,
  VERTICAL_COLUMN_OPTIONS,
  applyPaperKind
} from '@/views/print/print-option-fields'

type HanziGrid = 'tian' | 'mi' | 'huigong' | 'pinyin-tian'
type EnglishMode = 'word' | 'sentence' | 'dictation'

const props = withDefaults(
  defineProps<{
    practice?: boolean
    sourceKind?: string
    subject?: string
    grade?: number
    showTitle?: boolean
    titlePlaceholder?: string
  }>(),
  {
    practice: false,
    sourceKind: '',
    subject: '',
    grade: 1,
    showTitle: true,
    titlePlaceholder: 'Use source title by default'
  }
)

const options = defineModel<PrintOptions>('options', { required: true })
const hanziGrid = defineModel<HanziGrid>('hanziGrid', { default: 'tian' })
const englishMode = defineModel<EnglishMode>('englishMode', { default: 'word' })

const canColumns = computed<boolean>(
  () =>
    options.value.orientation === 'landscape' ||
    options.value.size === 'A3' ||
    options.value.size === 'B4' ||
    options.value.size === '8K'
)

const layoutPreset = computed<string>({
  get: () =>
    LAYOUT_PRESETS.find(
      (preset) =>
        preset.size === options.value.size &&
        preset.orientation === options.value.orientation &&
        preset.columns === options.value.columns
    )?.value ?? '',
  set: (value) => {
    const preset = LAYOUT_PRESETS.find((item) => item.value === value)
    if (!preset) return
    options.value.size = preset.size
    options.value.orientation = preset.orientation
    options.value.columns = preset.columns
  }
})

watch(
  () => options.value.paperKind,
  (kind) => {
    if (kind === 'custom') return
    applyPaperKind(options.value, kind, { subject: props.subject, grade: props.grade })
  }
)
</script>

<style scoped>
.print-options {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.form-block {
  padding: 10px 14px;
  border: 1px solid var(--line);
  border-radius: 10px;
  background: var(--bg-raised);
}

.form-block h4 {
  margin: 0 0 10px;
  font-size: 13px;
  font-weight: 600;
  color: var(--ink);
}

.form-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px 14px;
}

.form-grid .wide {
  grid-column: 1 / -1;
}

.field {
  display: flex;
  flex-direction: column;
  gap: 4px;
  font-size: 12px;
  color: var(--ink-soft);
}

.check-row {
  display: flex;
  flex-wrap: wrap;
  gap: 8px 20px;
  margin-top: 10px;
}

.check {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 12.5px;
  color: var(--ink);
}

.check :deep(.p-select) {
  min-width: 120px;
}
</style>
