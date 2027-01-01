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
            <canvas class="tamreen-wave" data-tamreen-wave="student" height="76" aria-label="Student recording. Drag the highlighted window to select the part to compare."></canvas>
            <div class="tamreen-track-foot"><span data-tamreen-time="student">0:00</span><span data-tamreen-duration="student">—</span></div>
          </article>
        </div>
        <div class="tamreen-controls">
          <button class="tamreen-main-play" type="button" data-tamreen-both disabled>${icon('both')}<span>Play together</span></button><p class="tamreen-status" data-tamreen-status role="status">Loading both recordings…</p>
          <div class="tamreen-control-row"><label for="tamreenSpeed">Speed</label><select id="tamreenSpeed" data-tamreen-speed><option value="0.7">0.7×</option><option value="0.85">0.85×</option><option value="1" selected>1×</option><option value="1.15">1.15×</option></select><label for="tamreenBalance">Balance</label><input id="tamreenBalance" data-tamreen-balance type="range" min="0" max="100" value="50" aria-label="Ustad and student volume balance"></div>
        </div>
        <section class="tamreen-trim"><div class="tamreen-section-title"><strong>Choose a listening section</strong><button type="button" class="tamreen-reset" data-tamreen-reset>${icon('reset')} Full recording</button></div><div class="tamreen-selection-readout"><span>Start <strong data-tamreen-in-label>0:00</strong></span><span>End <strong data-tamreen-out-label>—</strong></span><span>Selected <strong data-tamreen-length>—</strong></span></div><p class="tamreen-hint">On the Student waveform, drag the highlighted window to move it. Drag either edge to change its length. Your saved recording is never altered.</p></section>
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
      if (canvas.dataset.tamreenWave === 'student') {
        let mode = null, origin = 0, initialStart = 0, initialEnd = 0;
        const ratioAt = event => { const r = canvas.getBoundingClientRect(); return Math.max(0,Math.min(1,(event.clientX-r.left)/Math.max(1,r.width))); };
        canvas.addEventListener('pointerdown', event => {
          const d = studentAudio.duration; if (!Number.isFinite(d) || d <= 0) return;
          const p=ratioAt(event), a=trimStart/d, b=trimEnd/d; origin=p; initialStart=trimStart; initialEnd=trimEnd;
          mode=Math.abs(p-a)<.06?'start':Math.abs(p-b)<.06?'end':(p>a&&p<b?'move':(p<a?'start':'end'));
          canvas.setPointerCapture(event.pointerId); event.preventDefault();
        });
        canvas.addEventListener('pointermove', event => {
          if (!mode) return;
          const d = studentAudio.duration;
          const delta = (ratioAt(event) - origin) * d;
          const min = Math.min(.25, d);
          if (Math.abs(delta) > .015) suppressNextClick = true;
          if(mode==='move'){const len=initialEnd-initialStart;trimStart=Math.max(0,Math.min(d-len,initialStart+delta));trimEnd=trimStart+len;}
          else if(mode==='start')trimStart=Math.max(0,Math.min(trimEnd-min,initialStart+delta));
          else trimEnd=Math.min(d,Math.max(trimStart+min,initialEnd+delta));
          syncTrimLabels();drawWave('student');
          if(!studentAudio.paused&&(studentAudio.currentTime<trimStart||studentAudio.currentTime>=trimEnd))studentAudio.currentTime=trimStart;
          event.preventDefault();
        });
        const done = () => { mode = null; };
        canvas.addEventListener('pointerup', done);
        canvas.addEventListener('pointercancel', done);
      }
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
    const playButton = dialog.querySelector('[data-tamreen-play="' + which + '"]');
    if (playButton) {
      playButton.disabled = false;
      playButton.dataset.ready = 'true';
    }
    audio.dataset.ready = 'true';
    if (which === 'student') {
      trimStart = 0;
      trimEnd = duration;
      syncTrimLabels();
    }
    updateCompareAvailability();
    drawWave(which);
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
    if(which==='student'&&Number.isFinite(studentAudio.duration)&&studentAudio.duration>0){
      const a=Math.max(0,Math.min(width,trimStart/studentAudio.duration*width)),b=Math.max(a,Math.min(width,trimEnd/studentAudio.duration*width));
      ctx.fillStyle='rgba(66,145,112,.17)';ctx.fillRect(a,0,b-a,height);
      ctx.fillStyle='#4b9b78';ctx.fillRect(Math.max(0,a-1.5),0,3,height);ctx.fillRect(Math.min(width-3,b-1.5),0,3,height);
      ctx.fillStyle='rgba(0,0,0,.34)';ctx.fillRect(0,0,a,height);ctx.fillRect(b,0,width-b,height);
    }
  }
  function updateCompareAvailability() {
    const ustadReady = ustadAudio.dataset.ready === 'true';
    const studentReady = studentAudio.dataset.ready === 'true';
    const ready = ustadReady && studentReady;
    const button = dialog.querySelector('[data-tamreen-both]');
    if (button) button.disabled = !ready;
    const status = dialog.querySelector('[data-tamreen-status]');
    if (status) {
      status.textContent = ready
        ? 'Both recordings are ready. Select a section, then play together.'
        : 'Waiting for both recordings to load…';
    }
  }
  function updateMatch() {
    const a = ustadAudio.duration, b = studentAudio.duration;
    dialog.querySelector('[data-tamreen-match]').textContent = Number.isFinite(a) && Number.isFinite(b) ? durationMatch(a, b) + '%' : '—';
  }
  function syncTrimLabels() {
    dialog.querySelector('[data-tamreen-in-label]').textContent = formatTime(trimStart);
    dialog.querySelector('[data-tamreen-out-label]').textContent = formatTime(trimEnd);
    dialog.querySelector('[data-tamreen-length]').textContent = formatTime(Math.max(0,trimEnd-trimStart));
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
  function playBoth() {
    if(ustadAudio.dataset.ready!=='true'||studentAudio.dataset.ready!=='true')return;
    if(!ustadAudio.paused||!studentAudio.paused){stopAll();return;}
    ustadAudio.currentTime = 0;
    studentAudio.currentTime = trimStart;
    const speed = Number(dialog.querySelector('[data-tamreen-speed]').value);
    ustadAudio.playbackRate = speed;
    studentAudio.playbackRate = speed;
    const balance = Number(dialog.querySelector('[data-tamreen-balance]').value) / 100;
    ustadAudio.volume = 1 - balance;
    studentAudio.volume = balance;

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
    if (target.matches('[data-tamreen-speed]')) {
      ustadAudio.playbackRate = studentAudio.playbackRate = Number(target.value);
    } else if (target.matches('[data-tamreen-balance]')) {
      const balance = Number(target.value) / 100;
      ustadAudio.volume = 1 - balance;
      studentAudio.volume = balance;
    }
  }

  function onClick(event) {
    if (event.target.closest('[data-tamreen-close]')) { close(); return; }
    const playButton = event.target.closest('[data-tamreen-play]');
    if (playButton) { play(playButton.dataset.tamreenPlay).catch(() => {}); return; }
    if (event.target.closest('[data-tamreen-both]')) { playBoth(); return; }
    if (event.target.closest('[data-tamreen-reset]')) {
      trimStart = 0; trimEnd = Number.isFinite(studentAudio.duration) ? studentAudio.duration : 0;
      syncTrimLabels(); drawWave('student');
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
    dialog.querySelector('[data-tamreen-match]').textContent = '—';
    dialog.querySelector('[data-tamreen-speed]').value = '1';
    dialog.querySelector('[data-tamreen-balance]').value = '50';
    dialog.querySelectorAll('[data-tamreen-time]').forEach(node => node.textContent = '0:00');
    dialog.querySelectorAll('[data-tamreen-duration]').forEach(node => node.textContent = '—');
    drawWave('ustad'); drawWave('student');
    await Promise.all([decodeWave('ustad', ustadAudio.src), decodeWave('student', blob)]);
    if (!active) return;
    drawWave('student');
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
