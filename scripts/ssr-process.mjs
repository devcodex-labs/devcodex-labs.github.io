import { fork } from 'node:child_process'
import { once } from 'node:events'
import { createServer } from 'node:net'
import { createInterface } from 'node:readline'
import { fileURLToPath } from 'node:url'

const host = '127.0.0.1'

function exitDetails(code, signal) {
  return 'code=' + code + ', signal=' + signal
}

async function stopSsr(child, done) {
  let ipcError
  if (child.connected) child.send('shutdown', error => { ipcError = error })
  const timer = setTimeout(() => child.kill(), 10000)
  try {
    const { code, signal } = await done
    if (code !== 0 || signal || ipcError) {
      throw new Error('Vext shutdown failed: ' + exitDetails(code, signal), { cause: ipcError })
    }
  } finally {
    clearTimeout(timer)
  }
}

export async function withSsr(callback) {
  const probe = createServer()
  probe.listen(0, host)
  await once(probe, 'listening')
  const { port } = probe.address()
  await new Promise((resolve, reject) => probe.close(error => error ? reject(error) : resolve()))

  const origin = 'http://' + host + ':' + port
  const child = fork(fileURLToPath(new URL('./start-ssr.mjs', import.meta.url)), [
    'start', '--host', host, '--port', String(port), '--port-conflict', 'error', '--config', 'production',
  ], {
    cwd: fileURLToPath(new URL('../', import.meta.url)),
    env: { ...process.env, DEVCODEX_SSR_SMOKE: '1' },
    stdio: ['ignore', 'pipe', 'inherit', 'ipc'],
  })
  const done = new Promise(resolve => child.once('close', (code, signal) => resolve({ code, signal })))
  const lines = createInterface({ input: child.stdout })
  const startup = new AbortController()
  const timer = setTimeout(() => startup.abort(), 20000)
  const ready = new Promise((resolve, reject) => {
    child.once('error', reject)
    child.once('exit', (code, signal) => reject(new Error('Vext exited before ready: ' + exitDetails(code, signal))))
    startup.signal.addEventListener('abort', () => reject(new Error('Vext startup timed out')), { once: true })
    lines.on('line', line => {
      console.log(line)
      if (line.startsWith('[vextjs] ready on ' + origin + ' ')) resolve()
    })
  })

  let failed = false
  try {
    await ready
    clearTimeout(timer)
    return await callback(origin)
  } catch (error) {
    failed = true
    throw error
  } finally {
    clearTimeout(timer)
    try {
      await stopSsr(child, done)
      console.log('Vext stopped (exit 0): ' + origin)
    } catch (cleanupError) {
      if (!failed) throw cleanupError
      console.error('Secondary SSR cleanup failure:', cleanupError)
    } finally {
      lines.close()
    }
  }
}
