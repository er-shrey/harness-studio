// Run the desktop app against the Vite dev server, with hot reload.
import { spawn } from 'node:child_process'
import electron from 'electron'
import { createServer } from 'vite'

const server = await createServer({ server: { port: 5180, strictPort: false } })
await server.listen()
const url = server.resolvedUrls.local[0]
console.log(`Vite dev server on ${url}`)

const child = spawn(electron, ['.'], { stdio: 'inherit', env: { ...process.env, HARNESS_DEV_URL: url } })
child.on('exit', async (code) => {
  await server.close()
  process.exit(code ?? 0)
})
