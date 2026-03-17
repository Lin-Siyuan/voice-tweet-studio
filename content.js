// content.js — Injected into twitter.com / x.com
// Restored: 4-layer push-displacement waveform engine
// Fixed: panel sizing, H.264 MP4 output via WebCodecs API

(function () {
  'use strict';

  let panelEl = null;
  let pfpSrc = null;

  // ── Grab PFP from the logged-in profile ────────────────────────────────
  function getPfp() {
    const selectors = [
      'a[data-testid="AppTabBar_Profile_Link"] img',
      'div[data-testid="SideNav_AccountSwitcher_Button"] img',
      'img[src*="profile_images"]'
    ];
    for (const sel of selectors) {
      const el = document.querySelector(sel);
      if (el?.src) return el.src.replace(/_normal\.|_bigger\.|_mini\./, '_400x400.');
    }
    return null;
  }

  // ── Inject mic button into tweet composer toolbar ──────────────────────
  function injectButton(toolbar) {
    if (toolbar.dataset.vtsInjected) return;
    toolbar.dataset.vtsInjected = '1';

    const btn = document.createElement('div');
    btn.className = 'vts-mic-btn';
    // ── Inject the MediaRecorder Script into the MAIN world to bypass sandbox ──
    function injectScript(file_path) {
      const script = document.createElement('script');
      script.setAttribute('type', 'text/javascript');
      script.setAttribute('src', file_path);
      document.head.appendChild(script);
    }
    injectScript(chrome.runtime.getURL('inject.js'));

    const VTS_ID = 'voice-tweet-studio-panel';
    btn.title = 'Voice Tweet Studio';
    btn.innerHTML = `<svg width="20" height="20" viewBox="0 0 24 24" fill="none">
    <rect x="9" y="2" width="6" height="12" rx="3" fill="#1D9BF0"/>
    <path d="M5 11C5 14.866 8.134 18 12 18C15.866 18 19 14.866 19 11" stroke="#1D9BF0" stroke-width="2" stroke-linecap="round"/>
    <line x1="12" y1="18" x2="12" y2="22" stroke="#1D9BF0" stroke-width="2" stroke-linecap="round"/>
    <line x1="9" y1="22" x2="15" y2="22" stroke="#1D9BF0" stroke-width="2" stroke-linecap="round"/>
    </svg>`;
    btn.style.cssText = `
    display:inline-flex;align-items:center;justify-content:center;
    width:36px;height:36px;border-radius:50%;cursor:pointer;
    transition:background .15s;flex-shrink:0;margin-left:2px;
    `;
    btn.addEventListener('mouseenter', () => btn.style.background = 'rgba(29,155,240,0.12)');
    btn.addEventListener('mouseleave', () => btn.style.background = 'transparent');
    btn.addEventListener('click', e => {
      e.stopPropagation(); e.preventDefault();
      pfpSrc = getPfp();
      panelEl ? closePanel() : openPanel(btn);
    });

    toolbar.appendChild(btn);
  }

  // ── Panel open/close ───────────────────────────────────────────────────
  function closePanel() {
    if (!panelEl) return;
    panelEl.style.opacity = '0';
    panelEl.style.transform = 'translateY(8px) scale(0.97)';
    setTimeout(() => { panelEl?.remove(); panelEl = null; }, 180);
    document.removeEventListener('click', outsideClick);
  }

  function openPanel(anchorBtn) {
    const rect = anchorBtn.getBoundingClientRect();
    panelEl = document.createElement('div');
    panelEl.id = 'vts-panel';

    // Inject panel styles as a <style> tag to avoid Twitter CSS conflicts
    const style = document.createElement('style');
    style.textContent = `
    #vts-panel{all:initial;position:fixed;z-index:999999;font-family:-apple-system,BlinkMacSystemFont,'Helvetica Neue',sans-serif;}
    #vts-panel *{box-sizing:border-box;margin:0;padding:0;}
    #vts-panel .vp-wrap{width:360px;background:#151A22;border:1px solid #2A3241;border-radius:14px;padding:16px;box-shadow:0 16px 48px rgba(0,0,0,.75);color:#E7E9EA;}
    #vts-panel .vp-head{display:flex;align-items:center;justify-content:space-between;margin-bottom:12px;}
    #vts-panel .vp-title{font-size:14px;font-weight:800;color:#fff;}
    #vts-panel .vp-x{width:26px;height:26px;border-radius:50%;background:transparent;border:1px solid #2A3241;cursor:pointer;color:#8899A6;font-size:13px;display:flex;align-items:center;justify-content:center;transition:all .15s;}
    #vts-panel .vp-x:hover{background:#2A3241;color:#E7E9EA;}
    #vts-panel .vp-canvas{width:100%;aspect-ratio:16/9;border-radius:9px;display:block;background:#2E9FD4;margin-bottom:12px;}
    #vts-panel .vp-row{display:flex;align-items:center;gap:8px;margin-bottom:8px;}
    #vts-panel .vp-lbl{font-size:10px;color:#8899A6;font-weight:700;text-transform:uppercase;letter-spacing:.8px;min-width:62px;}
    #vts-panel .vp-slider{flex:1;-webkit-appearance:none;height:4px;background:#2A3241;border-radius:4px;outline:none;}
    #vts-panel .vp-slider::-webkit-slider-thumb{-webkit-appearance:none;width:14px;height:14px;border-radius:50%;background:#1D9BF0;cursor:pointer;}
    #vts-panel .vp-val{font-size:11px;font-family:monospace;color:#1D9BF0;min-width:30px;text-align:right;}
    #vts-panel .vp-div{height:1px;background:#2A3241;margin:12px 0;}
    #vts-panel .vp-btnrow{display:flex;gap:8px;}
    #vts-panel .vp-audio{flex:1;padding:9px 10px;background:#1E2732;border:1px dashed #2A3241;border-radius:7px;cursor:pointer;font-size:11px;color:#8899A6;text-align:center;transition:all .2s;}
    #vts-panel .vp-audio:hover{border-color:#1D9BF0;color:#1D9BF0;}
    #vts-panel .vp-audio.loaded{border-style:solid;border-color:#00BA7C;color:#00BA7C;}
    #vts-panel .vp-rec{flex:2;padding:10px;border-radius:7px;border:none;font-size:13px;font-weight:700;cursor:pointer;background:#1D9BF0;color:#fff;transition:all .2s;}
    #vts-panel .vp-rec:hover{background:#1A8CD8;}
    #vts-panel .vp-rec.rec{background:#F4212E;animation:vtspulse 1.5s infinite;}
    #vts-panel .vp-rec.enc{background:#F90;color:#000;}
    #vts-panel .vp-rec:disabled{background:#1E2732;color:#555;cursor:not-allowed;}
    #vts-panel .vp-pb{display:flex;align-items:center;gap:8px;margin-top:10px;}
    #vts-panel .vp-pbtime{font-family:monospace;font-size:11px;color:#8899A6;}
    #vts-panel .vp-pbt{flex:1;height:3px;background:#2A3241;border-radius:3px;overflow:hidden;}
    #vts-panel .vp-pbf{height:100%;background:#1D9BF0;width:0%;transition:width .1s linear;}
    #vts-panel .vp-status{font-size:11px;color:#8899A6;text-align:center;margin-top:8px;min-height:15px;line-height:1.4;}
    #vts-panel .vp-status.ok{color:#00BA7C;}
    #vts-panel .vp-status.err{color:#F4212E;}
    @keyframes vtspulse{0%,100%{opacity:1}50%{opacity:.75}}
    `;
    panelEl.appendChild(style);

    const wrap = document.createElement('div');
    wrap.className = 'vp-wrap';
    wrap.innerHTML = `
    <div class="vp-head">
    <span class="vp-title">🎙 Voice Tweet Studio</span>
    <button class="vp-x" id="vts-close">✕</button>
    </div>
    <canvas id="vts-cvs" class="vp-canvas" width="640" height="360"></canvas>
    <div class="vp-row">
    <span class="vp-lbl">Amplitude</span>
    <input type="range" class="vp-slider" id="vts-amp" min="5" max="80" value="40">
    <span class="vp-val" id="vts-ampv">40</span>
    </div>
    <div class="vp-row">
    <span class="vp-lbl">Fluidity</span>
    <input type="range" class="vp-slider" id="vts-spd" min="5" max="70" value="25">
    <span class="vp-val" id="vts-spdv">0.25</span>
    </div>
    <div class="vp-div"></div>
    <div class="vp-btnrow" style="margin-bottom: 8px;">
      <button class="vp-audio" id="vts-micbtn" title="Record from Microphone" style="flex:1;">🎙️ Record Mic</button>
      <label class="vp-audio" id="vts-audlbl" for="vts-audinput" style="flex:1; margin-left: 8px;">🎵 Upload File</label>
      <input type="file" id="vts-audinput" accept="audio/*" style="display:none">
    </div>
    <div class="vp-btnrow">
      <button class="vp-rec" id="vts-rec" disabled>Render Video</button>
    </div>
    <div class="vp-pb">
    <span class="vp-pbtime" id="vts-time">0:00 / 0:00</span>
    <div class="vp-pbt"><div class="vp-pbf" id="vts-pbf"></div></div>
    </div>
    <div class="vp-status" id="vts-stat">Upload audio to begin</div>
    `;
    panelEl.appendChild(wrap);

    // Position: centered as a modal over the viewport
    panelEl.style.cssText += `
    top: 50%;
    left: 50%;
    transform: translate(-50%, -45%) scale(0.97);
    opacity: 0;
    transition: opacity .18s ease, transform .18s ease;
    `;

    document.body.appendChild(panelEl);
    requestAnimationFrame(() => {
      panelEl.style.opacity = '1';
      panelEl.style.transform = 'translate(-50%, -50%) scale(1)';
    });

    initPanel(panelEl, wrap);
    setTimeout(() => document.addEventListener('click', outsideClick), 120);
  }

  function outsideClick(e) {
    if (panelEl && !panelEl.contains(e.target) && !e.target.closest('.vts-mic-btn')) {
      closePanel();
    }
  }

  // ── Panel engine ────────────────────────────────────────────────────────
  function initPanel(panel, wrap) {
    const cvs = wrap.querySelector('#vts-cvs');
    const ctx = cvs.getContext('2d');
    const PW = 640, PH = 360;  // preview canvas size
    const BG = '#2E9FD4';

    // These match the full-res recording canvas (1280x720)
    const RW = 1280, RH = 720;

    let audioFile = null, audioBuffer = null;
    let audioCtx = null, analyser = null, sourceNode = null;
    let animFrame = null, isRecording = false;
    let duration = 0, currentTime = 0, startTime = 0;

    // Preview state
    let isPlayingPreview = false;
    let previewBufferSource = null;
    let previewStartTime = 0;
    let previewOffset = 0;
    let freqArr = new Uint8Array(512);

    // Live Mic Recording State
    let isRecordingMic = false;

    // Listeners for Injected Script messages (via window.postMessage)
    window.addEventListener('message', async (event) => {
      // Security check: Ignore messages from other domains or invalid structures
      if (event.source !== window || !event.data || !event.data.type) return;
      const message = event.data;

      if (message.type === 'VTS_MIC_STARTED') {
        isRecordingMic = true;
        const micBtn = wrap.querySelector('#vts-micbtn');
        micBtn.textContent = '🛑 Stop Recording';
        micBtn.classList.add('rec');
        setStat('Recording microphone...', 'ok');
      } else if (message.type === 'VTS_MIC_ERROR') {
        console.error('Injected Mic error:', message.error);
        setStat('Microphone permission denied closely', 'err');
        isRecordingMic = false;
        wrap.querySelector('#vts-micbtn').textContent = '🎙️ Record Mic';
      } else if (message.type === 'VTS_MIC_DONE') {
        const micBtn = wrap.querySelector('#vts-micbtn');
        setStat('Decoding microphone audio...', '');

        try {
          // The array buffer is passed natively via postMessage transferable array
          const rawAB = message.buffer;

          // Fabricate a fake file so the overarching renderer doesn't complain
          const blob = new Blob([rawAB], { type: 'audio/webm' });
          audioFile = new File([blob], 'mic_record.webm', { type: 'audio/webm' });

          const tmp = new AudioContext();
          audioBuffer = await tmp.decodeAudioData(rawAB.slice(0));
          await tmp.close();

          duration = audioBuffer.duration;
          updatePB(0, duration);

          micBtn.textContent = '✓ Recorded ' + fmt(duration);
          micBtn.classList.add('loaded');

          // Reset the upload button visually
          const lbl = wrap.querySelector('#vts-audlbl');
          lbl.textContent = '🎵 Upload File';
          lbl.classList.remove('loaded');

          wrap.querySelector('#vts-rec').disabled = false;
          setStat('Mic Audio Ready — ' + fmt(duration), 'ok');
        } catch (err) {
          console.error(err);
          setStat('Could not decode mic audio', 'err');
          micBtn.textContent = '🎙️ Record Mic';
        }
        isRecordingMic = false;
      }
    });

    // ── 4-LAYER PUSH DISPLACEMENT ENGINE (original, unmodified) ──────────
    let AMPLITUDE = 40;
    let WRIGGLE = 0.25;
    let smoothedVol = 0;

    let avatarImg = null;
    if (pfpSrc) {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => { avatarImg = img; };
      img.onerror = () => { };
      img.src = pfpSrc;
    }

    function fmt(s) {
      s = Math.max(0, s);
      return Math.floor(s / 60) + ':' + Math.floor(s % 60).toString().padStart(2, '0');
    }

    function updatePB(cur, tot) {
      const t = wrap.querySelector('#vts-time');
      const f = wrap.querySelector('#vts-pbf');
      if (t) t.textContent = fmt(cur) + ' / ' + fmt(tot);
      if (f) f.style.width = (tot > 0 ? (cur / tot) * 100 : 0) + '%';
    }

    /**
     * Draw one frame of the Voice Tweet canvas.
     * Uses the EXACT 4-layer push displacement engine from the original app.
     * @param {Uint8Array|null} freqData  - FFT data from analyser
     * @param {boolean} active           - is audio playing?
     * @param {CanvasRenderingContext2D} c - target context
     * @param {number} W, H             - canvas dimensions
     * @param {number} curTime          - current playback time (seconds)
     * @param {number} dur              - total duration (seconds)
     */
    function drawVoiceTweet(c, W, H, freqData, active, curTime, dur) {
      c.fillStyle = BG;
      c.fillRect(0, 0, W, H);

      const cx = W / 2, cy = H / 2 - Math.round(H * 0.011);
      const pfpR = Math.round(W * 0.1273);       // ~163px at 1280
      const waveBaseR = pfpR + Math.round(W * 0.0016);

      // ── 4-LAYER PUSH DISPLACEMENT ENGINE ────────────────────────────────
      let vol = 0;
      if (freqData && active) {
        let sum = 0;
        const range = Math.floor(freqData.length * 0.4);
        for (let i = 0; i < range; i++) sum += freqData[i];
        vol = sum / range;
      }
      smoothedVol += (vol - smoothedVol) * WRIGGLE;
      const stretch = (smoothedVol / 255) * AMPLITUDE;

      c.fillStyle = 'rgba(255,255,255,0.12)';
      // KEY FIX: Use exact video current time for deterministic offline rendering.
      // Date.now() evaluates to a constant during fast headless rendering!
      const t = active ? curTime : (Date.now() / 1000);
      const baseAngles = [-Math.PI / 4, -3 * Math.PI / 4, 3 * Math.PI / 4, Math.PI / 4];

      for (let i = 0; i < 4; i++) {
        const audioPush = stretch * 1.5;
        const dx = Math.cos(baseAngles[i]) * audioPush;
        const dy = Math.sin(baseAngles[i]) * audioPush;
        const r = waveBaseR + (stretch * 0.4) + (Math.sin(t * 3 + i) * 2);
        c.beginPath();
        c.arc(cx + dx, cy + dy, r, 0, Math.PI * 2);
        c.fill();
      }

      // Mask: erase interior so waveform only shows outside pfp
      c.save();
      c.beginPath();
      c.arc(cx, cy, waveBaseR - 1, 0, Math.PI * 2);
      c.fillStyle = BG;
      c.fill();
      c.restore();

      // ── Profile picture ─────────────────────────────────────────────────
      c.save();
      c.beginPath();
      c.arc(cx, cy, pfpR, 0, Math.PI * 2);
      c.closePath();
      c.clip();
      if (avatarImg) {
        const ar = avatarImg.width / avatarImg.height;
        const d = pfpR * 2; let sw, sh;
        if (ar >= 1) { sh = d; sw = sh * ar; } else { sw = d; sh = sw / ar; }
        c.drawImage(avatarImg, cx - sw / 2, cy - sh / 2, sw, sh);
      } else {
        c.fillStyle = '#1E2732';
        c.fillRect(cx - pfpR, cy - pfpR, pfpR * 2, pfpR * 2);
        c.fillStyle = '#8899A6';
        const fs = Math.round(W * 0.025);
        c.font = `bold ${fs}px -apple-system`;
        c.textAlign = 'center'; c.textBaseline = 'middle';
        c.fillText('@you', cx, cy);
      }
      c.restore();

      // ── Bottom UI text (muted, like original) ───────────────────────────
      const bY = H - Math.round(H * 0.05);
      const fs = Math.round(W * 0.019);
      c.font = `500 ${fs}px -apple-system,'Helvetica Neue',sans-serif`;
      c.fillStyle = 'rgba(255,255,255,0.55)';
      c.textAlign = 'left'; c.textBaseline = 'middle';
      // LIVE counting timer (original iOS-like behavior: no total duration shown)
      const timeStr = fmt(curTime);
      c.fillText(timeStr, Math.round(W * 0.022), bY);
      const tw = c.measureText(timeStr).width;
      drawSpeakerIcon(c, Math.round(W * 0.022) + tw + Math.round(W * 0.015), bY, Math.round(W * 0.016), 0.52);
      c.textAlign = 'right';
      c.fillText('Voice', W - Math.round(W * 0.022), bY);
    }

    function drawSpeakerIcon(c, cx, cy, size, opacity) {
      c.save();
      const s = size * 0.32;
      const col = `rgba(255,255,255,${opacity})`;
      c.fillStyle = col; c.strokeStyle = col;
      c.lineWidth = 1.6; c.lineCap = 'round';
      c.beginPath();
      c.moveTo(cx - s * 1.1, cy - s * .75); c.lineTo(cx - s * .15, cy - s * .75);
      c.lineTo(cx + s * .85, cy - s * 1.5); c.lineTo(cx + s * .85, cy + s * 1.5);
      c.lineTo(cx - s * .15, cy + s * .75); c.lineTo(cx - s * 1.1, cy + s * .75);
      c.closePath(); c.fill();
      c.beginPath(); c.arc(cx + s * 1.1, cy, s * 1.4, -0.44 * Math.PI, 0.44 * Math.PI); c.stroke();
      c.beginPath(); c.arc(cx + s * 1.1, cy, s * 2.2, -0.39 * Math.PI, 0.39 * Math.PI); c.stroke();
      c.restore();
    }

    function idleLoop() {
      if (animFrame) cancelAnimationFrame(animFrame);
      (function loop() {
        if (isRecording) {
          // Do not animate the canvas in the background while rendering is hijacking it
          return;
        }

        if (isPlayingPreview && audioCtx && analyser) {
          analyser.getByteFrequencyData(freqArr);
          const now = audioCtx.currentTime;
          let currentPlayTime = previewOffset + (now - previewStartTime);

          // Loop playback
          if (currentPlayTime >= duration) {
            currentPlayTime = 0;
            previewOffset = 0;
            previewStartTime = now;
            startPreviewPlayback(); // Restart buffer
          }

          drawVoiceTweet(ctx, PW, PH, freqArr, true, currentPlayTime, duration);
          updatePB(currentPlayTime, duration);
        } else {
          drawVoiceTweet(ctx, PW, PH, null, false, previewOffset, duration);
        }

        animFrame = requestAnimationFrame(loop);
      })();
    }
    idleLoop();

    // ── Preview Playback Controls ───────────────────────────────────────
    wrap.querySelector('#vts-cvs').style.cursor = 'pointer';
    wrap.querySelector('#vts-cvs').title = 'Click to preview audio';
    wrap.querySelector('#vts-cvs').addEventListener('click', async (e) => {
      e.stopPropagation();
      e.preventDefault();

      if (!audioBuffer || isRecording) return;

      if (isPlayingPreview) {
        stopPreviewPlayback();
      } else {
        await startPreviewPlayback();
      }
    });

    async function startPreviewPlayback() {
      if (!audioCtx) {
        audioCtx = new AudioContext();
        analyser = audioCtx.createAnalyser();
        analyser.fftSize = 1024;
        analyser.smoothingTimeConstant = 0.8;
        analyser.connect(audioCtx.destination);
      }
      if (audioCtx.state === 'suspended') await audioCtx.resume();

      if (previewBufferSource) {
        previewBufferSource.stop();
        previewBufferSource.disconnect();
      }

      previewBufferSource = audioCtx.createBufferSource();
      previewBufferSource.buffer = audioBuffer;
      previewBufferSource.connect(analyser);

      previewStartTime = audioCtx.currentTime;
      previewBufferSource.start(0, previewOffset);
      isPlayingPreview = true;
    }

    function stopPreviewPlayback() {
      if (!isPlayingPreview) return;
      if (previewBufferSource) {
        try { previewBufferSource.stop(); } catch (e) { }
        previewBufferSource.disconnect();
        previewBufferSource = null;
      }
      if (audioCtx) {
        previewOffset += (audioCtx.currentTime - previewStartTime);
        if (previewOffset >= duration) previewOffset = 0;
      }
      isPlayingPreview = false;
    }

    // ── Slider controls ─────────────────────────────────────────────────
    wrap.querySelector('#vts-amp').addEventListener('input', e => {
      AMPLITUDE = +e.target.value;
      wrap.querySelector('#vts-ampv').textContent = AMPLITUDE;
    });
    wrap.querySelector('#vts-spd').addEventListener('input', e => {
      WRIGGLE = e.target.value / 100;
      wrap.querySelector('#vts-spdv').textContent = WRIGGLE.toFixed(2);
    });

    // ── Audio upload ────────────────────────────────────────────────────
    wrap.querySelector('#vts-audinput').addEventListener('change', async e => {
      const f = e.target.files[0]; if (!f) return;
      audioFile = f;
      const lbl = wrap.querySelector('#vts-audlbl');
      lbl.textContent = '✓ ' + f.name.slice(0, 15);
      lbl.classList.add('loaded');
      wrap.querySelector('#vts-micbtn').classList.remove('loaded');
      wrap.querySelector('#vts-micbtn').textContent = '🎙️ Record Mic';

      setStat('Loading audio...', '');
      try {
        const ab = await f.arrayBuffer();
        const tmp = new AudioContext();
        audioBuffer = await tmp.decodeAudioData(ab);
        await tmp.close();
        duration = audioBuffer.duration;
        updatePB(0, duration);
        wrap.querySelector('#vts-rec').disabled = false;
        setStat('Ready — ' + fmt(duration), 'ok');
      } catch (err) { setStat('Could not decode audio', 'err'); }
    });

    // ── Live Microphone Recording (via Page context Injection bypass) ───
    wrap.querySelector('#vts-micbtn').addEventListener('click', async () => {
      const micBtn = wrap.querySelector('#vts-micbtn');

      if (isRecordingMic) {
        // Stop recording
        window.postMessage({ type: 'VTS_STOP_MIC' }, '*');
        micBtn.textContent = '🎙️ Processing...';
        micBtn.classList.remove('rec');
        return;
      }

      // Start recording natively in the page context
      window.postMessage({ type: 'VTS_START_MIC' }, '*');
    });

    // ── Render button ────────────────────────────────────────────────────
    wrap.querySelector('#vts-rec').addEventListener('click', async () => {
      if (isRecording) return; // We no longer stop/start; it's a one-shot render
      await renderVideo();
    });

    // ── WebCodecs H.264 + mp4-muxer offline rendering ───────────────────
    // Renders the entire video as fast as possible mathematically, without
    // waiting for real-time playback.


    async function renderVideo() {
      if (!audioBuffer || !audioFile) return;

      if (typeof VideoEncoder === 'undefined' || typeof Mp4Muxer === 'undefined') {
        setStat('Requirements not met (Chrome 94+ needed)', 'err');
        return;
      }

      if (isPlayingPreview) stopPreviewPlayback();

      isRecording = true;
      const recBtn = wrap.querySelector('#vts-rec');
      recBtn.textContent = 'Rendering...';
      recBtn.className = 'vp-rec enc';
      recBtn.disabled = true;
      setStat('Processing audio...', '');

      try {
        const targetSampleRate = 48000;
        const totalDuration = audioBuffer.duration;
        const fps = 30;
        const totalFrames = Math.ceil(totalDuration * fps);

        // 1. Fetch PCM from already-decoded memory buffer (fixes WebM duration bug)
        const offlineCtx = new OfflineAudioContext(2, Math.ceil(totalDuration * targetSampleRate), targetSampleRate);
        const offlineSrc = offlineCtx.createBufferSource();
        offlineSrc.buffer = audioBuffer;
        offlineSrc.connect(offlineCtx.destination);
        offlineSrc.start(0);

        const renderedBuf = await offlineCtx.startRendering();
        const nSamples = renderedBuf.length;
        const L = renderedBuf.getChannelData(0);
        const R = renderedBuf.numberOfChannels > 1 ? renderedBuf.getChannelData(1) : L;

        // 2. MP4 Muxer Init (using Vanilagy's mp4-muxer)
        const muxerOptions = {
          target: new Mp4Muxer.ArrayBufferTarget(),
          video: { codec: 'avc', width: RW, height: RH },
          fastStart: 'in-memory',
          firstTimestampBehavior: 'strict'
        };

        // Check AAC support
        const aacConfig = { codec: 'mp4a.40.2', sampleRate: targetSampleRate, numberOfChannels: 2, bitrate: 128_000 };
        const opusConfig = { codec: 'opus', sampleRate: 48000, numberOfChannels: 2, bitrate: 128_000 };

        let audioConfigToUse = null;
        let audioCodecName = null;

        try {
          if (typeof AudioEncoder !== 'undefined') {
            const aacSupport = await AudioEncoder.isConfigSupported(aacConfig);
            if (aacSupport.supported) {
              audioConfigToUse = aacConfig;
              audioCodecName = 'aac';
            } else {
              const opusSupport = await AudioEncoder.isConfigSupported(opusConfig);
              if (opusSupport.supported) {
                audioConfigToUse = opusConfig;
                audioCodecName = 'opus';
              }
            }
          }
        } catch (_) { }

        if (audioConfigToUse) {
          muxerOptions.audio = { codec: audioCodecName, sampleRate: audioConfigToUse.sampleRate, numberOfChannels: 2 };
        } else {
          muxerOptions.audio = { codec: 'aac', sampleRate: targetSampleRate, numberOfChannels: 2 };
        }

        const muxer = new Mp4Muxer.Muxer(muxerOptions);

        // 3. Audio Encoder Setup
        let audioEncoderError = null;
        let ae = null;

        if (audioConfigToUse) {
          ae = new AudioEncoder({
            output: (chunk, meta) => muxer.addAudioChunk(chunk, meta),
            error: (e) => { audioEncoderError = e; console.error('AudioEncoder:', e); }
          });
          ae.configure(audioConfigToUse);

          const encodeSampleRate = audioConfigToUse.sampleRate;
          setStat(`Encoding Audio (${audioCodecName})...`, '');

          const chunkSize = 4800; // Safe 100ms chunks to prevent Opus decoder corruption
          let tsAudio = 0;

          for (let off = 0; off < nSamples; off += chunkSize) {
            const count = Math.min(chunkSize, nSamples - off);
            const planarBuf = new Float32Array(count * 2);

            // WebCodecs requires f32-planar (all left channel, then all right channel)
            for (let i = 0; i < count; i++) {
              planarBuf[i] = L[off + i];
              planarBuf[count + i] = R[off + i];
            }

            try {
              const ad = new AudioData({
                format: 'f32-planar',
                sampleRate: targetSampleRate,
                numberOfFrames: count,
                numberOfChannels: 2,
                timestamp: tsAudio,
                data: planarBuf
              });
              ae.encode(ad);
              ad.close();
            } catch (e) {
              audioEncoderError = e;
              console.error('AudioData feed error:', e);
              break;
            }

            // CRITICAL: Step the audio timestamp forward natively so the Muxer doesn't
            // compress 40 seconds of frames into 0 milliseconds (which causes a steady beep!)
            tsAudio += Math.round((count * 1e6) / encodeSampleRate);
          }

          if (!audioEncoderError) {
            await ae.flush();
            ae.close();
          }
        }

        // 4. Video Encoder Setup & Headless Math-driven Render
        setStat('Encoding Video Frames...', '');
        const recCvs = document.createElement('canvas');
        recCvs.width = RW; recCvs.height = RH;
        const rctx = recCvs.getContext('2d');

        let ve = new VideoEncoder({
          output: (chunk, meta) => muxer.addVideoChunk(chunk, meta),
          error: (e) => console.error('VideoEncoder error:', e)
        });

        ve.configure({
          codec: 'avc1.42001f', // Baseline 3.1
          width: RW, height: RH,
          bitrate: 4_000_000,
          framerate: fps,
          latencyMode: 'quality', // Allows reordering if needed by codec
          avc: { format: 'annexb' } // Mp4Muxer natively handles AnnexB
        });

        // Fast-forward frame by frame with Queue pacing to avoid blowing up RAM
        // Reset smoothed volume start state for a fresh render
        smoothedVol = 0;
        const freqArr = new Uint8Array(512);

        // Define a helper to wait for the encoder queue to drain
        const waitForEncoderQueue = async () => {
          while (ve.encodeQueueSize > 30) {
            await new Promise(r => setTimeout(r, 10)); // Sleep until queue clears somewhat
          }
        };

        for (let frameIndex = 0; frameIndex < totalFrames; frameIndex++) {
          const timeSec = frameIndex / fps;
          const sampleIndex = Math.floor(timeSec * targetSampleRate);

          let windowSum = 0;
          const windowSize = Math.floor(targetSampleRate * 0.05); // 50ms window
          const startS = Math.max(0, sampleIndex - windowSize / 2);
          const endS = Math.min(nSamples, startS + windowSize);
          for (let i = startS; i < endS; i++) {
            windowSum += L[i] * L[i] + R[i] * R[i];
          }
          let rms = Math.sqrt(windowSum / Math.max(1, (endS - startS) * 2));

          // Hacky fake FFT curve drop-off to feed the visualizer.
          // We map the RMS value slightly higher (x4) so the baseline volume maps to nice amplitude
          let mappedVol = Math.min(255, rms * 255 * 4.0);
          for (let j = 0; j < freqArr.length; j++) {
            freqArr[j] = mappedVol * (1 - (j / freqArr.length) * 0.5);
          }

          // Let drawVoiceTweet organically compute and apply WRIGGLE to the global smoothedVol
          drawVoiceTweet(rctx, RW, RH, freqArr, true, timeSec, totalDuration);

          const frame = new VideoFrame(recCvs, {
            timestamp: Math.round((frameIndex * 1e6) / fps),
            duration: Math.round(1e6 / fps)
          });

          const isKeyFrame = frameIndex === 0 || frameIndex % 90 === 0;

          // Ensure we don't overwhelm the RAM queue
          await waitForEncoderQueue();

          ve.encode(frame, { keyFrame: isKeyFrame });
          frame.close();

          // Update UI frequently + unblock main thread completely
          if (frameIndex % 15 === 0) {
            setStat(`Encoding Video... ${(timeSec / totalDuration * 100).toFixed(0)}%`, '');
            updatePB(timeSec, totalDuration);
            await new Promise(r => setTimeout(r, 0));
          }
        }

        await ve.flush();
        ve.close();

        setStat('Muxing MP4...', '');
        muxer.finalize();
        const buffer = muxer.target.buffer;

        if (buffer.byteLength === 0) throw new Error('Muxer output empty array buffer');

        const blob = new Blob([buffer], { type: 'video/mp4' });

        currentTime = 0;
        updatePB(0, duration);
        setStat('Done! Attaching to tweet...', 'ok');
        attachToTweet(blob);

      } catch (err) {
        console.error('MP4 generation failed:', err);
        setStat('Encoding failed: ' + err.message, 'err');
      } finally {
        isRecording = false;
        recBtn.textContent = 'Render';
        recBtn.className = 'vp-rec';
        recBtn.disabled = false;
        idleLoop(); // Restart standard breathing idle animation
      }
    }

    function setStat(msg, cls) {
      const el = wrap.querySelector('#vts-stat');
      if (!el) return;
      el.textContent = msg; el.className = 'vp-status ' + (cls || '');
    }

    // ── Close button ───────────────────────────────────────────────────
    wrap.querySelector('#vts-close').addEventListener('click', () => {
      if (isRecording) stopRec();
      if (isPlayingPreview) stopPreviewPlayback();
      if (audioCtx) { audioCtx.close(); audioCtx = null; }
      if (animFrame) cancelAnimationFrame(animFrame);
      closePanel();
    });
  }

  // ── Attach MP4 blob directly to Twitter's composer ────────────────────
  function attachToTweet(blob) {
    // The file MUST be named .mp4 with video/mp4 MIME type — Twitter checks both
    const file = new File([blob], 'voice_tweet.mp4', { type: 'video/mp4', lastModified: Date.now() });

    // Find Twitter's file input — try multiple selectors across UI versions
    const selectors = [
      'input[type="file"][accept*="video"]',
      'input[type="file"][accept*="mp4"]',
      'input[type="file"]',
      '[data-testid="fileInput"]'
    ];

    let fileInput = null;
    for (const sel of selectors) {
      const el = document.querySelector(sel);
      if (el) { fileInput = el; break; }
    }

    if (!fileInput) {
      // Fallback: download the file
      downloadFile(blob);
      return;
    }

    try {
      const dt = new DataTransfer();
      dt.items.add(file);
      fileInput.files = dt.files;

      // Fire both events — Twitter listens to both on different UI versions
      fileInput.dispatchEvent(new Event('change', { bubbles: true }));
      fileInput.dispatchEvent(new Event('input', { bubbles: true }));

      if (panelEl) {
        const s = panelEl.querySelector('#vts-stat');
        if (s) { s.textContent = '✓ Video attached! Review and post.'; s.className = 'vp-status ok'; }
      }
      setTimeout(() => closePanel(), 2500);
    } catch (e) {
      downloadFile(blob);
    }
  }

  function downloadFile(blob) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = 'voice_tweet.mp4'; a.click();
    setTimeout(() => URL.revokeObjectURL(url), 10000);
    if (panelEl) {
      const s = panelEl.querySelector('#vts-stat');
      if (s) { s.textContent = 'Saved as .mp4 — attach manually'; s.className = 'vp-status ok'; }
    }
  }

  // ── MutationObserver: watch for tweet composer ────────────────────────
  const observer = new MutationObserver(() => {
    document.querySelectorAll('[data-testid="toolBar"]').forEach(toolbar => {
      injectButton(toolbar);
    });
  });
  observer.observe(document.body, { childList: true, subtree: true });
  // Also catch any already-rendered toolbars
  document.querySelectorAll('[data-testid="toolBar"]').forEach(injectButton);

})();
