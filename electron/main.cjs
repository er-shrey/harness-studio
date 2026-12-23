// Harness Studio desktop shell: the same web app, served from the built dist/ folder
// over a private app:// scheme so IndexedDB, crypto.randomUUID and file pickers all work
// as they do on localhost. Set HARNESS_DEV_URL to load the Vite dev server instead.
const { app, BrowserWindow, Menu, nativeTheme, net, protocol, shell } = require('electron')
const fs = require('node:fs')
const path = require('node:path')
const { pathToFileURL } = require('node:url')

const SCHEME = 'app'
const ORIGIN = `${SCHEME}://studio`
const DIST = path.join(__dirname, '..', 'dist')
const DEV_URL = process.env.HARNESS_DEV_URL
const START_URL = DEV_URL || `${ORIGIN}/`

protocol.registerSchemesAsPrivileged([
  { scheme: SCHEME, privileges: { standard: true, secure: true, supportFetchAPI: true, stream: true } },
])

// One window per app; a second launch focuses the first.
if (!app.requestSingleInstanceLock()) app.quit()

function serveDist() {
  protocol.handle(SCHEME, (request) => {
    const { pathname } = new URL(request.url)
    let file = path.normalize(path.join(DIST, decodeURIComponent(pathname)))
    if (file !== DIST && !file.startsWith(DIST + path.sep)) return new Response('Not found', { status: 404 })
    if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) file = path.join(DIST, 'index.html')
    return net.fetch(pathToFileURL(file).toString())
  })
}

const isOwnPage = (url) => url.startsWith(START_URL) || url.startsWith(ORIGIN)

function createWindow() {
  const win = new BrowserWindow({
    width: 1440,
    height: 900,
    minWidth: 900,
    minHeight: 600,
    title: 'Harness Studio',
    backgroundColor: nativeTheme.shouldUseDarkColors ? '#12141c' : '#f6f7fb',
    show: false,
    webPreferences: { contextIsolation: true, nodeIntegration: false, sandbox: true },
  })
  win.once('ready-to-show', () => win.show())

  // Links to the web open in the default browser; the app never navigates away from itself.
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https?:\/\//.test(url)) shell.openExternal(url)
    return { action: 'deny' }
  })
  win.webContents.on('will-navigate', (event, url) => {
    if (isOwnPage(url)) return
    event.preventDefault()
    if (/^https?:\/\//.test(url)) shell.openExternal(url)
  })

  win.loadURL(START_URL)
  return win
}

app.on('second-instance', () => {
  const [win] = BrowserWindow.getAllWindows()
  if (win) {
    if (win.isMinimized()) win.restore()
    win.focus()
  }
})

app.whenReady().then(() => {
  app.setName('Harness Studio')
  if (!DEV_URL) serveDist()
  if (process.platform === 'darwin') Menu.setApplicationMenu(Menu.buildFromTemplate(macMenu()))
  createWindow()
  app.on('activate', () => {
    if (!BrowserWindow.getAllWindows().length) createWindow()
  })
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit()
})

function macMenu() {
  return [
    { role: 'appMenu' },
    { role: 'editMenu' },
    {
      label: 'View',
      submenu: [
        { role: 'reload' },
        { role: 'toggleDevTools' },
        { type: 'separator' },
        { role: 'resetZoom' },
        { role: 'zoomIn' },
        { role: 'zoomOut' },
        { type: 'separator' },
        { role: 'togglefullscreen' },
      ],
    },
    { role: 'windowMenu' },
    {
      role: 'help',
      submenu: [
        {
          label: 'Harness Studio on GitHub',
          click: () => shell.openExternal('https://github.com/er-shrey/harness-studio'),
        },
      ],
    },
  ]
}
