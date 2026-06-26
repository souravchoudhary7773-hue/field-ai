/**
 * main.js — Electron main process entrypoint
 *
 * Serves the Expo web export via a local HTTP server.
 * This is the most reliable approach for binary assets (fonts, images)
 * in packaged Electron apps — avoids any encoding/protocol issues.
 */
const { app, BrowserWindow, ipcMain } = require('electron');
const path = require('path');
const http = require('http');
const fs = require('fs');
const https = require('https');

// ─── MIME Types ───────────────────────────────────────────────────────────────
const MIME_TYPES = {
  '.html':  'text/html; charset=utf-8',
  '.js':    'text/javascript; charset=utf-8',
  '.mjs':   'text/javascript; charset=utf-8',
  '.css':   'text/css; charset=utf-8',
  '.json':  'application/json; charset=utf-8',
  '.svg':   'image/svg+xml',
  '.png':   'image/png',
  '.jpg':   'image/jpeg',
  '.jpeg':  'image/jpeg',
  '.gif':   'image/gif',
  '.ico':   'image/x-icon',
  '.webp':  'image/webp',
  '.ttf':   'font/ttf',
  '.otf':   'font/otf',
  '.woff':  'font/woff',
  '.woff2': 'font/woff2',
  '.wasm':  'application/wasm',
};

let httpServer = null;

// ─── Start local HTTP server ──────────────────────────────────────────────────
// Note: fs.readFile returns a Buffer. Node's http.ServerResponse.end(Buffer)
// sends raw bytes with NO re-encoding — fonts/images are served perfectly.
function startServer(distDir, callback) {
  const PREFERRED_PORT = 23045;

  function tryListen(port) {
    const server = http.createServer((req, res) => {
      let reqPath = req.url.split('?')[0].split('#')[0];
      reqPath = decodeURIComponent(reqPath);

      let filePath = path.join(distDir, reqPath === '/' ? 'index.html' : reqPath);

      // SPA fallback — if file doesn't exist, serve index.html
      if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
        filePath = path.join(distDir, 'index.html');
      }

      const ext = path.extname(filePath).toLowerCase();
      const contentType = MIME_TYPES[ext] || 'application/octet-stream';

      // Read file as raw Buffer — guaranteed binary-safe for ALL file types
      fs.readFile(filePath, (err, data) => {
        if (err) {
          res.writeHead(404);
          res.end('Not Found');
          return;
        }
        res.writeHead(200, {
          'Content-Type': contentType,
          'Content-Length': data.length,
          'Cache-Control': 'no-cache',
        });
        res.end(data); // ← Buffer passed directly, no UTF-8 conversion
      });
    });

    server.once('error', (err) => {
      if (err.code === 'EADDRINUSE') {
        console.log(`[Field AI] Port ${port} is in use, trying ${port + 1}...`);
        tryListen(port + 1);
      } else {
        console.error('[Field AI] Server error:', err);
      }
    });

    server.listen(port, '127.0.0.1', () => {
      httpServer = server;
      console.log(`[Field AI] Serving ${distDir} on http://127.0.0.1:${port}`);
      callback(port);
    });
  }

  tryListen(PREFERRED_PORT);
}

// ─── Create Window ────────────────────────────────────────────────────────────
function createWindow() {
  // With asar:false, __dirname always points to the real app folder on disk
  // (both in development and in the packaged .app)
  const distDir = path.join(__dirname, 'dist');
  const hasApp = fs.existsSync(path.join(distDir, 'index.html'));

  console.log('[Field AI] distDir:', distDir, '| found:', hasApp);

  const win = new BrowserWindow({
    width: 1280,
    height: 820,
    minWidth: 800,
    minHeight: 600,
    title: 'Field AI',
    backgroundColor: '#121212',
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      sandbox: false,
      webSecurity: true,
      preload: path.join(__dirname, 'preload.js'),
    },
    autoHideMenuBar: true,
  });

  // Open DevTools in development if needed
  // win.webContents.openDevTools();

  // Print all renderer console messages to main process output
  win.webContents.on('console-message', (event, level, message, line, sourceId) => {
    console.log(`[Renderer Console] [Level ${level}] ${message} (${sourceId}:${line})`);
  });

  win.webContents.on('did-finish-load', () =>
    console.log('[Field AI] ✅ Page loaded!')
  );
  win.webContents.on('did-fail-load', (_e, code, desc, url) =>
    console.error('[Field AI] ❌ Load failed:', code, desc, url)
  );

  if (hasApp) {
    startServer(distDir, (port) => {
      win.loadURL(`http://127.0.0.1:${port}`).catch((err) =>
        console.error('[Field AI] loadURL failed:', err)
      );
    });
  } else {
    const msg = `<h2 style="color:white;background:#121212;font-family:sans-serif;padding:40px">
      ⚠️ App bundle not found at: ${distDir}
    </h2>`;
    win.loadURL(`data:text/html;charset=utf-8,${encodeURIComponent(msg)}`);
  }
}

// ─── App Lifecycle ────────────────────────────────────────────────────────────
app.whenReady().then(() => {
  createWindow();
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (httpServer) httpServer.close();
  if (process.platform !== 'darwin') app.quit();
});

// ─── IPC Handlers for local model downloading and execution ──────────────────
const modelsDir = path.join(app.getPath('userData'), 'models');
if (!fs.existsSync(modelsDir)) {
  fs.mkdirSync(modelsDir, { recursive: true });
}

// 1. Check if model file exists on disk
ipcMain.handle('check-model-exists', async (event, filename) => {
  const modelPath = path.join(modelsDir, filename);
  return fs.existsSync(modelPath);
});

// 2. Download model file with progress tracking
let activeDownloadRequest = null;
ipcMain.on('download-model', (event, { url, filename }) => {
  const modelPath = path.join(modelsDir, filename);
  const tempPath = modelPath + '.download';

  const webContents = event.sender;
  const file = fs.createWriteStream(tempPath);

  function get(requestUrl) {
    const urlObj = new URL(requestUrl);
    const options = {
      protocol: urlObj.protocol,
      hostname: urlObj.hostname,
      port: urlObj.port,
      path: urlObj.pathname + urlObj.search,
      headers: {
        'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125.0.0.0 Safari/537.36'
      }
    };

    activeDownloadRequest = https.get(options, (response) => {
      // Handle HTTP redirects (common on Hugging Face / CDN hosts)
      if (response.statusCode >= 300 && response.statusCode < 400 && response.headers.location) {
        const nextUrl = new URL(response.headers.location, requestUrl).toString();
        get(nextUrl);
        return;
      }

      if (response.statusCode !== 200) {
        webContents.send('download-error', `HTTP Error ${response.statusCode}`);
        file.close();
        fs.unlink(tempPath, () => {});
        return;
      }

      const totalBytes = parseInt(response.headers['content-length'], 10) || 0;
      let writtenBytes = 0;

      response.on('data', (chunk) => {
        writtenBytes += chunk.length;
        if (totalBytes > 0) {
          webContents.send('download-progress', writtenBytes / totalBytes);
        }
      });

      response.pipe(file);

      file.on('finish', () => {
        file.close();
        fs.rename(tempPath, modelPath, (err) => {
          if (err) {
            webContents.send('download-error', err.message);
          } else {
            webContents.send('download-complete');
          }
        });
      });
    });

    activeDownloadRequest.on('error', (err) => {
      file.close();
      fs.unlink(tempPath, () => {});
      webContents.send('download-error', err.message);
    });
  }

  get(url);
});

// 3. Inference running via node-llama-cpp
let activeSession = null;
let activeLlama = null;
let activeAbortController = null;

ipcMain.on('generate-llm', async (event, { prompt, filename }) => {
  const webContents = event.sender;
  const modelPath = path.join(modelsDir, filename);

  if (!fs.existsSync(modelPath)) {
    webContents.send('llm-error', 'Model file not found. Please download it first.');
    return;
  }

  try {
    const { getLlama, LlamaChatSession } = await import('node-llama-cpp');

    if (!activeLlama) {
      activeLlama = await getLlama();
    }

    const model = await activeLlama.loadModel({ modelPath });
    const context = await model.createContext();
    activeSession = new LlamaChatSession({
      contextSequence: context.getSequence()
    });
    
    activeAbortController = new AbortController();

    await activeSession.prompt(prompt, {
      signal: activeAbortController.signal,
      onTextChunk: (text) => {
        webContents.send('llm-token', text);
      }
    });

    webContents.send('llm-complete');
  } catch (err) {
    if (activeAbortController && activeAbortController.signal.aborted) {
      // Aborted by user, don't send error
      return;
    }
    webContents.send('llm-error', err.message);
  } finally {
    activeAbortController = null;
  }
});

// 4. Stop running generation
ipcMain.on('stop-llm', () => {
  if (activeAbortController) {
    activeAbortController.abort();
    activeAbortController = null;
  }
});
