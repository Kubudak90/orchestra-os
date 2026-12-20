const { app, BrowserWindow } = require("electron");
let api;
app.whenReady().then(async () => {
  const server = await import("./server.ts");
  const result = await server.start(0);
  api = result.api;
  const win = new BrowserWindow({
    width: 1440,
    height: 940,
    webPreferences: {
      sandbox: true,
      contextIsolation: true,
      nodeIntegration: false,
    },
  });
  win.webContents.setWindowOpenHandler(() => ({ action: "deny" }));
  win.webContents.on("will-navigate", (e) => e.preventDefault());
  await win.loadURL(result.url);
});
app.on("window-all-closed", () => {
  api?.close();
  app.quit();
});
