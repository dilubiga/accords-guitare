// Tonalité tab: play a chord progression in a loop, to improvise over it.
import { PROGRESSIONS, progressionChords, progressionLabel } from './progressions.js';
import { createLoop, aheadOfPage } from './loop.js';
import { openChannel } from './audio.js';

const $ = id => document.getElementById(id);
const BEATS = 4;

// getKey() -> keyInfo; notesOf(chordName) -> midi notes of a good shape; onPick(chord) shows it.
export function setupProgression({ settings, save, getKey, notesOf, onPick }) {
  let channel = null;
  let loop = null;
  let current = -1;
  const chosen = () => PROGRESSIONS.find(p => p.id === settings.progression);
  const chords = () => progressionChords(chosen(), getKey());

  function mark(i) {
    current = i;
    [...$('prog-chords').children].forEach((b, k) => b.classList.toggle('playing', k === i));
  }

  function render() {
    const info = getKey();
    $('prog').replaceChildren(...PROGRESSIONS.map(p => new Option(progressionLabel(p, info), p.id)));
    $('prog').value = settings.progression;
    $('prog-bpm').value = settings.bpm;
    $('prog-bpm-label').textContent = `${settings.bpm} bpm`;
    $('prog-chords').replaceChildren(...chords().map(c => {
      const b = document.createElement('button');
      const degree = document.createElement('small');
      degree.textContent = c.degree;
      b.append(degree, c.name);
      b.onclick = () => onPick(c);
      return b;
    }));
    mark(current < chosen().bars.length ? current : -1);
  }

  function stop() {
    if (loop) loop.stop();
    if (channel) channel.close();
    loop = channel = null;
    mark(-1);
    $('prog-play').textContent = '▶ Jouer en boucle';
    $('prog-play').setAttribute('aria-pressed', 'false');
  }

  function start() {
    const ch = openChannel();
    channel = ch;
    loop = createLoop({
      now: ch.now,
      ahead: aheadOfPage,
      onStep(step, at) {
        const list = chords();
        const bar = Math.floor(step / BEATS) % list.length;
        const beat = step % BEATS;
        ch.strum(notesOf(list[bar].name), at, beat === 0 ? 1 : 0.55);
        if (beat === 0) setTimeout(() => { if (channel === ch) mark(bar); }, Math.max(0, (at - ch.now()) * 1000));
        return 60 / settings.bpm;
      },
    });
    loop.start();
    $('prog-play').textContent = '■ Arrêter';
    $('prog-play').setAttribute('aria-pressed', 'true');
  }

  $('prog-play').onclick = () => (loop ? stop() : start());
  $('prog').onchange = e => {
    const playing = Boolean(loop);
    stop();
    settings.progression = e.target.value;
    save();
    render();
    if (playing) start();
  };
  $('prog-bpm').oninput = e => {
    settings.bpm = Number(e.target.value);
    $('prog-bpm-label').textContent = `${settings.bpm} bpm`;
    save();
  };
  return { render, stop };
}
