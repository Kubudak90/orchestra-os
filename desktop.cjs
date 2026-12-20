const { app, BrowserWindow, dialog, shell } = require("electron");
let api;
app.whenReady().then(async () => {
  const server = await import("./server.ts");
  const win = new BrowserWindow({
    width: 1440,
    height: 940,
    webPreferences: {
      sandbox: true,
      contextIsolation: true,
      nodeIntegration: false,
    },
  });
  const result = await server.start(0, async (mode) => {
    const pick = await dialog.showOpenDialog(
      win,
      mode === "folder"
        ? {
            title: "Yalnız Babuş teslim klasörünü seç",
            properties: ["openDirectory"],
          }
        : {
            title: "Teslim ZIP dosyasını seç",
            properties: ["openFile"],
            filters: [{ name: "ZIP", extensions: ["zip"] }],
          },
    );
    return pick.canceled ? undefined : pick.filePaths[0];
  });
  api = result.api;
  const { markets } = await import("./channels.ts");
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (Object.values(markets).some((m) => new URL(m[1]).href === url))
      void shell.openExternal(url);
    return { action: "deny" };
  });
  win.webContents.on("will-navigate", (e) => e.preventDefault());
  await win.loadURL(result.url);
});
app.on("window-all-closed", () => {
  api?.close();
  app.quit();
});
