import { readFile, rm } from 'node:fs/promises'
import { pathToFileURL } from 'node:url'

export const readyMarker = new URL('../.candidate-ready', import.meta.url)

export function invalidateCandidate(marker = readyMarker) {
  return rm(marker, { force: true })
}

export function readCandidateToken() {
  return readFile(readyMarker, 'utf8').catch(error => {
    if (error.code !== 'ENOENT') throw error
  })
}

// npm run build clears readiness before starting the compiler.
if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  await invalidateCandidate()
}
