export const PROJECT_LINKS = {
  github: 'https://github.com/namchokGithub/mindsmoon',
  releases: 'https://github.com/namchokGithub/mindsmoon/releases',
  changelog: 'https://github.com/namchokGithub/mindsmoon/commits/main',
  license: 'https://github.com/namchokGithub/mindsmoon/blob/main/LICENSE',
  linkedin: 'https://www.linkedin.com/in/namchok-singhachai',
} as const

export function GitHubIcon({ className = 'size-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={`fill-current ${className}`}>
      <path d="M12 2C6.48 2 2 6.58 2 12.26c0 4.54 2.87 8.39 6.84 9.75.5.09.68-.22.68-.49 0-.24-.01-.88-.01-1.73-2.78.62-3.37-1.37-3.37-1.37-.45-1.18-1.11-1.5-1.11-1.5-.91-.64.07-.63.07-.63 1 .07 1.53 1.06 1.53 1.06.89 1.57 2.34 1.12 2.91.85.09-.66.35-1.12.63-1.37-2.22-.26-4.56-1.14-4.56-5.08 0-1.12.39-2.04 1.03-2.76-.1-.26-.45-1.31.1-2.72 0 0 .84-.28 2.75 1.05A9.35 9.35 0 0 1 12 6.84c.85 0 1.71.12 2.51.35 1.91-1.33 2.75-1.05 2.75-1.05.55 1.41.2 2.46.1 2.72.64.72 1.03 1.64 1.03 2.76 0 3.95-2.34 4.82-4.57 5.07.36.32.68.94.68 1.9 0 1.37-.01 2.48-.01 2.82 0 .27.18.59.69.49A10.27 10.27 0 0 0 22 12.26C22 6.58 17.52 2 12 2Z" />
    </svg>
  )
}

export function LinkedInIcon({ className = 'size-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={`fill-current ${className}`}>
      <path d="M19 3A2 2 0 0 1 21 5v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.75M6.88 8.56a1.68 1.68 0 0 0 1.68-1.68c0-.93-.75-1.69-1.68-1.69a1.69 1.69 0 0 0-1.69 1.69c0 .93.76 1.68 1.69 1.68m1.39 9.94v-8.37H5.5v8.37h2.77Z" />
    </svg>
  )
}

export function ExternalLinkIcon({ className = 'size-3' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 16 16"
      aria-hidden="true"
      className={`fill-none stroke-current ${className}`}
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M6 3.5h6.5V10M12.5 3.5 4 12" />
    </svg>
  )
}

/** Compact GitHub and LinkedIn icon links for the main footer bar. */
export function FooterSocialLinks() {
  return (
    <div className="flex shrink-0 items-center gap-0.5 max-md:ml-auto">
      <span aria-hidden="true" className="mr-1 hidden h-4 w-px bg-border/70 lg:block" />
      <a
        href={PROJECT_LINKS.github}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="MindsMoon on GitHub"
        className="tooltip-end grid size-9 place-items-center rounded-full text-secondary transition-colors hover:bg-elevated hover:text-highlight"
      >
        <GitHubIcon className="size-4" />
      </a>
      <a
        href={PROJECT_LINKS.linkedin}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Namchok Singhachai on LinkedIn"
        className="tooltip-end grid size-9 place-items-center rounded-full text-secondary transition-colors hover:bg-elevated hover:text-highlight"
      >
        <LinkedInIcon className="size-4" />
      </a>
    </div>
  )
}
