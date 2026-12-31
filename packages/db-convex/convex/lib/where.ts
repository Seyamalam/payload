export type Operator =
  | 'all'
  | 'contains'
  | 'equals'
  | 'exists'
  | 'greater_than'
  | 'greater_than_equal'
  | 'in'
  | 'intersects'
  | 'less_than'
  | 'less_than_equal'
  | 'like'
  | 'near'
  | 'not_equals'
  | 'not_in'
  | 'not_like'
  | 'within'

export type Where = {
  and?: Where[]
  or?: Where[]
} & {
  [path: string]:
    | {
        [operator in Operator]?: unknown
      }
    | Where
}

export type PayloadDoc = Record<string, unknown>

const GEO_OPERATORS: Operator[] = ['intersects', 'near', 'within']

function isWhereBranch(value: unknown): value is Where {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function resolvePath(doc: PayloadDoc, path: string): unknown[] {
  const segments = path.split('.')
  let current: unknown[] = [doc]

  for (const segment of segments) {
    const next: unknown[] = []

    for (const item of current) {
      if (item === null || item === undefined) {
        continue
      }

      if (Array.isArray(item)) {
        for (const element of item) {
          if (isWhereBranch(element) && segment in element) {
            next.push(element[segment])
          }
        }
      } else if (isWhereBranch(item) && segment in item) {
        next.push(item[segment])
      }
    }

    current = next
  }

  return current
}

function compareValues(a: unknown, b: unknown): number {
  if (typeof a === 'number' && typeof b === 'number') {
    return a - b
  }

  const aString = String(a)
  const bString = String(b)

  return aString < bString ? -1 : aString > bString ? 1 : 0
}

function evaluateOperator(values: unknown[], operator: Operator, operand: unknown): boolean {
  switch (operator) {
    case 'all':
      if (!Array.isArray(operand)) {
        return false
      }

      return operand.every((expected) => values.some((value) => equalsValue(value, expected)))
    case 'contains':
    case 'like': {
      const needle = String(operand).toLowerCase()

      return values.some((value) => String(value ?? '').toLowerCase().includes(needle))
    }
    case 'equals':
      return values.some((value) => equalsValue(value, operand))
    case 'exists':
      return operand ? values.length > 0 : values.length === 0
    case 'greater_than':
      return values.some((value) => value != null && compareValues(value, operand) > 0)
    case 'greater_than_equal':
      return values.some((value) => value != null && compareValues(value, operand) >= 0)
    case 'in':
      if (!Array.isArray(operand)) {
        return false
      }

      return values.some((value) => operand.some((entry) => equalsValue(value, entry)))
    case 'less_than':
      return values.some((value) => value != null && compareValues(value, operand) < 0)
    case 'less_than_equal':
      return values.some((value) => value != null && compareValues(value, operand) <= 0)
    case 'not_equals':
      return !values.some((value) => equalsValue(value, operand))
    case 'not_in':
      if (!Array.isArray(operand)) {
        return true
      }

      return !values.some((value) => operand.some((entry) => equalsValue(value, entry)))
    case 'not_like': {
      const needle = String(operand).toLowerCase()

      return !values.some((value) => String(value ?? '').toLowerCase().includes(needle))
    }
    default:
      throw new Error(`Operator ${operator} is not supported by the Convex adapter`)
  }
}

function equalsValue(value: unknown, expected: unknown): boolean {
  if (value === expected) {
    return true
  }

  if (value === null || value === undefined) {
    return expected === null
  }

  if (typeof value === 'object' && typeof expected === 'object') {
    return JSON.stringify(value) === JSON.stringify(expected)
  }

  return false
}

export function matchesWhere(doc: PayloadDoc, where?: Where): boolean {
  if (!where) {
    return true
  }

  for (const [key, value] of Object.entries(where)) {
    if (key === 'and') {
      const conditions = (value as Where[]) ?? []

      if (!conditions.every((condition) => matchesWhere(doc, condition))) {
        return false
      }

      continue
    }

    if (key === 'or') {
      const conditions = (value as Where[]) ?? []

      if (conditions.length > 0 && !conditions.some((condition) => matchesWhere(doc, condition))) {
        return false
      }

      continue
    }

    if (!isWhereBranch(value)) {
      continue
    }

    const values = resolvePath(doc, key)

    for (const [operator, operand] of Object.entries(value)) {
      if (GEO_OPERATORS.includes(operator as Operator)) {
        throw new Error(`Geo operator ${operator} is not supported by the Convex adapter`)
      }

      if (!evaluateOperator(values, operator as Operator, operand)) {
        return false
      }
    }
  }

  return true
}

export function sortDocs(docs: PayloadDoc[], sort?: string): PayloadDoc[] {
  if (!sort) {
    return docs
  }

  const descending = sort.startsWith('-')
  const path = descending ? sort.slice(1) : sort

  return [...docs].sort((a, b) => {
    const aValue = resolvePath(a, path)[0]
    const bValue = resolvePath(b, path)[0]

    if (aValue === undefined || aValue === null) {
      return 1
    }

    if (bValue === undefined || bValue === null) {
      return -1
    }

    const result = compareValues(aValue, bValue)

    return descending ? -result : result
  })
}
