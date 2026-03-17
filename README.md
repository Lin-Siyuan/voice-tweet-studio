# 🎙️ Voice Tweet Studio

> Bring the native iOS Voice Tweet experience to every device — right from the X/Twitter composer.

Native Voice Tweets have been iPhone-exclusive since 2020. Voice Tweet Studio is a Chrome Extension that closes the gap. It injects a Voice button into the X composer, lets you record your mic or upload audio, renders a pixel-perfect animated MP4 with your profile picture and a pulsing radial waveform, and attaches it to your tweet — all without leaving the page.

![Voice Tweet Studio Demo](demo.gif)

---

## ✨ Features

- **Seamless Twitter Integration** — Injects a native-feeling 🎙️ button directly into the X.com composer toolbar via live DOM observation
- **Integrated Mic Recording** — Record your voice straight from the browser using a clever page-context injection bypass that works around Chrome's strict extension sandbox
- **File Upload Support** — Drop in any audio file: `.mp3`, `.m4a`, `.wav`, `.ogg`, `.aac`
- **Live Waveform Preview** — Click the canvas to hear your audio while the waveform reacts in real time, powered by a live `AnalyserNode` FFT pipeline
- **Lightning-Fast Offline Rendering** — Uses the `WebCodecs API` to generate the video mathematically as fast as your hardware allows. A 60-second recording renders in ~5 seconds — no real-time waiting
- **Authentic 4-Layer Waveform Engine** — A reactive, physics-driven visualizer that pulses with the actual amplitude of your voice, not a canned animation
- **Tunable Aesthetics** — Real-time **Amplitude** and **Fluidity** sliders to dial in exactly how aggressive or smooth the waveform feels
- **100% Client-Side** — Your audio and video never leave your machine. No servers, no accounts, no data collection

---

## 🚀 Installation & Sideloading

Since this extension requires no servers and runs 100% locally, **you don't need to pay for or download it from the Chrome Web Store**. You can sideload it directly into Chrome for free in 30 seconds using Developer Mode.

Requires Chrome 105+ (or any Chromium browser: Brave, Arc, Edge)

1. **Download the Code**: Click the green `Code` button on GitHub and select **Download ZIP** (or clone the repo):
   ```bash
   git clone https://github.com/Lin-Siyuan/voice-tweet-studio.git
   ```
2. **Extract the ZIP**: Unzip the downloaded folder somewhere safe on your computer.
3. **Open Extensions**: Type `chrome://extensions` into your Chrome URL bar and hit enter.
4. **Enable Developer Mode**: Toggle the **Developer Mode** switch in the top-right corner of the page.
5. **Load the Extension**: Click the **Load unpacked** button that appears in the top left.
6. **Select the Folder**: Select the unzipped `voice-tweet-studio` folder (the one containing the `manifest.json` file).

**That's it!** Open or refresh [x.com](https://x.com) — the 🎙️ Voice Studio button will now permanently appear in your tweet composer toolbar!

---

## 📝 Usage

### Recording your voice
1. Open the tweet composer on X
2. Click the **🎙️** button in the toolbar
3. Hit **Record Mic** and speak — grant microphone access if prompted
4. Hit **Stop** when you're done
5. Adjust **Amplitude** and **Fluidity** to taste
6. Click **Render Video** — the progress bar shows encoding status
7. The finished video auto-attaches to your tweet. Review and post ✅

### Uploading an audio file
Same flow — just click **Upload File** instead of Record Mic. Supports `.mp3`, `.wav`, `.m4a`, `.ogg`, `.aac`, `.webm`.

### Previewing before render
Click anywhere on the canvas to start/stop live audio playback. The waveform reacts in real time to your audio via FFT analysis.

---

## 🎛️ Controls

| Slider | Range | What it does |
|--------|-------|-------------|
| **Amplitude** | 5–80 | How far the waveform stretches outward at peak volume |
| **Fluidity** | 0.05–0.70 | How fluidly the waveform tracks volume changes — lower is more rubbery |

---

## ⚙️ How It Works

### The rendering pipeline

Rather than recording the screen in real time (slow, tab-dependent, produces corrupt files), Voice Tweet Studio renders every video frame mathematically in a headless loop using the WebCodecs API.

**Audio pipeline**
```
mic / uploaded file
    ↓
AudioContext.decodeAudioData()  →  audioBuffer (Float32, in memory)
    ↓
OfflineAudioContext (resamples to 48kHz if needed)
    ↓
f32-planar PCM chunks → AudioEncoder (AAC mp4a.40.2 or Opus fallback)
    ↓
mp4-muxer.addAudioChunk()
```

**Video pipeline**
```
for each frame (0 → totalFrames at 30fps):
    compute RMS volume from 50ms PCM window
    → simulate FFT curve → drawVoiceTweet(canvas, freqData, timeSec)
    → VideoFrame(canvas, { timestamp })
    → VideoEncoder (H.264 avc1.42001f Baseline)
    → mp4-muxer.addVideoChunk()

muxer.finalize() → ArrayBufferTarget → Blob('video/mp4')
```

60 seconds of audio → ~5 second render time. No waiting for playback.

### Waveform math

The waveform is a 4-layer push displacement engine. Four circular paths are displaced outward along diagonal axes, modulated by the audio volume:

```js
const stretch    = (smoothedVol / 255) * AMPLITUDE;
const audioPush  = stretch * 1.5;
const dx         = Math.cos(angle) * audioPush;
const dy         = Math.sin(angle) * audioPush;
const r          = waveBaseR + (stretch * 0.4) + Math.sin(t * 3 + i) * 2;

ctx.arc(cx + dx, cy + dy, r, 0, Math.PI * 2);
```

`smoothedVol` is a recursive low-pass filter: `smoothedVol += (vol - smoothedVol) * WRIGGLE`. The Fluidity slider controls `WRIGGLE`. The result is a waveform that feels physically alive rather than mechanically animated.

### Microphone sandboxing bypass

Chrome MV3 content scripts can't call `getUserMedia` directly — the browser blocks it regardless of permissions granted. Voice Tweet Studio injects `inject.js` into the page's MAIN execution world via a `<script>` tag, records there using the page's native audio permissions, and transfers the raw `ArrayBuffer` back to the extension via `window.postMessage` with Transferable semantics (zero-copy, no Base64 overhead).

### Why the MP4 works on X

X's upload transcoder is strict about container format. Voice Tweet Studio uses `mp4-muxer` with `fastStart: 'in-memory'` and `firstTimestampBehavior: 'strict'`, which buffers the entire file in RAM and writes the `moov` atom to the front of the file on finalize. Front-loaded moov is a hard requirement for X's backend pipeline to accept the file.

---

## 🛠️ Technology Stack

| Layer | Technology |
|-------|-----------|
| Extension runtime | Chrome MV3 / Service Worker |
| DOM injection | `MutationObserver` on `[data-testid="toolBar"]` |
| Microphone bypass | `inject.js` in page MAIN world via `<script>` injection |
| Audio decode & preview | `AudioContext`, `OfflineAudioContext`, `AnalyserNode` |
| Video encoding | WebCodecs `VideoEncoder` — H.264 (avc1.42001f Baseline 3.1) |
| Audio encoding | WebCodecs `AudioEncoder` — AAC (mp4a.40.2) with Opus fallback |
| MP4 muxing | [`mp4-muxer`](https://github.com/Vanilagy/mp4-muxer) by Vanilagy |
| Canvas rendering | HTML5 Canvas 2D — trigonometry-driven 4-layer displacement engine |
| Tweet attachment | `DataTransfer` injection into X's `input[type=file]` |

---

## 📁 File Structure

```
voice-tweet-studio/
├── manifest.json        Chrome MV3 extension manifest
├── content.js           UI panel, preview playback, render pipeline
├── background.js        Service worker, message routing
├── inject.js            MAIN world mic capture (postMessage bridge)
├── offscreen.js         getUserMedia proxy for offscreen document
├── offscreen.html       Offscreen document host
├── permission.html      First-party mic permission grant page
├── permission.js        Permission request script
└── lib/
    └── mp4-muxer.js     Vanilagy's mp4-muxer (bundled)
```

---

## 🌐 Browser Support

| Browser | Status |
|---------|--------|
| Chrome 105+ | ✅ Full support |
| Brave | ✅ Full support |
| Arc | ✅ Full support |
| Microsoft Edge | ✅ Full support |
| Firefox | ❌ WebCodecs support gaps |
| Safari | ❌ No WebCodecs |

---

## ⚠️ Known Limitations

- Very long recordings (5+ min) may hit X's server-side file size limits
- PFP image requires CORS headers from `pbs.twimg.com` — usually present, occasionally rate-limited on first load
- Rendering runs on the main thread — the page may feel slightly less responsive during a long encode. The queue drain logic (`encodeQueueSize > 30`) keeps it from crashing but doesn't eliminate the load entirely

---

## 🤝 Contributing

Contributions, issues and feature requests are welcome. Check the [issues page](https://github.com/Lin-Siyuan/voice-tweet-studio/issues).

---

## 📜 License

MIT — see `LICENSE`

---

## Acknowledgements

- [mp4-muxer](https://github.com/Vanilagy/mp4-muxer) by Vanilagy — the only browser-native MP4 muxer that produces X-compliant files
- WebCodecs API — the reason any of this is possible without shipping a 30MB ffmpeg.wasm
