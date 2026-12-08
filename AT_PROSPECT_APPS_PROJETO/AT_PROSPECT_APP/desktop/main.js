// AT PROSPECT para Windows — janela própria que serve o app em 127.0.0.1 (origem aceita pelo Worker).
const { app, BrowserWindow, shell, Menu } = require('electron');
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, 'app'), PORT = 47831;
const TYPES = {'.html':'text/html; charset=utf-8','.js':'application/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.svg':'image/svg+xml','.png':'image/png','.webmanifest':'application/manifest+json','.json':'application/json','.ico':'image/x-icon'};
const SAFE = /^(https?|mailto|tel):/i;
let win;
function startServer() {
  return new Promise(resolve => {
    const srv = http.createServer((req, res) => {
      let p = decodeURIComponent((req.url || '/').split('?')[0]); if (p === '/') p = '/index.html';
      const file = path.normalize(path.join(ROOT, p));
      if (!file.startsWith(ROOT) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); return res.end('Not found'); }
      res.writeHead(200, {'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-store'});
      fs.createReadStream(file).pipe(res);
    });
    srv.once('error', () => srv.listen(0, '127.0.0.1', () => resolve(srv.address().port)));
    srv.listen(PORT, '127.0.0.1', () => resolve(PORT));
  });
}
if (!app.requestSingleInstanceLock()) { app.quit(); } else {
  app.on('second-instance', () => { if (win) { if (win.isMinimized()) win.restore(); win.focus(); } });
  app.whenReady().then(async () => {
    app.setAppUserModelId('com.at.prospect'); Menu.setApplicationMenu(null);
    const port = await startServer(), base = 'http://127.0.0.1:' + port;
    win = new BrowserWindow({ width: 1320, height: 840, minWidth: 420, minHeight: 600, backgroundColor: '#100b18', title: 'AT PROSPECT', icon: path.join(__dirname, 'build', 'icon.png'), webPreferences: { contextIsolation: true, nodeIntegration: false, sandbox: true } });
    const external = url => { if (!url.startsWith(base) && SAFE.test(url)) shell.openExternal(url); };
    win.webContents.setWindowOpenHandler(({ url }) => { external(url); return { action: 'deny' }; });
    win.webContents.on('will-navigate', (e, url) => { if (!url.startsWith(base)) { e.preventDefault(); external(url); } });
    win.loadURL(base + '/');
  });
  app.on('window-all-closed', () => app.quit());
}
