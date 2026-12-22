const { app, BrowserWindow, protocol, net, shell } = require("electron");
const path = require("node:path");
const { pathToFileURL } = require("node:url");
protocol.registerSchemesAsPrivileged([
  {
    scheme: "justdrive",
    privileges: {
      standard: true,
      secure: true,
      supportFetchAPI: true,
      corsEnabled: true,
    },
  },
]);
const prefs = { contextIsolation: true, sandbox: true, nodeIntegration: false };
function create() {
  const win = new BrowserWindow({
    width: 1440,
    height: 910,
    minWidth: 750,
    minHeight: 520,
    backgroundColor: "#101720",
    autoHideMenuBar: true,
    webPreferences: prefs,
  });
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (url === "about:blank")
      return {
        action: "allow",
        overrideBrowserWindowOptions: { webPreferences: prefs },
      };
    if (
      /^https:\/\/(github\.com|www\.scne\.es|creativecommons\.org|www\.openstreetmap\.org|www\.dgt\.es)\//.test(
        url,
      )
    )
      shell.openExternal(url);
    if (url === "justdrive://local/licenses.txt")
      return {
        action: "allow",
        overrideBrowserWindowOptions: { webPreferences: prefs },
      };
    return { action: "deny" };
  });
  win.webContents.on("will-navigate", (e) => e.preventDefault());
  win.loadURL("justdrive://local/index.html");
}
app.whenReady().then(() => {
  const root = path.join(app.getAppPath(), "dist");
  protocol.handle("justdrive", (req) => {
    const url = new URL(req.url);
    const file = path.resolve(root, "." + decodeURIComponent(url.pathname));
    if (url.hostname !== "local" || !file.startsWith(root + path.sep))
      return new Response("", { status: 403 });
    return net.fetch(pathToFileURL(file).href);
  });
  create();
  app.on("activate", () => {
    if (!BrowserWindow.getAllWindows().length) create();
  });
});
app.on("window-all-closed", () => {
  if (process.platform !== "darwin") app.quit();
});
