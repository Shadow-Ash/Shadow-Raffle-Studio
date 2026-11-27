# Shadow Raffle Studio

A local-first weighted raffle wheel for live giveaways.

Each ticket receives one equal-angle position on the wheel. A participant with multiple entries gets evenly distributed ticket positions. The winner is selected uniformly from the complete ticket pool.

## Requirements

- Node.js 18 or newer
- FFmpeg with the libx264 encoder (for MP4 export)
- Chrome or Edge (for browser-tab recording)

No npm packages are required.

## Start the app

Open PowerShell in this folder:

~~~powershell
cd "C:\Users\Chandu\Downloads\Raffle\site"
~~~

**Recommended — one command:**

~~~powershell
npm start
~~~

This checks whether Shadow Raffle Studio is already running. If it is, it reuses it. Otherwise, it starts the server. It then opens the app in a new tab in your existing Chrome window (it does not request a new browser window).

You can use either Windows launcher as well:

~~~powershell
.\start-raffle.ps1
~~~

Or double-click:

~~~text
start-raffle.cmd
~~~

Open the app manually, without starting anything, at:

http://127.0.0.1:4173

## Other useful commands

Start only the HTTP server in the current terminal (no browser tab):

~~~powershell
npm run server
~~~

Equivalent direct Node.js command:

~~~powershell
node .\server.cjs
~~~

Stop the managed background server:

~~~powershell
.\stop-raffle.ps1
~~~

Or double-click `stop-raffle.cmd`.

When running the server directly in the foreground, press **Ctrl+C** in that terminal to stop it.

## Port already in use (EADDRINUSE)

The normal `npm start` command is safe to run repeatedly. It detects the healthy server already listening on port 4173 and reuses it instead of starting another copy.

Check which process owns the port:

~~~powershell
Get-NetTCPConnection -LocalPort 4173 -State Listen |
  Select-Object LocalAddress, LocalPort, OwningProcess
~~~

Inspect that process:

~~~powershell
Get-Process -Id <PID>
~~~

Only stop the process after confirming it is the old Shadow Raffle Studio server:

~~~powershell
Stop-Process -Id <PID>
~~~

Then start again with:

~~~powershell
npm start
~~~

Do not blindly kill the PID: another app may legitimately be using port 4173.

## Features

- Cryptographically secure weighted raffle draws
- One equal-angle wheel slot per ticket
- Evenly distributed tickets for participants with multiple entries
- Up to 250,000 tickets per draw
- Adjustable spin duration and rotation count
- Continuous auto-spin, winner history, and optional winner removal
- Dark and light themes, fullscreen mode, and presenter notes
- Browser-tab recording with a 60 FPS capture target
- Local MP4 export using FFmpeg and software H.264 encoding

## Add participants

Paste one participant per line, then select **Apply list**.

Supported formats:

- `@username — 53 entries`
- `1. [@username](https://t.me/username) — 53 entries`
- `username, 53`

Duplicate usernames are merged case-insensitively. Each entry count must be a positive whole number.

## Fair ticket allocation

If a participant has 53 entries, the wheel creates 53 separate slots. Their positions are spread around the wheel, and every slot has the same angle.

The winner is chosen with unbiased integer sampling using the browser Web Crypto API. A participant's probability equals their number of tickets divided by the total number of tickets.

At very high counts the canvas rasterizes tiny slices to screen pixels, but the ticket data and random selection remain individual.

## Recording

1. Select **Start recording**.
2. Choose **This Tab** in the browser's capture picker.
3. The browser requests up to 60 FPS. Actual capture rate depends on the browser, operating system, and display/capture surface.
4. Select **Stop & save MP4**.
5. The local server converts the VP9 recording to H.264 MP4 at 60 FPS using FFmpeg.

The server binds only to 127.0.0.1. Recording data is processed locally and is not uploaded to a cloud service. A single recording upload is limited to 1 GB.

## Tech stack

- HTML5 and CSS3
- Vanilla JavaScript
- HTML Canvas 2D API
- Web Crypto API
- requestAnimationFrame
- MediaDevices getDisplayMedia and MediaRecorder APIs
- Node.js built-in HTTP, filesystem, streams, and child-process modules
- FFmpeg with libx264

There is no React, Next.js, TypeScript, database, cloud backend, frontend build pipeline, or third-party npm runtime dependency.

## License

The application source code is MIT licensed. See `LICENSE`.

The Tangem logo is a separate third-party brand asset and is not covered by the MIT License. See `ASSET-NOTICE.md`.
