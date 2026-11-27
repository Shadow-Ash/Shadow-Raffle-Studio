'use strict';

const fs = require('node:fs');
const path = require('node:path');
const net = require('node:net');
const { spawn } = require('node:child_process');

const ROOT = __dirname;
const HOST = '127.0.0.1';
const PORT = Number(process.env.PORT || 4173);
const URL = 'http://' + HOST + ':' + PORT;

function delay(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

async function getStatus() {
  try {
    const response = await fetch(URL + '/api/status', {
      signal: AbortSignal.timeout(1500),
      headers: { accept: 'application/json' }
    });
    if (!response.ok) return null;
    const status = await response.json();
    return status && status.ok === true ? status : null;
  } catch {
    return null;
  }
}

function isPortInUse() {
  return new Promise(resolve => {
    const socket = net.createConnection({ host: HOST, port: PORT });
    socket.setTimeout(900);
    socket.once('connect', () => {
      socket.destroy();
      resolve(true);
    });
    socket.once('timeout', () => {
      socket.destroy();
      resolve(false);
    });
    socket.once('error', () => resolve(false));
  });
}

function findChrome() {
  const candidates = [
    process.env.PROGRAMFILES && path.join(process.env.PROGRAMFILES, 'Google', 'Chrome', 'Application', 'chrome.exe'),
    process.env['PROGRAMFILES(X86)'] && path.join(process.env['PROGRAMFILES(X86)'], 'Google', 'Chrome', 'Application', 'chrome.exe'),
    process.env.LOCALAPPDATA && path.join(process.env.LOCALAPPDATA, 'Google', 'Chrome', 'Application', 'chrome.exe')
  ].filter(Boolean);

  return candidates.find(candidate => fs.existsSync(candidate)) || null;
}

function openBrowserTab() {
  if (process.platform === 'win32') {
    const chrome = findChrome();
    if (chrome) {
      const browser = spawn(chrome, [URL], {
        detached: true,
        stdio: 'ignore',
        windowsHide: true
      });
      browser.unref();
      return 'Chrome tab';
    }

    const browser = spawn('cmd.exe', ['/d', '/s', '/c', 'start', '', URL], {
      detached: true,
      stdio: 'ignore',
      windowsHide: true
    });
    browser.unref();
    return 'default browser tab';
  }

  const command = process.platform === 'darwin' ? 'open' : 'xdg-open';
  const browser = spawn(command, [URL], { detached: true, stdio: 'ignore' });
  browser.unref();
  return 'default browser tab';
}

async function ensureServer() {
  const current = await getStatus();
  if (current) return { status: current, started: false };

  if (await isPortInUse()) {
    throw new Error(
      'Port ' + PORT + ' is occupied, but the process on it is not Shadow Raffle Studio. ' +
      'It was not stopped. Check the listener with: Get-NetTCPConnection -LocalPort ' + PORT
    );
  }

  const logPath = path.join(ROOT, 'shadow-raffle.log');
  const logFd = fs.openSync(logPath, 'a');
  let child;

  try {
    child = spawn(process.execPath, [path.join(ROOT, 'server.cjs')], {
      cwd: ROOT,
      detached: true,
      stdio: ['ignore', logFd, logFd],
      windowsHide: true,
      env: process.env
    });
    child.unref();
  } finally {
    fs.closeSync(logFd);
  }

  for (let attempt = 0; attempt < 40; attempt++) {
    await delay(250);
    const status = await getStatus();
    if (status) return { status, started: true };
    if (child && child.exitCode !== null) break;
  }

  const logTail = fs.existsSync(logPath)
    ? fs.readFileSync(logPath, 'utf8').slice(-1800)
    : '';
  throw new Error(
    'Shadow Raffle Studio did not become ready at ' + URL +
    (logTail ? '\nServer log:\n' + logTail : '\nCheck Node.js and FFmpeg.')
  );
}

(async () => {
  try {
    const result = await ensureServer();
    const browserName = openBrowserTab();

    console.log(
      'Shadow Raffle Studio is ready at ' + URL +
      '\nServer: ' + (result.started ? 'started' : 'already running; reused existing process') +
      '\nBrowser: opened in a new tab (' + browserName + ')' +
      '\nMP4 encoder: ' + (result.status.ffmpeg ? 'ready (FFmpeg/libx264)' : 'not found; WebM fallback only')
    );
  } catch (error) {
    console.error('Could not start Shadow Raffle Studio:\n' + error.message);
    process.exitCode = 1;
  }
})();
