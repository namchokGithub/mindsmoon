import { readFileSync } from 'node:fs'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

const pkg = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8')) as {
  version: string
  license?: string
}
const licenseText = readFileSync(new URL('./LICENSE', import.meta.url), 'utf8')
const licenseTitle = licenseText.split(/\r?\n/, 1)[0]?.trim() || pkg.license || 'MIT License'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  define: {
    __APP_VERSION__: JSON.stringify(pkg.version),
    __APP_LICENSE__: JSON.stringify(licenseTitle),
  },
})
