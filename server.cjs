'use strict';
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const { spawn } = require('node:child_process');
const { pipeline } = require('node:stream/promises');
const { Transform } = require('node:stream');
const crypto = require('node:crypto');

const ROOT = __dirname;
const HOST = '127.0.0.1';
const PORT = Number(process.env.PORT || 4173);
const MAX_UPLOAD_BYTES = 1024 * 1024 * 1024;
const PID_FILE = path.join(ROOT, '.server.pid');
const FFMPEG = process.env.FFMPEG_PATH ||
  path.join(process.env.LOCALAPPDATA || '', 'Programs', 'ffmpeg', 'ffmpeg.exe');

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon'
};

function send(res, status, body, type = 'text/plain; charset=utf-8') {
  res.writeHead(status, {
    'Content-Type': type,
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff'
  });
  res.end(body);
}

function staticFile(req, res) {
  const pathname = decodeURIComponent(new URL(req.url, 'http://' + HOST).pathname);
  const requested = pathname === '/' ? '/index.html' : pathname;
  const filePath = path.resolve(ROOT, '.' + requested);
  if (filePath !== ROOT && !filePath.startsWith(ROOT + path.sep)) {
    send(res, 403, 'Forbidden');
    return;
  }
  fs.stat(filePath, (err, stat) => {
    if (err || !stat.isFile()) {
      send(res, 404, 'Not found');
      return;
    }
    res.writeHead(200, {
      'Content-Type': MIME[path.extname(filePath).toLowerCase()] || 'application/octet-stream',
      'Content-Length': stat.size,
      'Cache-Control': 'no-cache',
      'X-Content-Type-Options': 'nosniff'
    });
    fs.createReadStream(filePath).pipe(res);
  });
}

async function renderMp4(req, res) {
  if (!fs.existsSync(FFMPEG)) {
    send(res, 503, 'FFmpeg was not found at: ' + FFMPEG);
    return;
  }

  const tempDir = await fs.promises.mkdtemp(path.join(os.tmpdir(), 'shadow-raffle-'));
  const input = path.join(tempDir, 'capture.webm');
  const output = path.join(tempDir, 'raffle-clean.mp4');
  let uploaded = 0;

  try {
    const limiter = new Transform({
      transform(chunk, encoding, callback) {
        uploaded += chunk.length;
        if (uploaded > MAX_UPLOAD_BYTES) {
          callback(new Error('Recording exceeds the 1 GB upload limit.'));
          return;
        }
        callback(null, chunk);
      }
    });

    await pipeline(req, limiter, fs.createWriteStream(input, { flags: 'wx' }));
    if (uploaded < 1024) throw new Error('Recording data is empty or incomplete.');

    const args = [
      '-hide_banner', '-loglevel', 'error', '-y',
      '-fflags', '+genpts',
      '-i', input,
      '-map', '0:v:0',
      '-map', '0:a:0?',
      '-vf', 'fps=60,scale=trunc(iw/2)*2:trunc(ih/2)*2,format=yuv420p',
      '-c:v', 'libx264',
      '-preset', 'medium',
      '-crf', '18',
      '-profile:v', 'high',
      '-pix_fmt', 'yuv420p',
      '-c:a', 'aac',
      '-b:a', '192k',
      '-movflags', '+faststart',
      '-max_muxing_queue_size', '2048',
      output
    ];

    const encode = await new Promise((resolve, reject) => {
      const child = spawn(FFMPEG, args, { windowsHide: true });
      let stderr = '';
      child.stderr.on('data', chunk => {
        stderr += chunk.toString();
        if (stderr.length > 12000) stderr = stderr.slice(-12000);
      });
      child.once('error', reject);
      child.once('close', code => {
        if (code === 0) resolve({ code, stderr });
        else reject(new Error('Software MP4 encoding failed (exit ' + code + '): ' + stderr));
      });
    });

    const stat = await fs.promises.stat(output);
    if (stat.size < 1024) throw new Error('MP4 output is empty.');
    res.writeHead(200, {
      'Content-Type': 'video/mp4',
      'Content-Length': stat.size,
      'Content-Disposition': 'attachment; filename="shadow-raffle-studio.mp4"',
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff'
    });
    const stream = fs.createReadStream(output);
    stream.on('error', error => res.destroy(error));
    stream.pipe(res);
    stream.once('close', () => fs.promises.rm(tempDir, { recursive: true, force: true }).catch(() => {}));
    res.once('close', () => {
      if (!res.writableEnded) stream.destroy();
    });
  } catch (error) {
    if (!res.headersSent) send(res, 500, error.message);
    await fs.promises.rm(tempDir, { recursive: true, force: true }).catch(() => {});
  }
}

const server = http.createServer((req, res) => {
  if (req.method === 'GET' && req.url === '/api/status') {
    send(res, 200, JSON.stringify({
      ok: true,
      ffmpeg: fs.existsSync(FFMPEG),
      encoder: 'libx264 software H.264',
      maxUploadBytes: MAX_UPLOAD_BYTES
    }), 'application/json; charset=utf-8');
    return;
  }

  if (req.method === 'POST' && req.url === '/api/render-mp4') {
    renderMp4(req, res).catch(error => {
      if (!res.headersSent) send(res, 500, error.message);
    });
    return;
  }

  if (req.method === 'GET' || req.method === 'HEAD') {
    staticFile(req, res);
    return;
  }

  send(res, 405, 'Method not allowed');
});

server.on('error', error => {
  if (error && error.code === 'EADDRINUSE') {
    console.log('Shadow Raffle Studio is already running at http://' + HOST + ':' + PORT);
    console.log('Use "npm start" to reuse the running server and open a browser tab.');
    process.exitCode = 0;
    return;
  }

  console.error('Shadow Raffle Studio server error:', error);
  process.exitCode = 1;
});

server.listen(PORT, HOST, () => {
  fs.writeFileSync(PID_FILE, String(process.pid), 'utf8');
  console.log('Shadow Raffle Studio: http://' + HOST + ':' + PORT);
  console.log('Software MP4 encoder: ' + (fs.existsSync(FFMPEG) ? 'ready' : 'FFmpeg not found'));
  console.log('Recording conversion runs locally; no media leaves this computer.');
});

function shutdown() {
  server.close(async () => {
    await fs.promises.rm(PID_FILE, { force: true }).catch(() => {});
    process.exit(0);
  });
}
process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
