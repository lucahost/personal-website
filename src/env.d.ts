/**
 * Types for what src/ imports that TypeScript doesn't know by itself, for `tsc --noEmit` (the root
 * tsconfig.json). `astro check` uses Astro's own types for the site.
 */

/** The project pictures (src/constants/projects.ts); the site build turns them into '' (astro.config.mjs) */
declare module '*.png' {
  const src: string
  export default src
}

declare module '*.jpg' {
  const src: string
  export default src
}

declare module '*.svg' {
  const src: string
  export default src
}

/** The build-time variables src/lib/track.ts reads (astro.config.mjs vite.envPrefix) */
interface ImportMetaEnv {
  /** The telemetry endpoint, a build argument of deploy/web/Dockerfile; unset in local and CI builds */
  readonly VITE_TRACK_ENDPOINT?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
