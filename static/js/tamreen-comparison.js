(() => {
  'use strict';

  const ICONS = {
    close: '<path d="m6 6 12 12M18 6 6 18"/>',
    play: '<path d="m8 5 11 7-11 7z" fill="currentColor" stroke="none"/>',
    pause: '<path d="M8 5h3v14H8zM15 5h3v14h-3z" fill="currentColor" stroke="none"/>',
    both: '<path d="M4 7h3l2-4 4 18 3-12 2 6h3"/>',
    reset: '<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/>'
  };
  const icon = name => '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">' + (ICONS[name] || ICONS.play) + '</svg>';
  const formatTime = value => {
    const seconds = Number.isFinite(value) ? Math.max(0, value) : 0;
    return Math.floor(seconds / 60) + ':' + String(Math.floor(seconds % 60)).padStart(2, '0');
  };
  const durationMatch = (a, b) => !a || !b ? 0 : Math.round(Math.min(a, b) / Math.max(a, b) * 100);

  let dialog, ustadAudio, studentAudio, objectUrl, buffers = { ustad: null, student: null };
  let active = false, trimStart = 0, trimEnd = 0, currentSura = 0, currentAya = 0;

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
            <div class="tamreen-track-head"><span class="tamreen-avatar">U</span><div><strong>Ustad</strong><small>Reference</small></div><button class="tamreen-icon-btn" type="button" data-tamreen-play="ustad" aria-label="Play Ustad">${icon('play')}</button></div>
            <canvas class="tamreen-wave" data-tamreen-wave="ustad" height="76" aria-label="Ustad waveform"></canvas>
            <div class="tamreen-track-foot"><span data-tamreen-time="ustad">0:00</span><span data-tamreen-duration="ustad">—</span></div>
          </article>
          <article class="tamreen-track tamreen-student">
            <div class="tamreen-track-head"><span class="tamreen-avatar">S</span><div><strong>Student</strong><small>Your recording</small></div><button class="tamreen-icon-btn" type="button" data-tamreen-play="student" aria-label="Play student recording">${icon('play')}</button></div>
            <canvas class="tamreen-wave" data-tamreen-wave="student" height="76" aria-label="Student waveform"></canvas>
            <div class="tamreen-track-foot"><span data-tamreen-time="student">0:00</span><span data-tamreen-duration="student">—</span></div>
          </article>
        </div>
        <div class="tamreen-controls">
          <button class="tamreen-main-play" type="button" data-tamreen-both>${icon('both')}<span>Play together</span></button>
          <div class="tamreen-control-row"><label for="tamreenSpeed">Speed</label><select id="tamreenSpeed" data-tamreen-speed><option value="0.7">0.7×</option><option value="0.85">0.85×</option><option value="1" selected>1×</option><option value="1.15">1.15×</option></select><label for="tamreenBalance">Balance</label><input id="tamreenBalance" data-tamreen-balance type="range" min="0" max="100" value="50" aria-label="Ustad and student volume balance"></div>
        </div>
        <section class="tamreen-trim">
          <div class="tamreen-section-title"><strong>Student trim</strong><button type="button" class="tamreen-reset" data-tamreen-reset>${icon('reset')} Reset</button></div>
          <div class="tamreen-trim-row"><label for="tamreenIn">In</label><input id="tamreenIn" data-tamreen-in type="range" min="0" max="100" value="0"><output data-tamreen-in-label>0:00</output></div>
          <div class="tamreen-trim-row"><label for="tamreenOut">Out</label><input id="tamreenOut" data-tamreen-out type="range" min="0" max="100" value="100"><output data-tamreen-out-label>0:00</output></div>
          <p class="tamreen-hint">Trim is used for comparison playback; your saved original stays untouched.</p>
        </section>
        <footer class="tamreen-foot"><div class="tamreen-match"><span data-tamreen-match>—</span><small>Duration match</small></div><p>Compare timing and pauses by ear. This is not a Tajweed or pronunciation score.</p></footer>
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
      canvas.addEventListener('click', event => {
        const rect = canvas.getBoundingClientRect();
        const ratio = Math.max(0, Math.min(1, (event.clientX - rect.left) / rect.width));
        const audio = canvas.dataset.tamreenWave === 'ustad' ? ustadAudio : studentAudio;
        const duration = Number.isFinite(audio.duration) ? audio.duration : 0;
        audio.currentTime = canvas.dataset.tamreenWave === 'student'
          ? trimStart + ratio * Math.max(0, trimEnd - trimStart)
          : ratio * duration;
      });
      canvas.addEventListener('keydown', event => {
        if (!['ArrowLeft', 'ArrowRight'].includes(event.key)) return;
        event.preventDefault();
        const audio = canvas.dataset.tamreenWave === 'ustad' ? ustadAudio : studentAudio;
        audio.currentTime = Math.max(0, audio.currentTime + (event.key === 'ArrowRight' ? 2 : -2));
      });
    });
    dialog.addEventListener('input', onInput);
    dialog.addEventListener('change', onInput);
    document.addEventListener('keydown', event => { if (event.key === 'Escape' && active) close(); });
    [ustadAudio, studentAudio].forEach((audio, index) => {
      audio.addEventListener('timeupdate', () => updateTimes(index ? 'student' : 'ustad'));
      audio.addEventListener('loadedmetadata', () => updateTrackMeta(index ? 'student' : 'ustad'));
      audio.addEventListener('error', () => {
        audio.dataset.ready = 'false';
        const button = dialog.querySelector('[data-tamreen-play="' + (index ? 'student' : 'ustad') + '"]');
        if (button) button.disabled = true;
      });
      audio.addEventListener('ended', () => {
        if (ustadAudio.paused && studentAudio.paused) setBothLabel(false);
      });
    });
  }

  function updateTimes(which) {
    const audio = which === 'ustad' ? ustadAudio : studentAudio;
    const node = dialog.querySelector('[data-tamreen-time="' + which + '"]');
    if (node) node.textContent = formatTime(audio.currentTime);
    if (which === 'student' && active && trimEnd > trimStart && audio.currentTime >= trimEnd && !audio.paused) audio.pause();
  }
  function updateTrackMeta(which) {
    const audio = which === 'ustad' ? ustadAudio : studentAudio;
    const duration = Number.isFinite(audio.duration) ? audio.duration : 0;
    dialog.querySelector('[data-tamreen-duration="' + which + '"]').textContent = formatTime(duration);
    if (which === 'student') {
      trimStart = 0; trimEnd = duration;
      const start = dialog.querySelector('[data-tamreen-in]');
      const end = dialog.querySelector('[data-tamreen-out]');
      start.max = String(Math.max(1, Math.round(duration * 10)));
      end.max = start.max; end.value = start.max;
      syncTrimLabels();
    }
    drawWave(which);
    const playButton = dialog.querySelector('[data-tamreen-play="' + which + '"]');
    if (playButton) { playButton.disabled = false; playButton.dataset.ready = 'true'; }
    updateMatch();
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
      if (!Ctx) return;
      const ctx = new Ctx();
      try { buffers[which] = await ctx.decodeAudioData(bytes.slice(0)); }
      finally { await ctx.close(); }
      drawWave(which);
    } catch (_) {
      canvas.classList.add('is-unavailable');
    }
  }
  function drawWave(which) {
    const canvas = dialog.querySelector('[data-tamreen-wave="' + which + '"]');
    const rect = canvas.getBoundingClientRect();
    const width = Math.max(280, Math.floor(rect.width || 560));
    const height = 76, dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = width * dpr; canvas.height = height * dpr;
    const ctx = canvas.getContext('2d');
    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, width, height);
    const buffer = buffers[which];
    if (!buffer) {
      ctx.strokeStyle = which === 'ustad' ? '#bd9a55' : '#6b9bd5';
      ctx.globalAlpha = .35; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(0, height / 2); ctx.lineTo(width, height / 2); ctx.stroke();
      return;
    }
    const data = buffer.getChannelData(0), step = Math.max(1, Math.floor(data.length / width));
    ctx.strokeStyle = which === 'ustad' ? '#bd9a55' : '#6b9bd5';
    ctx.lineWidth = 1.5; ctx.lineCap = 'round'; ctx.beginPath();
    for (let x = 0; x < width; x++) {
      let peak = 0;
      for (let j = 0; j < step; j++) peak = Math.max(peak, Math.abs(data[x * step + j] || 0));
      const amplitude = Math.max(2, peak * height * .43);
      ctx.moveTo(x, height / 2 - amplitude); ctx.lineTo(x, height / 2 + amplitude);
    }
    ctx.stroke();
  }
  function updateMatch() {
    const a = ustadAudio.duration, b = studentAudio.duration;
    dialog.querySelector('[data-tamreen-match]').textContent = Number.isFinite(a) && Number.isFinite(b) ? durationMatch(a, b) + '%' : '—';
  }
  function syncTrimLabels() {
    dialog.querySelector('[data-tamreen-in-label]').textContent = formatTime(trimStart);
    dialog.querySelector('[data-tamreen-out-label]').textContent = formatTime(trimEnd);
  }
  function stopAll() { ustadAudio.pause(); studentAudio.pause(); setBothLabel(false); }
  function setBothLabel(playing) {
    const button = dialog.querySelector('[data-tamreen-both]');
    button.classList.toggle('is-playing', playing);
    button.querySelector('span').textContent = playing ? 'Pause both' : 'Play together';
  }
  async function play(which) {
    const audio = which === 'ustad' ? ustadAudio : studentAudio;
    const other = which === 'ustad' ? studentAudio : ustadAudio;
    other.pause();
    if (audio.dataset.ready !== 'true') return;
    if (!audio.paused) { audio.pause(); return; }
    audio.volume = 1; other.volume = 1;
    if (which === 'student' && (audio.currentTime < trimStart || audio.currentTime >= trimEnd)) audio.currentTime = trimStart;
    if (which === 'ustad' && audio.currentTime >= audio.duration) audio.currentTime = 0;
    audio.playbackRate = Number(dialog.querySelector('[data-tamreen-speed]').value);
    await audio.play();
  }
  async function playBoth() {
    if (ustadAudio.dataset.ready !== 'true' || studentAudio.dataset.ready !== 'true') return;
    if (!ustadAudio.paused || !studentAudio.paused) { stopAll(); return; }
    const start = Math.max(0, ustadAudio.currentTime || 0);
    ustadAudio.currentTime = start >= ustadAudio.duration ? 0 : start;
    studentAudio.currentTime = trimStart;
    const speed = Number(dialog.querySelector('[data-tamreen-speed]').value);
    ustadAudio.playbackRate = speed; studentAudio.playbackRate = speed;
    const balance = Number(dialog.querySelector('[data-tamreen-balance]').value) / 100;
    ustadAudio.volume = 1 - balance; studentAudio.volume = balance;
    const results = await Promise.allSettled([ustadAudio.play(), studentAudio.play()]);
    const bothStarted = results.every(result => result.status === 'fulfilled');
    setBothLabel(bothStarted);
    if (!bothStarted) {
      ustadAudio.pause(); studentAudio.pause();
      const failed = results.find(result => result.status === 'rejected');
      if (failed) console.warn('A comparison track could not start.', failed.reason);
    }
  }
  function onInput(event) {
    const target = event.target;
    if (target.matches('[data-tamreen-speed]')) {
      ustadAudio.playbackRate = studentAudio.playbackRate = Number(target.value);
    } else if (target.matches('[data-tamreen-balance]')) {
      const balance = Number(target.value) / 100;
      ustadAudio.volume = 1 - balance; studentAudio.volume = balance;
    } else if (target.matches('[data-tamreen-in], [data-tamreen-out]')) {
      const duration = Number.isFinite(studentAudio.duration) ? studentAudio.duration : 0;
      const startInput = dialog.querySelector('[data-tamreen-in]');
      const endInput = dialog.querySelector('[data-tamreen-out]');
      let start = Number(startInput.value) / 10, end = Number(endInput.value) / 10;
      if (target.matches('[data-tamreen-in]') && start >= end) start = Math.max(0, end - .1);
      if (target.matches('[data-tamreen-out]') && end <= start) end = Math.min(duration, start + .1);
      startInput.value = String(Math.round(start * 10)); endInput.value = String(Math.round(end * 10));
      trimStart = start; trimEnd = Math.min(duration, end);
      if (!studentAudio.paused && studentAudio.currentTime < trimStart) studentAudio.currentTime = trimStart;
      syncTrimLabels();
    }
  }
  function onClick(event) {
    if (event.target.closest('[data-tamreen-close]')) { close(); return; }
    const playButton = event.target.closest('[data-tamreen-play]');
    if (playButton) { play(playButton.dataset.tamreenPlay).catch(() => {}); return; }
    if (event.target.closest('[data-tamreen-both]')) { playBoth(); return; }
    if (event.target.closest('[data-tamreen-reset]')) {
      trimStart = 0; trimEnd = Number.isFinite(studentAudio.duration) ? studentAudio.duration : 0;
      dialog.querySelector('[data-tamreen-in]').value = '0';
      dialog.querySelector('[data-tamreen-out]').value = dialog.querySelector('[data-tamreen-out]').max;
      syncTrimLabels();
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
    dialog.querySelector('[data-tamreen-reference]').textContent = 'Surah ' + currentSura + ' · Ayah ' + currentAya;
    dialog.hidden = false;
    document.body.classList.add('tamreen-open');
    dialog.querySelector('[data-tamreen-match]').textContent = '—';
    dialog.querySelector('[data-tamreen-speed]').value = '1';
    dialog.querySelector('[data-tamreen-balance]').value = '50';
    dialog.querySelectorAll('[data-tamreen-time]').forEach(node => node.textContent = '0:00');
    dialog.querySelectorAll('[data-tamreen-duration]').forEach(node => node.textContent = '—');
    drawWave('ustad'); drawWave('student');
    await Promise.all([decodeWave('ustad', ustadAudio.src), decodeWave('student', blob)]);
    if (!active) return;
    ustadAudio.load(); studentAudio.load();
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
