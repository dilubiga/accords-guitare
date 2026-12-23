// Oreille tab: listen, then name the interval or the chord.
import { choices, nextQuestion, notesFor } from './ear.js';
import { openChannel } from './audio.js';

const $ = id => document.getElementById(id);

export function setupEar() {
  let question = null;
  let answered = false;
  let right = 0;
  let total = 0;
  let channel = null;

  const kind = () => $('ear-kind').value;
  const stop = () => { if (channel) channel.close(); channel = null; };

  function play(choice, root) {
    stop();
    channel = openChannel();
    const notes = notesFor(choice, root);
    const at = channel.now() + 0.05;
    if (kind() === 'intervals') {
      channel.notes(notes, at, 0.6);
      channel.notes(notes, at + 1.5, 0);
    } else channel.notes(notes, at, 0.03);
  }

  const score = () => { $('ear-score').textContent = total ? `${right} sur ${total}` : ''; };

  function renderChoices() {
    $('ear-choices').replaceChildren(...choices(kind(), $('ear-level').value).map(c => {
      const b = document.createElement('button');
      b.textContent = c.name;
      b.disabled = !question;
      b.onclick = () => answer(c, b);
      return b;
    }));
  }

  function answer(choice, button) {
    if (!answered) {
      answered = true;
      total++;
      const ok = choice === question.answer;
      if (ok) right++;
      score();
      button.classList.add(ok ? 'right' : 'wrong');
      [...$('ear-choices').children].find(b => b.textContent === question.answer.name).classList.add('right');
      $('ear-msg').textContent = ok ? 'Bravo !' : `C'était : ${question.answer.name}. Touche les réponses pour comparer à l'oreille.`;
      $('ear-next').textContent = 'Question suivante';
      if (ok) return;
    }
    play(choice, question.root);
  }

  function next() {
    question = nextQuestion(kind(), $('ear-level').value, question);
    answered = false;
    renderChoices();
    $('ear-replay').hidden = false;
    $('ear-next').textContent = 'Passer';
    $('ear-msg').textContent = kind() === 'intervals' ? 'Quel est cet intervalle ?' : 'Quel est cet accord ?';
    play(question.answer, question.root);
  }

  function reset() {
    stop();
    question = null;
    answered = false;
    right = total = 0;
    score();
    renderChoices();
    $('ear-replay').hidden = true;
    $('ear-next').textContent = '▶ Commencer';
    $('ear-msg').textContent = "Écoute, puis choisis ce que tu entends.";
  }

  $('ear-kind').onchange = reset;
  $('ear-level').onchange = reset;
  $('ear-next').onclick = next;
  $('ear-replay').onclick = () => play(question.answer, question.root);
  reset();
  return { stop };
}
