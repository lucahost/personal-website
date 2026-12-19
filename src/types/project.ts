/**
 * Project-related TypeScript interfaces and types
 * @module types/project
 */

export type ProjectCategory = 'web' | 'mobile' | 'research' | 'game'

export interface Project {
  id: string
  title: string
  year: string
  description: string
  /** One plain line for the project rows (site/), no closing full stop */
  summary: string
  image: string
  technologies: readonly string[]
  category: ProjectCategory
  githubUrl?: string
  liveUrl?: string
  pdfUrl?: string
  featured?: boolean
}
