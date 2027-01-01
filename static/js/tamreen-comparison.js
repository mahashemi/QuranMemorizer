(() => {
  'use strict';

  const ICONS = {
    close: '<path d="m6 6 12 12M18 6 6 18"/>',
    play: '<path d="m8 5 11 7-11 7z" fill="currentColor" stroke="none"/>',
    pause: '<path d="M8 5h3v14H8zM15 5h3v14h-3z" fill="currentColor" stroke="none"/>',
    both: '<path d="M4 7h3l2-4 4 18 3-12 2 6h3"/>',
    reset: '<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/>',
    stop: '<rect x="6" y="6" width="12" height="12" fill="currentColor" stroke="none"/>',
    mute: '<path d="M11 5 6 9H3v6h3l5 4z"/><path d="m16 9 5 6m0-6-5 6"/>',
    unmute: '<path d="M11 5 6 9H3v6h3l5 4z"/><path d="M15 9a5 5 0 0 1 0 6m3-9a9 9 0 0 1 0 12"/>'
  };
  const icon = name => '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">' + (ICONS[name] || ICONS.play) + '</svg>';
  const formatTime = value => {
    const seconds = Number.isFinite(value) ? Math.max(0, value) : 0;
    return Math.floor(seconds / 60) + ':' + String(Math.floor(seconds % 60)).padStart(2, '0');
  };
  const durationMatch = (a, b) => !a || !b ? 0 : Math.round(Math.min(a, b) / Math.max(a, b) * 100);

  let dialog, ustadAudio, studentAudio, objectUrl, buffers = { ustad: null, student: null };
  let active = false, trimStart = 0, trimEnd = 0, ustadTrimStart = 0, ustadTrimEnd = 0, currentSura = 0, currentAya = 0;
  const muted = { ustad: false, student: false };
  let isComparing = false, balanceValue = 0.5, similarityCalculated = false, lastAcousticDistance = null, componentScores = null;

  function build() {
    dialog = document.createElement('section');
    dialog.className = 'tamreen-modal';
    dialog.hidden = true;
    dialog.setAttribute('role', 'dialog');
    dialog.setAttribute('aria-modal', 'true');
    dialog.setAttribute('aria-labelledby', 'tamreenTitle');
    dialog.innerHTML = `
      <div class="tamreen-backdrop" data-tamreen-close></div>
      <div class="tamreen-panel">
        <header class="tamreen-head">
          <div class="tamreen-heading"><span class="tamreen-mark">${icon('both')}</span><div><h2 id="tamreenTitle">Voice comparison</h2><p data-tamreen-reference></p></div></div>
          <button class="tamreen-icon-btn tamreen-close" type="button" data-tamreen-close aria-label="Close">${icon('close')}</button>
        </header>
        <div class="tamreen-tracks">
          <article class="tamreen-track tamreen-ustad">
            <div class="tamreen-track-head"><span class="tamreen-avatar">U</span><div><strong>Ustad</strong><small>Reference</small></div><div class="tamreen-track-actions"><button class="tamreen-icon-btn" type="button" data-tamreen-play="ustad" aria-label="Play Ustad">${icon('play')}</button><button class="tamreen-icon-btn tamreen-reset-track" type="button" data-tamreen-reset-track="ustad" aria-label="Reset Ustad to selection start">${icon('reset')}</button><button class="tamreen-icon-btn tamreen-mute-btn" type="button" data-tamreen-mute="ustad" aria-label="Mute Ustad">${icon('mute')}</button></div></div>
            <canvas class="tamreen-wave" data-tamreen-wave="ustad" height="76" aria-label="Ustad waveform"></canvas>
            <div class="tamreen-track-foot"><span data-tamreen-time="ustad">0:00</span><span data-tamreen-duration="ustad">—</span></div>
          </article>
          <article class="tamreen-track tamreen-student">
            <div class="tamreen-track-head"><span class="tamreen-avatar">S</span><div><strong>Student</strong><small>Your recording</small></div><div class="tamreen-track-actions"><button class="tamreen-icon-btn" type="button" data-tamreen-play="student" aria-label="Play student recording">${icon('play')}</button><button class="tamreen-icon-btn tamreen-reset-track" type="button" data-tamreen-reset-track="student" aria-label="Reset student to selection start">${icon('reset')}</button><button class="tamreen-icon-btn tamreen-mute-btn" type="button" data-tamreen-mute="student" aria-label="Mute student recording">${icon('mute')}</button></div></div>
            <canvas class="tamreen-wave" data-tamreen-wave="student" height="76" aria-label="Student recording. Drag the highlighted window to select the part to compare."></canvas>
            <div class="tamreen-track-foot"><span data-tamreen-time="student">0:00</span><span data-tamreen-duration="student">—</span></div>
          </article>
        </div>
        <div class="tamreen-controls">
          <div class="tamreen-transport"><button class="tamreen-main-play" type="button" data-tamreen-both disabled>${icon('both')}<span>Play together</span></button><button class="tamreen-stop" type="button" data-tamreen-stop disabled aria-label="Stop both recordings">${icon('stop')}<span>Stop</span></button></div><p class="tamreen-status" data-tamreen-status role="status">Loading both recordings…</p>
          <div class="tamreen-control-row"><label for="tamreenSpeed">Speed</label><select id="tamreenSpeed" data-tamreen-speed><option value="0.7">0.7×</option><option value="0.85">0.85×</option><option value="1" selected>1×</option><option value="1.15">1.15×</option></select><label for="tamreenBalance">Balance</label><input id="tamreenBalance" data-tamreen-balance type="range" min="0" max="100" value="50" aria-label="Ustad and student volume balance"></div>
        </div>
        <section class="tamreen-trim"><div class="tamreen-section-title"><strong>Choose a listening section</strong><button type="button" class="tamreen-reset" data-tamreen-reset>${icon('reset')} Full recording</button></div><div class="tamreen-selection-readout"><span>Start <strong data-tamreen-in-label>0:00</strong></span><span>End <strong data-tamreen-out-label>—</strong></span><span>Selected <strong data-tamreen-length>—</strong></span></div><p class="tamreen-hint">On either waveform, drag the highlighted window to move it or drag an edge to resize it. Each recording has its own listening window; your saved recording is never altered.</p></section>
        <footer class="tamreen-foot"><div class="tamreen-similarity-card"><div class="tamreen-similarity-copy"><span class="tamreen-similarity-kicker">ACOUSTIC SIMILARITY</span><div class="tamreen-score-line"><strong data-tamreen-similarity>—%</strong><div class="tamreen-info"><button class="tamreen-info-trigger" type="button" data-tamreen-info-open aria-label="How acoustic similarity is calculated" aria-expanded="false">i</button><div class="tamreen-info-popover" data-tamreen-info-popover role="dialog" aria-label="About acoustic similarity" hidden><button class="tamreen-info-close" type="button" data-tamreen-info-close aria-label="Close explanation">×</button><strong>What does this score mean?</strong><p>The score combines spectral similarity (MFCC features aligned with Dynamic Time Warping), amplitude-envelope similarity, and duration alignment.</p><p>Adjust each component weight below. Weights are normalized to determine each component’s contribution; they do not change the underlying measurements.</p><p>This experimental acoustic score is not speech recognition and does not verify words, phonemes, Tajweed, pronunciation correctness, or recitation quality.</p></div></div></div><small data-tamreen-similarity-state>Choose sections, then calculate.</small></div><button class="tamreen-calculate" type="button" data-tamreen-calculate disabled>${icon('both')}<span>Calculate similarity</span></button></div><section class="tamreen-score-calibration" aria-label="Component contribution weights"><div class="tamreen-calibration-heading"><strong>Score component weights</strong><small>Adjust each measurement’s contribution. Values are normalized automatically.</small></div><label><span>Spectral similarity <output data-tamreen-weight-value="spectral">55%</output></span><input type="range" data-tamreen-weight="spectral" min="0" max="100" value="55" aria-label="Spectral similarity weight"></label><label><span>Amplitude envelope <output data-tamreen-weight-value="envelope">30%</output></span><input type="range" data-tamreen-weight="envelope" min="0" max="100" value="30" aria-label="Amplitude envelope weight"></label><label><span>Duration alignment <output data-tamreen-weight-value="timing">15%</output></span><input type="range" data-tamreen-weight="timing" min="0" max="100" value="15" aria-label="Duration alignment weight"></label><div class="tamreen-component-breakdown" data-tamreen-breakdown aria-live="polite"><small>Component scores and contributions appear after calculation.</small></div><small data-tamreen-raw-distance>Raw spectral distance: not calculated yet</small></section><p>Experimental acoustic feedback for the selected sections—not a word-accuracy, Tajweed, or recitation-quality grade.</p></footer>
        <audio data-tamreen-audio="ustad" preload="metadata"></audio><audio data-tamreen-audio="student" preload="metadata"></audio>
      </div>`;
    document.body.appendChild(dialog);
    ustadAudio = dialog.querySelector('[data-tamreen-audio="ustad"]');
    studentAudio = dialog.querySelector('[data-tamreen-audio="student"]');
    dialog.addEventListener('click', onClick);
    dialog.querySelectorAll('[data-tamreen-wave]').forEach(canvas => {
      canvas.tabIndex = 0;
      canvas.setAttribute('role', 'slider');
      canvas.setAttribute('aria-label', canvas.dataset.tamreenWave + ' playback position');
      let suppressNextClick = false;
      canvas.addEventListener('click', event => {
        if (suppressNextClick) {
          suppressNextClick = false;
          event.preventDefault();
          return;
        }
        const rect = canvas.getBoundingClientRect();
        const ratio = Math.max(0, Math.min(1, (event.clientX - rect.left) / rect.width));
        const audio = canvas.dataset.tamreenWave === 'ustad' ? ustadAudio : studentAudio;
        const duration = Number.isFinite(audio.duration) ? audio.duration : 0;
        const start = canvas.dataset.tamreenWave === 'student' ? trimStart : ustadTrimStart;
        const end = canvas.dataset.tamreenWave === 'student' ? trimEnd : ustadTrimEnd;
        audio.currentTime = Math.max(start, Math.min(end, start + ratio * Math.max(0, end - start)));
        updateTimes(canvas.dataset.tamreenWave); drawWave(canvas.dataset.tamreenWave);
      });
      canvas.addEventListener('keydown', event => {
        if (!['ArrowLeft', 'ArrowRight'].includes(event.key)) return;
        event.preventDefault();
        const audio = canvas.dataset.tamreenWave === 'ustad' ? ustadAudio : studentAudio;
        audio.currentTime = Math.max(0, audio.currentTime + (event.key === 'ArrowRight' ? 2 : -2));
      });
      {
        const which = canvas.dataset.tamreenWave;
        let mode = null, origin = 0, initialStart = 0, initialEnd = 0;
        const getAudio = () => which === 'ustad' ? ustadAudio : studentAudio;
        const getWindow = () => which === 'ustad' ? [ustadTrimStart, ustadTrimEnd] : [trimStart, trimEnd];
        const setWindow = (start, end) => {
          if (which === 'ustad') { ustadTrimStart = start; ustadTrimEnd = end; }
          else { trimStart = start; trimEnd = end; }
        };
        const ratioAt = event => { const r = canvas.getBoundingClientRect(); return Math.max(0,Math.min(1,(event.clientX-r.left)/Math.max(1,r.width))); };
        canvas.addEventListener('pointerdown', event => {
          const d = getAudio().duration; if (!Number.isFinite(d) || d <= 0) return;
          const [start,end] = getWindow(), p=ratioAt(event), a=start/d, b=end/d;
          origin=p; initialStart=start; initialEnd=end;
          mode=Math.abs(p-a)<.06?'start':Math.abs(p-b)<.06?'end':(p>a&&p<b?'move':(p<a?'start':'end'));
          canvas.setPointerCapture(event.pointerId); event.preventDefault();
        });
        canvas.addEventListener('pointermove', event => {
          if (!mode) return;
          const d = getAudio().duration, delta=(ratioAt(event)-origin)*d, min=Math.min(.25,d);
          let start=initialStart, end=initialEnd;
          if (Math.abs(delta)>.015) suppressNextClick=true;
          if (mode==='move') { const len=end-start; start=Math.max(0,Math.min(d-len,initialStart+delta)); end=start+len; }
          else if (mode==='start') start=Math.max(0,Math.min(initialEnd-min,initialStart+delta));
          else end=Math.min(d,Math.max(initialStart+min,initialEnd+delta));
          setWindow(start,end); syncTrimLabels(); invalidateSimilarity(); drawWave(which);
          if (!getAudio().paused && (getAudio().currentTime<start || getAudio().currentTime>=end)) getAudio().currentTime=start;
          event.preventDefault();
        });
        const done=()=>{mode=null;};
        canvas.addEventListener('pointerup',done); canvas.addEventListener('pointercancel',done);
      }
    });
    dialog.addEventListener('input', onInput);
    dialog.addEventListener('change', onInput);
    document.addEventListener('keydown', event => { if (event.key !== 'Escape' || !active) return; const info = dialog.querySelector('[data-tamreen-info-popover]'); if (info && !info.hidden) { setInfoPopover(false); event.stopPropagation(); } else close(); });
    [ustadAudio, studentAudio].forEach((audio, index) => {
      const which = index ? 'student' : 'ustad';
      audio.addEventListener('timeupdate', () => { updateTimes(which); drawWave(which); });
      audio.addEventListener('play', () => updateTrackPlayLabel(which));
      audio.addEventListener('pause', () => updateTrackPlayLabel(which));
      audio.addEventListener('loadedmetadata', () => updateTrackMeta(which));
      audio.addEventListener('error', () => {
        audio.dataset.ready = 'false';
        const button = dialog.querySelector('[data-tamreen-play="' + (index ? 'student' : 'ustad') + '"]');
        if (button) button.disabled = true;
      });
      audio.addEventListener('ended', () => {
        if (isComparing) stopAll();
        else if (ustadAudio.paused && studentAudio.paused) setBothLabel(false);
      });
    });
  }

  function updateTimes(which) {
    const audio = which === 'ustad' ? ustadAudio : studentAudio;
    const node = dialog.querySelector('[data-tamreen-time="' + which + '"]');
    if (node) node.textContent = formatTime(audio.currentTime);
    const start = which === 'student' ? trimStart : ustadTrimStart;
    const end = which === 'student' ? trimEnd : ustadTrimEnd;
    if (active && end > start && audio.currentTime >= end && !audio.paused) {
      const wasTogether = !ustadAudio.paused && !studentAudio.paused;
      audio.pause();
      if (wasTogether) stopAll();
    }
  }
  function updateTrackMeta(which) {
    const audio = which === 'ustad' ? ustadAudio : studentAudio;
    const duration = Number.isFinite(audio.duration) ? audio.duration : 0;
    dialog.querySelector('[data-tamreen-duration="' + which + '"]').textContent = formatTime(duration);
    const playButton = dialog.querySelector('[data-tamreen-play="' + which + '"]');
    if (playButton) {
      playButton.disabled = false;
      playButton.dataset.ready = 'true';
    }
    audio.dataset.ready = 'true';
    if (which === 'student') { trimStart = 0; trimEnd = duration; }
    else { ustadTrimStart = 0; ustadTrimEnd = duration; }
    syncTrimLabels();
    updateCompareAvailability();
    drawWave(which);
    updateSimilarity();
  }
  async function decodeWave(which, blobOrUrl) {
    const canvas = dialog.querySelector('[data-tamreen-wave="' + which + '"]');
    try {
      let bytes;
      if (blobOrUrl instanceof Blob) bytes = await blobOrUrl.arrayBuffer();
      else {
        const response = await fetch(blobOrUrl);
        if (!response.ok) throw new Error('Audio unavailable');
        bytes = await response.arrayBuffer();
      }
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) throw new Error('This browser does not provide Web Audio decoding.');
      const ctx = new Ctx();
      try {
        // Support both Promise-based and callback-based decodeAudioData implementations.
        // Firefox and Chromium have differed across versions in how the returned value is exposed.
        buffers[which] = await new Promise((resolve, reject) => {
          let settled = false;
          const succeed = decoded => { if (!settled) { settled = true; resolve(decoded); } };
          const fail = error => { if (!settled) { settled = true; reject(error || new Error('Audio decoding failed')); } };
          try {
            const result = ctx.decodeAudioData(bytes.slice(0), succeed, fail);
            if (result && typeof result.then === 'function') result.then(succeed, fail);
          } catch (error) { fail(error); }
        });
      } finally {
        // A close failure must not discard audio that was decoded successfully.
        try { await ctx.close(); } catch (_) {}
      }
      drawWave(which);
    } catch (error) {
      canvas.classList.add('is-unavailable');
      canvas.dataset.decodeError = error && error.message ? error.message : 'Audio decoding failed';
      console.warn('Tamreen waveform decoding failed for ' + which + '.', error);
      const status = dialog.querySelector('[data-tamreen-status]');
      if (status) status.textContent = 'Waveform analysis could not decode one recording in this browser. Try reloading the recording; audio playback may still work.';
    }
  }
  function drawWave(which) {
    const canvas = dialog.querySelector('[data-tamreen-wave="' + which + '"]');
    const rect = canvas.getBoundingClientRect();
    const width = Math.max(280, Math.floor(rect.width || 560));
    const height = 76, dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = width * dpr; canvas.height = height * dpr;
    const ctx = canvas.getContext('2d'); ctx.scale(dpr, dpr); ctx.clearRect(0, 0, width, height);
    const audio = which === 'ustad' ? ustadAudio : studentAudio;
    const duration = Number.isFinite(audio.duration) ? audio.duration : 0;
    const start = which === 'ustad' ? ustadTrimStart : trimStart;
    const end = which === 'ustad' ? ustadTrimEnd : trimEnd;
    const a = duration ? Math.max(0, Math.min(width, start / duration * width)) : 0;
    const b = duration ? Math.max(a, Math.min(width, end / duration * width)) : width;
    ctx.fillStyle = 'rgba(66,145,112,.13)'; ctx.fillRect(a, 0, b-a, height);
    ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.fillRect(0,0,a,height); ctx.fillRect(b,0,width-b,height);
    const buffer = buffers[which];
    if (buffer) {
      const data=buffer.getChannelData(0), step=Math.max(1,Math.floor(data.length/width));
      ctx.strokeStyle=which==='ustad'?'#bd9a55':'#6b9bd5'; ctx.lineWidth=1.5; ctx.lineCap='round'; ctx.beginPath();
      for(let x=0;x<width;x++){let peak=0;for(let j=0;j<step;j++)peak=Math.max(peak,Math.abs(data[x*step+j]||0));const amp=Math.max(2,peak*height*.43);ctx.moveTo(x,height/2-amp);ctx.lineTo(x,height/2+amp);}
      ctx.stroke();
    } else {
      ctx.strokeStyle=which==='ustad'?'#bd9a55':'#6b9bd5';ctx.globalAlpha=.35;ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(0,height/2);ctx.lineTo(width,height/2);ctx.stroke();ctx.globalAlpha=1;
    }
    ctx.fillStyle='#4b9b78';ctx.fillRect(Math.max(0,a-1.5),0,3,height);ctx.fillRect(Math.min(width-3,b-1.5),0,3,height);
    if(duration>0){const x=Math.max(0,Math.min(width,audio.currentTime/duration*width));ctx.strokeStyle='#f4f7fb';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,height);ctx.stroke();ctx.fillStyle='#f4f7fb';ctx.beginPath();ctx.arc(x,5,3,0,Math.PI*2);ctx.fill();}
  }
  function updateCompareAvailability() {
    const ustadReady = ustadAudio.dataset.ready === 'true';
    const studentReady = studentAudio.dataset.ready === 'true';
    const ready = ustadReady && studentReady;
    const button = dialog.querySelector('[data-tamreen-both]');
    if (button) button.disabled = !ready;
    const stopButton = dialog.querySelector('[data-tamreen-stop]');
    if (stopButton) stopButton.disabled = !ready;
    const status = dialog.querySelector('[data-tamreen-status]');
    if (status) {
      status.textContent = ready
        ? 'Both recordings are ready. Select a section, then play together.'
        : 'Waiting for both recordings to load…';
    }
  }
  // Compact MFCC extraction: spectral features are substantially more discriminative
  // than an amplitude envelope, while remaining dependency-free in the browser.
  // MFCC extraction is bounded to a manageable number of frames for long recordings.
  // A longer hop is used for longer selections; this avoids freezing the UI before DTW starts.
  function mfccFrames(buffer, startSeconds, endSeconds) {
    if (!buffer || !buffer.numberOfChannels || !buffer.length || !Number.isFinite(buffer.sampleRate)) return null;
    const channel = buffer.getChannelData(0);
    const rate = buffer.sampleRate;
    const duration = channel.length / rate;
    const from = Math.max(0, Math.min(channel.length, Math.floor(Math.max(0, startSeconds || 0) * rate)));
    const requestedEnd = Number.isFinite(endSeconds) && endSeconds > 0 ? endSeconds : duration;
    const to = Math.max(from, Math.min(channel.length, Math.floor(requestedEnd * rate)));
    if (to - from < Math.floor(rate * 0.08)) return null;

    const fftSize = 2048, frameSize = Math.min(Math.round(rate * 0.025), fftSize);
    const hop = Math.max(Math.round(rate * 0.010), Math.ceil((to - from) / 600));
    const filters = 24, coefficients = 12;
    const hzToMel = hz => 2595 * Math.log10(1 + hz / 700);
    const melToHz = mel => 700 * (Math.pow(10, mel / 2595) - 1);
    const maxMel = hzToMel(rate / 2);
    const points = Array.from({ length: filters + 2 }, (_, i) => Math.floor((fftSize + 1) * melToHz(maxMel * i / (filters + 1)) / rate));
    const window = Array.from({ length: frameSize }, (_, i) => 0.54 - 0.46 * Math.cos(2 * Math.PI * i / Math.max(1, frameSize - 1)));
    const frames = [];
    for (let offset = from; offset + frameSize <= to; offset += hop) {
      const real = new Float64Array(fftSize), imag = new Float64Array(fftSize);
      let previous = channel[offset] || 0;
      for (let i = 0; i < frameSize; i++) {
        const sample = channel[offset + i] || 0;
        real[i] = (sample - 0.97 * previous) * window[i];
        previous = sample;
      }
      for (let i = 1, j = 0; i < fftSize; i++) {
        let bit = fftSize >> 1;
        for (; j & bit; bit >>= 1) j ^= bit;
        j ^= bit;
        if (i < j) { [real[i], real[j]] = [real[j], real[i]]; [imag[i], imag[j]] = [imag[j], imag[i]]; }
      }
      for (let len = 2; len <= fftSize; len <<= 1) {
        const angle = -2 * Math.PI / len, wr0 = Math.cos(angle), wi0 = Math.sin(angle);
        for (let base = 0; base < fftSize; base += len) {
          let wr = 1, wi = 0;
          for (let k = 0; k < len / 2; k++) {
            const even = base + k, odd = even + len / 2;
            const tr = wr * real[odd] - wi * imag[odd], ti = wr * imag[odd] + wi * real[odd];
            real[odd] = real[even] - tr; imag[odd] = imag[even] - ti;
            real[even] += tr; imag[even] += ti;
            const nextWr = wr * wr0 - wi * wi0; wi = wr * wi0 + wi * wr0; wr = nextWr;
          }
        }
      }
      const power = new Float64Array(fftSize / 2 + 1);
      for (let k = 0; k < power.length; k++) power[k] = (real[k] * real[k] + imag[k] * imag[k]) / fftSize;
      const energies = [];
      for (let m = 0; m < filters; m++) {
        const left = points[m], center = points[m + 1], right = points[m + 2];
        let energy = 0;
        for (let k = left; k < center; k++) energy += power[k] * (k - left) / Math.max(1, center - left);
        for (let k = center; k <= right; k++) energy += power[k] * (right - k) / Math.max(1, right - center);
        energies.push(Math.log(Math.max(1e-12, energy)));
      }
      const vector = [];
      for (let c = 1; c <= coefficients; c++) {
        let value = 0;
        for (let m = 0; m < filters; m++) value += energies[m] * Math.cos(Math.PI * c * (m + 0.5) / filters);
        vector.push(value * Math.sqrt(2 / filters));
      }
      const norm = Math.sqrt(vector.reduce((sum, value) => sum + value * value, 0));
      if (norm > 1e-9) frames.push(vector.map(value => value / norm));
    }
    return frames.length >= 3 ? frames : null;
  }

  // Average neighbouring feature vectors when necessary. This preserves the whole
  // recording's timeline while keeping the DTW matrix bounded for long selections.
  function compactFeatureFrames(frames, maximum = 440) {
    if (!frames || frames.length <= maximum) return frames;
    const compacted = [];
    for (let bucket = 0; bucket < maximum; bucket++) {
      const start = Math.floor(bucket * frames.length / maximum);
      const end = Math.max(start + 1, Math.floor((bucket + 1) * frames.length / maximum));
      const vector = new Array(frames[0].length).fill(0);
      for (let i = start; i < end; i++) {
        for (let k = 0; k < vector.length; k++) vector[k] += frames[i][k];
      }
      const count = end - start;
      const norm = Math.sqrt(vector.reduce((sum, value) => sum + (value / count) ** 2, 0));
      if (norm > 1e-9) compacted.push(vector.map(value => value / count / norm));
    }
    return compacted.length >= 3 ? compacted : null;
  }

  function dtwAcousticDistance(reference, student) {
    const aFrames = compactFeatureFrames(reference), bFrames = compactFeatureFrames(student);
    if (!aFrames || !bFrames) return null;
    const n = aFrames.length, m = bFrames.length;
    if (!n || !m || n * m > 250000) return null;
    const band = Math.max(Math.abs(n - m), Math.ceil(Math.max(n, m) * 0.22));
    let previous = new Float64Array(m + 1).fill(Infinity);
    let current = new Float64Array(m + 1).fill(Infinity);
    previous[0] = 0;
    for (let i = 1; i <= n; i++) {
      current.fill(Infinity);
      const from = Math.max(1, i - band), to = Math.min(m, i + band);
      for (let j = from; j <= to; j++) {
        const a = aFrames[i - 1], b = bFrames[j - 1];
        let dot = 0;
        for (let k = 0; k < a.length; k++) dot += a[k] * b[k];
        const cost = 1 - Math.max(-1, Math.min(1, dot));
        current[j] = cost + Math.min(previous[j], current[j - 1], previous[j - 1]);
      }
      const swap = previous; previous = current; current = swap;
    }
    const distance = previous[m] / Math.max(n, m);
    return Number.isFinite(distance) ? distance : null;
  }

  function setSimilarityState(message, buttonLabel) {
    const state = dialog.querySelector('[data-tamreen-similarity-state]');
    const button = dialog.querySelector('[data-tamreen-calculate]');
    if (state) state.textContent = message;
    if (button) button.querySelector('span').textContent = buttonLabel;
  }
  function invalidateSimilarity() {
    const value = dialog.querySelector('[data-tamreen-similarity]');
    const button = dialog.querySelector('[data-tamreen-calculate]');
    if (value) value.textContent = '—%';
    similarityCalculated = false;
    componentScores = null;
    setSimilarityState('Selection changed · calculate again', 'Recalculate similarity');
    if (button) button.disabled = !(buffers.ustad && buffers.student);
  }
  function updateSimilarity() {
    const button = dialog.querySelector('[data-tamreen-calculate]');
    if (button) button.disabled = !(buffers.ustad && buffers.student);
    if (!similarityCalculated) setSimilarityState('Ready when you are', 'Calculate similarity');
  }
  function calculateSimilarity() {
    if (!buffers.ustad || !buffers.student) {
      setSimilarityState('Audio analysis is still loading. Please try again shortly.', 'Try again');
      return;
    }
    const ustadEnd = ustadTrimEnd > ustadTrimStart ? ustadTrimEnd : buffers.ustad.duration;
    const studentEnd = trimEnd > trimStart ? trimEnd : buffers.student.duration;
    const ustad = mfccFrames(buffers.ustad, ustadTrimStart, ustadEnd);
    const student = mfccFrames(buffers.student, trimStart, studentEnd);
    if (!ustad || !student) {
      setSimilarityState('The selected sections are too short or contain no usable audio. Choose a longer section and try again.', 'Try again');
      return;
    }
    const distance = dtwAcousticDistance(ustad, student);
    if (!Number.isFinite(distance)) {
      setSimilarityState('These sections could not be aligned for comparison. Try shorter sections.', 'Try again');
      return;
    }
    lastAcousticDistance = distance;
    componentScores = { spectral: Math.max(0, Math.min(100, Math.exp(-3.2 * distance) * 100)), envelope: amplitudeEnvelopeSimilarity(buffers.ustad, ustadTrimStart, ustadEnd, buffers.student, trimStart, studentEnd), timing: durationMatch(ustadEnd - ustadTrimStart, studentEnd - trimStart) };
    renderComponentBreakdown();
    similarityCalculated = true;
    setSimilarityState('Based on the current selected sections', 'Recalculate similarity');
    const button = dialog.querySelector('[data-tamreen-calculate]');
    if (button) button.disabled = false;
  }
  function amplitudeEnvelopeSimilarity(a, aStart, aEnd, b, bStart, bEnd) {
    const envelope = (buffer, start, end) => {
      if (!buffer) return null;
      const data = buffer.getChannelData(0), rate = buffer.sampleRate;
      const from = Math.max(0, Math.floor(start * rate)), to = Math.min(data.length, Math.floor(end * rate));
      if (to <= from) return null;
      const values = [];
      for (let i = 0; i < 100; i++) {
        const left = from + Math.floor((to - from) * i / 100), right = Math.max(left + 1, from + Math.floor((to - from) * (i + 1) / 100));
        let energy = 0, count = 0;
        for (let j = left; j < Math.min(to, right); j++) { energy += data[j] * data[j]; count++; }
        values.push(Math.sqrt(energy / Math.max(1, count)));
      }
      const peak = Math.max(...values);
      return peak < 1e-7 ? null : values.map(v => v / peak);
    };
    const x = envelope(a, aStart, aEnd), y = envelope(b, bStart, bEnd);
    if (!x || !y) return null;
    const difference = x.reduce((sum, v, i) => sum + Math.abs(v - y[i]), 0) / x.length;
    return Math.max(0, Math.min(100, (1 - difference) * 100));
  }
  function normalizeComponentWeights() {
    const values = {};
    ['spectral','envelope','timing'].forEach(key => values[key] = Number(dialog.querySelector('[data-tamreen-weight="' + key + '"]').value) || 0);
    const total = values.spectral + values.envelope + values.timing;
    return total ? { spectral: values.spectral/total, envelope: values.envelope/total, timing: values.timing/total } : { spectral: 1/3, envelope: 1/3, timing: 1/3 };
  }
  function renderComponentBreakdown() {
    if (!componentScores) return;
    const weights = normalizeComponentWeights(), names = { spectral:'Spectral similarity', envelope:'Amplitude envelope', timing:'Duration alignment' };
    let sum = 0, activeWeight = 0;
    const html = Object.keys(names).map(key => {
      const score = componentScores[key], weight = weights[key], contribution = score == null ? null : score * weight;
      if (contribution != null) { sum += contribution; activeWeight += weight; }
      return '<div class="tamreen-component-row"><span>' + names[key] + '</span><strong>' + (score == null ? 'Unavailable' : Math.round(score) + '%') + '</strong><small>' + Math.round(weight*100) + '% weight · ' + (contribution == null ? '—' : contribution.toFixed(1) + ' pts') + '</small></div>';
    }).join('');
    dialog.querySelector('[data-tamreen-similarity]').textContent = Math.round(activeWeight ? sum/activeWeight : 0) + '%';
    dialog.querySelector('[data-tamreen-breakdown]').innerHTML = html;
    ['spectral','envelope','timing'].forEach(key => dialog.querySelector('[data-tamreen-weight-value="' + key + '"]').textContent = dialog.querySelector('[data-tamreen-weight="' + key + '"]').value + '%');
    dialog.querySelector('[data-tamreen-raw-distance]').textContent = 'Raw spectral distance: ' + lastAcousticDistance.toFixed(3);
  }
  function setInfoPopover(open) {
    const panel = dialog.querySelector('[data-tamreen-info-popover]'), trigger = dialog.querySelector('[data-tamreen-info-open]');
    if (!panel || !trigger) return;
    panel.hidden = !open; trigger.setAttribute('aria-expanded', String(open));
    if (!open) trigger.focus();
  }

  function syncTrimLabels() {
    dialog.querySelector('[data-tamreen-in-label]').textContent = formatTime(trimStart);
    dialog.querySelector('[data-tamreen-out-label]').textContent = formatTime(trimEnd);
    dialog.querySelector('[data-tamreen-length]').textContent = formatTime(Math.max(0,trimEnd-trimStart));
    drawWave('ustad'); drawWave('student');
  }
  function resetTrack(which) {
    if (isComparing) {
      ustadAudio.pause(); studentAudio.pause(); isComparing = false; setBothLabel(false);
    }
    const audio = which === 'ustad' ? ustadAudio : studentAudio;
    const start = which === 'ustad' ? ustadTrimStart : trimStart;
    audio.pause(); audio.currentTime = start;
    updateTrackPlayLabel(which); updateTimes(which); drawWave(which);
  }
  function stopAll() {
    isComparing = false;
    ustadAudio.pause(); studentAudio.pause();
    if (ustadAudio.dataset.ready === 'true') ustadAudio.currentTime = ustadTrimStart;
    if (studentAudio.dataset.ready === 'true') studentAudio.currentTime = trimStart;
    setBothLabel(false); updateTrackPlayLabel('ustad'); updateTrackPlayLabel('student');
    updateTimes('ustad'); updateTimes('student'); drawWave('ustad'); drawWave('student');
    const stopButton=dialog.querySelector('[data-tamreen-stop]'); if(stopButton) stopButton.disabled=!(ustadAudio.dataset.ready==='true'&&studentAudio.dataset.ready==='true');
  }
  function setBothLabel(playing) {
    const button = dialog.querySelector('[data-tamreen-both]');
    button.classList.toggle('is-playing', playing);
    button.innerHTML = icon(playing ? 'pause' : 'both') + '<span>' + (playing ? 'Pause both' : 'Play together') + '</span>';
  }
  function updateTrackPlayLabel(which) {
    const audio=which==='ustad'?ustadAudio:studentAudio, button=dialog.querySelector('[data-tamreen-play="'+which+'"]');
    if(!button)return;
    const playing=!audio.paused; button.innerHTML=icon(playing?'pause':'play');
    button.setAttribute('aria-label',(playing?'Pause ':'Play ')+(which==='ustad'?'Ustad':'student recording'));
  }
  function applyMute(which) {
    const audio=which==='ustad'?ustadAudio:studentAudio, button=dialog.querySelector('[data-tamreen-mute="'+which+'"]');
    audio.volume=muted[which]?0:(isComparing?(which==='ustad'?1-balanceValue:balanceValue):1);
    button.innerHTML=icon(muted[which]?'unmute':'mute');
    button.setAttribute('aria-label',(muted[which]?'Unmute ':'Mute ')+(which==='ustad'?'Ustad':'student recording'));
    button.classList.toggle('is-muted',muted[which]);
  }
  async function play(which) {
    isComparing = false;
    const audio = which === 'ustad' ? ustadAudio : studentAudio;
    const other = which === 'ustad' ? studentAudio : ustadAudio;
    other.pause();
    if (audio.dataset.ready !== 'true') return;
    if (!audio.paused) { audio.pause(); return; }
    audio.volume = muted[which] ? 0 : 1; other.volume = muted[which === 'ustad' ? 'student' : 'ustad'] ? 0 : 1;
    const start = which === 'student' ? trimStart : ustadTrimStart;
    const end = which === 'student' ? trimEnd : ustadTrimEnd;
    if (audio.currentTime < start || audio.currentTime >= end) audio.currentTime = start;
    audio.playbackRate = Number(dialog.querySelector('[data-tamreen-speed]').value);
    await audio.play();
  }
  function playBoth() {
    if(ustadAudio.dataset.ready!=='true'||studentAudio.dataset.ready!=='true')return;
    if(!ustadAudio.paused||!studentAudio.paused){
      ustadAudio.pause(); studentAudio.pause(); isComparing = false; setBothLabel(false);
      updateTrackPlayLabel('ustad'); updateTrackPlayLabel('student'); return;
    }
    if (ustadAudio.currentTime < ustadTrimStart || ustadAudio.currentTime >= ustadTrimEnd) ustadAudio.currentTime = ustadTrimStart;
    if (studentAudio.currentTime < trimStart || studentAudio.currentTime >= trimEnd) studentAudio.currentTime = trimStart;
    const speed = Number(dialog.querySelector('[data-tamreen-speed]').value);
    ustadAudio.playbackRate = speed;
    studentAudio.playbackRate = speed;
    balanceValue = Number(dialog.querySelector('[data-tamreen-balance]').value) / 100;
    isComparing = true;
    ustadAudio.volume = muted.ustad ? 0 : 1 - balanceValue;
    studentAudio.volume = muted.student ? 0 : balanceValue;

    // Start both tracks synchronously within the user's click gesture.
    const ustadPlayback = ustadAudio.play();
    const studentPlayback = studentAudio.play();
    Promise.allSettled([ustadPlayback, studentPlayback]).then(results => {
      const bothStarted = results.every(result => result.status === 'fulfilled');
      setBothLabel(bothStarted);
      if (bothStarted) return;

      stopAll();
      const status = dialog.querySelector('[data-tamreen-status]');
      if (status) {
        status.textContent = 'Could not start both recordings. Try each track once, then compare again.';
      }
      const failed = results.find(result => result.status === 'rejected');
      if (failed) console.warn('Comparison playback failed.', failed.reason);
    });
  }
  function onInput(event) {
    const target = event.target;
    if (target.matches('[data-tamreen-weight]')) {
      ['spectral','envelope','timing'].forEach(key => dialog.querySelector('[data-tamreen-weight-value="' + key + '"]').textContent = dialog.querySelector('[data-tamreen-weight="' + key + '"]').value + '%');
      if (similarityCalculated) renderComponentBreakdown();
    } else if (target.matches('[data-tamreen-speed]')) {
      ustadAudio.playbackRate = studentAudio.playbackRate = Number(target.value);
    } else if (target.matches('[data-tamreen-balance]')) {
      const balance = Number(target.value) / 100;
      balanceValue = balance;
      ustadAudio.volume = muted.ustad ? 0 : 1 - balanceValue;
      studentAudio.volume = muted.student ? 0 : balanceValue;
    }
  }

  function onClick(event) {
    if (event.target.closest('[data-tamreen-info-open]')) { setInfoPopover(true); return; }
    if (event.target.closest('[data-tamreen-info-close]')) { setInfoPopover(false); return; }
    const info = dialog.querySelector('[data-tamreen-info-popover]');
    if (info && !info.hidden && !event.target.closest('.tamreen-info')) setInfoPopover(false);
    if (event.target.closest('[data-tamreen-close]')) { close(); return; }
    const playButton = event.target.closest('[data-tamreen-play]');
    if (playButton) { play(playButton.dataset.tamreenPlay).catch(() => {}); return; }
    if (event.target.closest('[data-tamreen-both]')) { playBoth(); return; }
    if (event.target.closest('[data-tamreen-stop]')) { stopAll(); return; }
    const resetButton = event.target.closest('[data-tamreen-reset-track]');
    if (resetButton) { resetTrack(resetButton.dataset.tamreenResetTrack); return; }
    if (event.target.closest('[data-tamreen-calculate]')) { calculateSimilarity(); return; }
    const muteButton=event.target.closest('[data-tamreen-mute]');
    if(muteButton){const which=muteButton.dataset.tamreenMute;muted[which]=!muted[which];applyMute(which);return;}
    if (event.target.closest('[data-tamreen-reset]')) {
      trimStart = 0; trimEnd = Number.isFinite(studentAudio.duration) ? studentAudio.duration : 0;
      ustadTrimStart = 0; ustadTrimEnd = Number.isFinite(ustadAudio.duration) ? ustadAudio.duration : 0;
      syncTrimLabels(); invalidateSimilarity();
    }
  }
  async function open(sura, aya) {
    if (!dialog) build();
    const api = window.QuranMemorizerReader;
    if (!api) return;
    const blob = await api.getTamreenRecording(sura, aya);
    if (!blob) return;
    close();
    currentSura = Number(sura); currentAya = Number(aya); active = true;
    buffers = { ustad: null, student: null };
    if (objectUrl) URL.revokeObjectURL(objectUrl);
    objectUrl = URL.createObjectURL(blob);
    ustadAudio.dataset.ready = 'false'; studentAudio.dataset.ready = 'false';
    dialog.querySelectorAll('[data-tamreen-play]').forEach(button => { button.disabled = true; });
    ustadAudio.src = api.getTamreenUstadUrl(currentSura, currentAya);
    studentAudio.src = objectUrl;
    // Start media loading now; waveform decoding must not block audio metadata.
    ustadAudio.load(); studentAudio.load();
    dialog.querySelector('[data-tamreen-reference]').textContent = 'Surah ' + currentSura + ' · Ayah ' + currentAya;
    dialog.hidden = false;
    document.body.classList.add('tamreen-open');
    dialog.querySelector('[data-tamreen-similarity]').textContent = '—%';
    lastAcousticDistance = null;
    componentScores = null;
    dialog.querySelector('[data-tamreen-weight="spectral"]').value = '55';
    dialog.querySelector('[data-tamreen-weight="envelope"]').value = '30';
    dialog.querySelector('[data-tamreen-weight="timing"]').value = '15';
    ['spectral','envelope','timing'].forEach(key => dialog.querySelector('[data-tamreen-weight-value="' + key + '"]').textContent = dialog.querySelector('[data-tamreen-weight="' + key + '"]').value + '%');
    dialog.querySelector('[data-tamreen-breakdown]').innerHTML = '<small>Component scores and contributions appear after calculation.</small>';
    dialog.querySelector('[data-tamreen-raw-distance]').textContent = 'Raw spectral distance: not calculated yet';
    similarityCalculated = false; setSimilarityState('Choose sections, then calculate.', 'Calculate similarity');
    muted.ustad = false; muted.student = false; applyMute('ustad'); applyMute('student');
    dialog.querySelector('[data-tamreen-speed]').value = '1';
    dialog.querySelector('[data-tamreen-balance]').value = '50';
    balanceValue = 0.5; isComparing = false;
    dialog.querySelectorAll('[data-tamreen-time]').forEach(node => node.textContent = '0:00');
    dialog.querySelectorAll('[data-tamreen-duration]').forEach(node => node.textContent = '—');
    drawWave('ustad'); drawWave('student');
    await Promise.all([decodeWave('ustad', ustadAudio.src), decodeWave('student', blob)]);
    if (!active) return;
    drawWave('ustad'); drawWave('student'); updateSimilarity();
    dialog.querySelector('.tamreen-close').focus();
  }
  function close() {
    if (!dialog || dialog.hidden) return;
    active = false; stopAll();
    ustadAudio.removeAttribute('src'); studentAudio.removeAttribute('src');
    ustadAudio.load(); studentAudio.load();
    dialog.hidden = true;
    document.body.classList.remove('tamreen-open');
    if (objectUrl) URL.revokeObjectURL(objectUrl);
    objectUrl = null;
  }

  window.QuranMemorizerTamreen = Object.freeze({ open, close, durationMatch });
})();
