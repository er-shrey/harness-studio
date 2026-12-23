import type { SkillData } from './types'

/** Claude models a step can run on. `alias` is what the Agent tool's `model` parameter takes. */
export const MODELS = [
  { id: 'claude-opus-5-5', label: 'Opus 5.5', alias: 'opus', hint: 'default' },
  { id: 'claude-fable-5-2', label: 'Fable 5.2', alias: 'fable', hint: '' },
  { id: 'claude-sonnet-5-5', label: 'Sonnet 5.5', alias: 'sonnet', hint: 'balanced' },
  { id: 'claude-haiku-5-5', label: 'Haiku 5.5', alias: 'haiku', hint: 'fastest, for low-thinking steps' },
] as const

export type ModelId = (typeof MODELS)[number]['id']
export type ModelInfo = (typeof MODELS)[number]

export const DEFAULT_MODEL: ModelId = 'claude-opus-5-5'

export const modelInfo = (id?: string): ModelInfo => MODELS.find((m) => m.id === id) ?? MODELS[0]

/** The model a skill runs on. Skills saved before models existed run on the default. */
export const modelOf = (d: Pick<SkillData, 'model'>): ModelInfo => modelInfo(d.model ?? DEFAULT_MODEL)

/**
 * Read a model from frontmatter or an exported SKILL.md: a full id, an alias ("haiku"),
 * a label ("Haiku 5.5") or a line like "Haiku 5.5 (`claude-haiku-5-5`)".
 */
export function parseModel(text: unknown): ModelId | undefined {
  if (typeof text !== 'string') return undefined
  const t = text.toLowerCase()
  const exact = MODELS.find((m) => t.includes(m.id))
  if (exact) return exact.id
  return MODELS.find((m) => new RegExp(`\\b${m.alias}\\b`).test(t))?.id
}
