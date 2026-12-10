import type { QuestionType } from './types'

export type ParamValue = string | number | boolean

export interface ParamOption {
  label: string
  value: string | number
}

export interface ParamField {
  key: string
  label: string
  type: 'select' | 'number' | 'toggle'
  default: ParamValue
  min?: number
  max?: number
  step?: number
  options?: ParamOption[]
}

/**
 * Parameters for custom paper generation.
 * Every field here must be supported by a generator; do not add unsupported fields.
 */
export const QUESTION_PARAMS: Partial<Record<QuestionType, ParamField[]>> = {
  calculation: [
    {
      key: 'maxValue',
      label: 'Maximum Value',
      type: 'select',
      default: '100',
      options: [
        { label: 'Up to 20', value: '20' },
        { label: 'Up to 50', value: '50' },
        { label: 'Up to 100', value: '100' },
        { label: 'Up to 1000', value: '1000' },
        { label: 'Up to 10000', value: '10000' }
      ]
    },
    {
      key: 'operations',
      label: 'Operations',
      type: 'select',
      default: 'mixed',
      options: [
        { label: 'Addition', value: 'add' },
        { label: 'Subtraction', value: 'sub' },
        { label: 'Multiplication', value: 'mul' },
        { label: 'Division', value: 'div' },
        { label: 'Add & Subtract', value: 'mixed' }
      ]
    },
    {
      key: 'operands',
      label: 'Number of Operands',
      type: 'select',
      default: '2',
      options: [
        { label: '2 numbers', value: '2' },
        { label: '3 numbers', value: '3' }
      ]
    },
    {
      key: 'carry',
      label: 'Carry Requirement',
      type: 'select',
      default: 'any',
      options: [
        { label: 'Any', value: 'any' },
        { label: 'Carry required', value: 'require' },
        { label: 'No carry', value: 'forbid' }
      ]
    },
    {
      key: 'borrow',
      label: 'Borrow Requirement',
      type: 'select',
      default: 'any',
      options: [
        { label: 'Any', value: 'any' },
        { label: 'Borrow required', value: 'require' },
        { label: 'No borrow', value: 'forbid' }
      ]
    }
  ],
  single: [
    {
      key: 'optionCount',
      label: 'Number of Options',
      type: 'select',
      default: '4',
      options: [
        { label: '3', value: '3' },
        { label: '4', value: '4' }
      ]
    }
  ],
  multiple: [
    {
      key: 'optionCount',
      label: 'Number of Options',
      type: 'select',
      default: '4',
      options: [
        { label: '4', value: '4' },
        { label: '5', value: '5' }
      ]
    },
    {
      key: 'correctCount',
      label: 'Correct Options',
      type: 'select',
      default: '2',
      options: [
        { label: '2', value: '2' },
        { label: '3', value: '3' }
      ]
    }
  ],
  judge: [
    {
      key: 'trueRatio',
      label: 'Share of True Statements',
      type: 'select',
      default: '50',
      options: [
        { label: 'Half', value: '50' },
        { label: '60%', value: '60' },
        { label: '70%', value: '70' }
      ]
    }
  ],
  fill: [],
  matching: [
    {
      key: 'pairCount',
      label: 'Number of Pairs',
      type: 'select',
      default: '4',
      options: [
        { label: '4 pairs', value: '4' },
        { label: '5 pairs', value: '5' },
        { label: '6 pairs', value: '6' }
      ]
    }
  ],
  sorting: [
    {
      key: 'itemCount',
      label: 'Number of Items',
      type: 'select',
      default: '4',
      options: [
        { label: '4 items', value: '4' },
        { label: '5 items', value: '5' },
        { label: '6 items', value: '6' }
      ]
    }
  ],
  cloze: [
    {
      key: 'blankCount',
      label: 'Number of Blanks',
      type: 'select',
      default: '1',
      options: [
        { label: '1 blank', value: '1' },
        { label: '2 blanks', value: '2' }
      ]
    }
  ],
  short_answer: [
    {
      key: 'keywordCount',
      label: 'Number of Keywords',
      type: 'select',
      default: '1',
      options: [
        { label: '1', value: '1' },
        { label: '2', value: '2' },
        { label: '3', value: '3' }
      ]
    }
  ]
}

export function defaultParams(type: QuestionType): Record<string, ParamValue> {
  const params: Record<string, ParamValue> = {}
  for (const field of QUESTION_PARAMS[type] ?? []) params[field.key] = field.default
  return params
}
