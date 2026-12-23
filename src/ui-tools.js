// Outils tab: tuner (microphone) and metronome.
import { detectPitch, closestString, verdict, IN_TUNE } from './pitch.js';
import { createLoop, aheadOfPage } from './loop.js';
import { audioContext, openChannel, playNotes } from './audio.js';
import { bassOf } from './tunings.js';

const $ = id => document.getElementById(id);
const READ_MS = 100;
const HOLD_MS = 1500; // keep the last reading while the string fades

export function setupTools({ settings, save, getTuning }) {
  // --- Tuner ---
  let mic = null; // { stream, source, timer }
  let attempt = 0; // outdated microphone answers are dropped
  const strings = () => ($('tuner-for').value === 'bass' ? bassOf(getTuning()) : getTuning());

  function idle(text) {
    $('tuner-note').textContent = '–';
    $('tuner-state').textContent = text;
    $('needle').style.left = '50%';
    $('tuner').classList.remove('ok');
    [...$('tuner-strings').children].forEach(b => b.classList.remove('playing'));
  }

  function renderStrings() {
    const { midi, strings: names } = strings();
    $('tuner-strings').replaceChildren(...names.map((n, i) => {
      const b = document.createElement('button');
      const label = n[0].toUpperCase() + n.slice(1);
      b.textContent = label;
      b.setAttribute('aria-label', `Écouter la corde ${label}`);
      b.onclick = () => playNotes([midi[i]], 0);
      return b;
    }));
    $('tuner-capo').hidden = !settings.capo;
  }

  function stopTuner(text = 'Active le micro, puis joue une corde.') {
    attempt++;
    if (mic) {
      clearInterval(mic.timer);
      mic.source.disconnect();
      mic.stream.getTracks().forEach(t => t.stop());
      mic = null;
    }
    $('tuner-toggle').textContent = 'Activer le micro';
    $('tuner-toggle').setAttribute('aria-pressed', 'false');
    idle(text);
  }

  async function startTuner() {
    const mine = ++attempt;
    if (!navigator.mediaDevices?.getUserMedia) { idle("Ce navigateur ne donne pas accès au micro."); return; }
    const ctx = audioContext();
    idle('Autorise le micro dans le navigateur…');
    let stream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
    } catch (e) {
      if (mine === attempt) idle(e.name === 'NotAllowedError' ? 'Micro refusé. Autorise-le dans les réglages du navigateur, puis réessaie.' : 'Aucun micro trouvé, ou il est déjà utilisé.');
      return;
    }
    if (mine !== attempt) { stream.getTracks().forEach(t => t.stop()); return; }
    const source = ctx.createMediaStreamSource(stream);
    const analyser = ctx.createAnalyser();
    analyser.fftSize = ctx.sampleRate > 50000 ? 16384 : 8192;
    source.connect(analyser); // never connected to the speakers, nothing is recorded or sent
    const samples = new Float32Array(analyser.fftSize);
    let recent = [];
    let heard = 0;
    const read = () => {
      analyser.getFloatTimeDomainData(samples);
      const freq = detectPitch(samples, ctx.sampleRate);
      if (!freq) {
        if (heard && performance.now() - heard > HOLD_MS) { heard = 0; recent = []; idle('Joue une corde.'); }
        return;
      }
      heard = performance.now();
      // Middle value of the last readings of the same note: ignores a stray one.
      if (recent.length && Math.abs(Math.log2(freq / recent.at(-1))) > 0.04) recent = [];
      recent = [...recent, freq].slice(-5);
      const steady = [...recent].sort((a, b) => a - b)[Math.floor(recent.length / 2)];
      const now = strings();
      const { index, cents } = closestString(steady, now.midi);
      $('tuner-note').textContent = $('tuner-strings').children[index].textContent;
      const text = verdict(cents);
      if ($('tuner-state').textContent !== text) $('tuner-state').textContent = text;
      $('needle').style.left = `${50 + Math.max(-50, Math.min(50, cents))}%`;
      $('tuner').classList.toggle('ok', Math.abs(cents) <= IN_TUNE);
      [...$('tuner-strings').children].forEach((b, i) => b.classList.toggle('playing', i === index));
    };
    mic = { stream, source, timer: setInterval(read, READ_MS) };
    stream.getAudioTracks()[0].onended = () => stopTuner('Le micro a été débranché.');
    $('tuner-toggle').textContent = 'Couper le micro';
    $('tuner-toggle').setAttribute('aria-pressed', 'true');
    idle('Joue une corde.');
  }

  $('tuner-toggle').onclick = () => (mic ? stopTuner() : startTuner());
  $('tuner-for').onchange = () => { renderStrings(); if (mic) idle('Joue une corde.'); };

  // --- Metronome ---
  let channel = null;
  let loop = null;

  function renderMetronome() {
    $('metro-bpm').value = settings.metronome;
    $('metro-label').textContent = `${settings.metronome} bpm`;
    $('metro-beats').value = String(settings.beats);
    $('metro-dots').replaceChildren(...Array.from({ length: settings.beats }, () => document.createElement('span')));
  }

  function stopMetronome() {
    if (loop) loop.stop();
    if (channel) channel.close();
    loop = channel = null;
    [...$('metro-dots').children].forEach(d => { d.className = ''; });
    $('metro-play').textContent = '▶ Démarrer';
    $('metro-play').setAttribute('aria-pressed', 'false');
  }

  function startMetronome() {
    const ch = openChannel(0.5);
    channel = ch;
    loop = createLoop({
      now: ch.now,
      ahead: aheadOfPage,
      onStep(step, at) {
        const beat = step % settings.beats;
        ch.click(at, beat === 0);
        setTimeout(() => {
          if (channel === ch) [...$('metro-dots').children].forEach((d, i) => { d.className = i === beat ? 'on' : ''; });
        }, Math.max(0, (at - ch.now()) * 1000));
        return 60 / settings.metronome;
      },
    });
    loop.start();
    $('metro-play').textContent = '■ Arrêter';
    $('metro-play').setAttribute('aria-pressed', 'true');
  }

  $('metro-play').onclick = () => (loop ? stopMetronome() : startMetronome());
  $('metro-bpm').oninput = e => { settings.metronome = Number(e.target.value); $('metro-label').textContent = `${settings.metronome} bpm`; save(); };
  $('metro-beats').onchange = e => {
    const playing = Boolean(loop);
    stopMetronome();
    settings.beats = Number(e.target.value);
    save();
    renderMetronome();
    if (playing) startMetronome();
  };

  return {
    render() { renderStrings(); renderMetronome(); },
    renderStrings,
    stop() { if (mic || $('tuner-state').textContent.startsWith('Autorise')) stopTuner(); stopMetronome(); },
  };
}
