import { spawn } from 'node:child_process'
import { copyFile, mkdir, readdir, rm } from 'node:fs/promises'
import path from 'node:path'
import process from 'node:process'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('../', import.meta.url))
const cli = path.join(root, 'node_modules', '@playwright', 'test', 'cli.js')
const blobRoot = path.join(root, 'blob-report')
const parallelDir = path.join(blobRoot, 'parallel')
const serialDir = path.join(blobRoot, 'serial')
const mergedDir = path.join(blobRoot, 'merged')

async function runPlaywright(args, blobOutputDir) {
  return new Promise((resolve) => {
    const child = spawn(process.execPath, [cli, ...args], {
      cwd: root,
      env: {
        ...process.env,
        ...(blobOutputDir ? { PLAYWRIGHT_BLOB_OUTPUT_DIR: blobOutputDir } : {}),
      },
      stdio: 'inherit',
    })

    child.once('error', (error) => {
      console.error(error)
      resolve(1)
    })
    child.once('close', (code) => resolve(code ?? 1))
  })
}

await rm(blobRoot, { recursive: true, force: true })
await mkdir(blobRoot, { recursive: true })

// Run the regular browser matrix first, then the database-backed tests serially.
const serialDbOnly = process.argv.includes('--serial-db-only')
const parallelExit = serialDbOnly
  ? 0
  : await runPlaywright(
      ['test', '--grep-invert', '@serial-db', '--reporter=blob'],
      parallelDir,
    )
const serialExit = await runPlaywright(
  ['test', '--grep', '@serial-db', '--workers=1', '--reporter=blob'],
  serialDir,
)

await mkdir(mergedDir, { recursive: true })
let archiveCount = 0

for (const [label, directory] of [
  ['parallel', parallelDir],
  ['serial', serialDir],
]) {
  let files = []
  try {
    files = await readdir(directory)
  } catch {
    // Keep merging any report the other phase produced.
  }

  for (const file of files.filter((name) => name.endsWith('.zip'))) {
    await copyFile(path.join(directory, file), path.join(mergedDir, `${label}-${file}`))
    archiveCount += 1
  }
}

const mergeExit = archiveCount
  ? await runPlaywright(['merge-reports', '--reporter=html', mergedDir])
  : 1

if (!archiveCount) {
  console.error('No Playwright Blob reports were produced.')
}
if (parallelExit || serialExit || mergeExit) {
  process.exitCode = 1
}
