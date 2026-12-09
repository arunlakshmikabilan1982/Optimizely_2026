import type { SeoExperience } from '@/lib/optimizely/types/generated'

export interface Grid {
  key: string
  rows?: Row[]
}

export interface Row {
  key: string
  columns?: Column[]
}

export interface Column {
  key: string
  elements?: ExperienceElement[]
}

export interface ExperienceElement {
  key: string
  displaySettings?: {
    value: string
    key: string
  }[]
  // Visual Builder JSON supplies heterogeneous block shapes.
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  component?: any
}

export interface VisualBuilderNode {
  nodeType: 'section' | 'component'
  key: string
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  component?: any
  rows?: Row[]
}

export type SafeVisualBuilderExperience = {
  composition?: {
    nodes?: VisualBuilderNode[]
  }
} & SeoExperience
