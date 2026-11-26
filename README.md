# Shadow Raffle Studio

A small, local-first weighted raffle wheel for live giveaways.

Every ticket gets one equal-angle position on the wheel. Participants with multiple tickets receive evenly distributed positions rather than one large continuous segment. The winner is selected uniformly from the complete ticket pool.

## Features

- Weighted raffle draws with cryptographically secure random selection
- One equal-angle wheel slot per ticket
- Evenly distributed ticket positions for participants with multiple entries
- Supports up to 250,000 tickets per draw
- Adjustable spin duration and rotation count
- Continuous auto-spin, winner history, and optional winner removal
- Dark and light themes, fullscreen mode, and presenter notes
- Browser-tab recording with a 60 FPS capture target
- Local MP4 export using FFmpeg and software H.264 encoding

## Requirements

- Node.js 18 or newer
- FFmpeg with the libx264 encoder
- Google Chrome or Microsoft Edge for browser-tab capture

No npm packages are required.

## Start the app

On Windows, double-click start-raffle.cmd, or run this in PowerShell from the project folder:

~~~powershell
.\start-raffle.ps1
~~~

Then open:

http://127.0.0.1:4173

To start the server directly:

~~~powershell
npm start
~~~

Or run the Node.js entry point without npm:

~~~powershell
node .\server.cjs
~~~

To stop the managed server:

~~~powershell
.\stop-raffle.ps1
~~~

For the direct Node.js command, press Ctrl+C in that terminal.

## Add participants

Paste one participant per line, then select Apply list.

Supported examples:

- @username — 53 entries
- 1. [@username](https://t.me/username) — 53 entries
- username, 53

Duplicate usernames are merged case-insensitively. Each entry count must be a positive whole number.

## Fair ticket allocation

If a participant has 53 entries, the wheel creates 53 separate slots for that participant. Their slot positions are spread around the wheel. Each slot has the same angle as every other slot.

The winner is chosen with unbiased integer sampling using the browser Web Crypto API. A participant's probability equals their number of entries divided by the total number of entries.

The current maximum is 250,000 tickets per draw. At very high counts the canvas necessarily rasterizes tiny slices to screen pixels, but the ticket data and selection remain individual.

## Recording

1. Select Start recording.
2. Choose This Tab in the browser's capture picker.
3. The browser requests up to 60 FPS. Actual capture rate depends on the browser, operating system, and display/capture surface.
4. Select Stop & save MP4.
5. The local server converts the VP9 recording to H.264 MP4 at 60 FPS using FFmpeg's software encoder.

The server binds only to 127.0.0.1. Recording data is processed locally and is not uploaded to a cloud service. A single recording upload is limited to 1 GB.

## Tech stack

- HTML5 for the application structure
- CSS3 for the responsive interface and themes
- Vanilla JavaScript for application logic
- HTML Canvas 2D API for the raffle wheel
- Web Crypto API for secure random selection and ticket distribution
- requestAnimationFrame for refresh-synchronised wheel animation
- MediaDevices getDisplayMedia and MediaRecorder APIs for browser-tab capture
- Node.js built-in HTTP, filesystem, streams, and child-process modules for the local server
- FFmpeg with libx264 for MP4 video encoding

There is no React, Next.js, TypeScript, database, cloud backend, or frontend build pipeline.

## License

The application source code is MIT licensed. See LICENSE.

The Tangem India logo in the asset folder is a separate third-party brand asset and is not covered by the MIT License. See ASSET-NOTICE.md.
