


// const { app, BrowserWindow } = require("electron");
// const path = require("path");

// // 1. सबसे पहले ऐप आईडी सेट करें (यह package.json के appId से मैच होनी चाहिए)
// app.setAppUserModelId("com.bitai.employee"); 

// function createWindow() {
//   const win = new BrowserWindow({
//     width: 1400,
//     height: 900,
//     autoHideMenuBar: true,
//     webPreferences: {
//       contextIsolation: true,
//       nodeIntegration: false,
//     },
//   });

//   if (app.isPackaged) {
//     const indexPath = path.join(__dirname, "build", "index.html");
    
//     win.loadFile(indexPath).catch(() => {
//       win.loadFile(path.join(__dirname, "index.html"));
//     });

//     win.webContents.openDevTools();
    
//   } else {
//     win.loadURL("http://localhost:3000");
//   }
// }

// // 2. जब ऐप रेडी हो जाए
// app.whenReady().then(() => {
//   createWindow();
// });

// app.on("window-all-closed", () => {
//   if (process.platform !== "darwin") app.quit();
// });


const { app, BrowserWindow, ipcMain } = require("electron");
const path = require("path");

app.setAppUserModelId("com.bitai.employee"); 

let win; // विंडो को ग्लोबल रखें ताकि इसे कहीं से भी एक्सेस किया जा सके

function createWindow() {
  win = new BrowserWindow({
    width: 1400,
    height: 900,
    autoHideMenuBar: true,
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      preload: path.join(__dirname, "preload.js") // <-- प्रीलोड फ़ाइल की आवश्यकता होगी (नीचे स्टेप 2 में देखें)
    },
  });

  if (app.isPackaged) {
    const indexPath = path.join(__dirname, "build", "index.html");
    win.loadFile(indexPath).catch(() => {
      win.loadFile(path.join(__dirname, "index.html"));
    });
    win.webContents.openDevTools();
  } else {
    win.loadURL("http://localhost:3000");
  }
}

// 🤝 फ्रंटएंड से नोटिफिकेशन ट्रिगर और क्लिक हैंडल करने के लिए IPC इंवेंट
ipcMain.on("focus-window", () => {
  if (win) {
    if (win.isMinimized()) win.restore(); // अगर मिनिमाइज है तो रिस्टोर करें
    win.focus();                          // विंडो पर फोकस लाएं
    win.show();                           // स्क्रीन पर सामने दिखाएं
  }
});

app.whenReady().then(() => {
  createWindow();
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") app.quit();
});