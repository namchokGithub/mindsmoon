import { readFileSync } from 'node:fs'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

const pkg = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8')) as {
  version: string
  license?: string
}
const licenseText = readFileSync(new URL('./LICENSE', import.meta.url), 'utf8')
const licenseTitle = licenseText.split(/\r?\n/, 1)[0]?.trim() || pkg.license || 'MIT License'

export default defineConfig({
  // Relative, so that the site also works in a folder, as on GitHub Pages.
  base: './',
  plugins: [react(), tailwindcss()],
  define: {
    __APP_VERSION__: JSON.stringify(pkg.version),
    __APP_LICENSE__: JSON.stringify(licenseTitle),
  },
  // Several tests go through every month from 1900 to 2100, which takes GitHub's runners over 5 seconds.
  test: { testTimeout: 30_000 },
})
