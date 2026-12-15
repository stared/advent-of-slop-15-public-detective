import { printedFace } from './surfaces';
import { beginAudio, sound } from './sound';
import '@fontsource/oswald/latin-600.css';
import '@fontsource/caveat/latin-600.css';
import './style.css';
import './inspection.css';
import { volumes, book } from './library';
import { installDevices } from './devices';
import { printouts, binders, files, type Sheet } from './papers';

import { play, type Controls } from './game';
import { investigation, postcards } from './inquiry';

const app = document.querySelector<HTMLElement>('#app')!;
app.innerHTML = `<section class="view">
  <div class="hint" role="status"></div>
  <div class="instructions"><b>WASD</b> walk　 <b>L</b> mouse look　 <b>E</b> inspect　 <b>Space</b> highlight</div>
  <button class="help" title="Controls and hint (H)" aria-expanded="false" aria-label="Controls">?</button>
  <button class="light" title="Inspection light (F)" aria-pressed="false" aria-label="Inspection light"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M5 3h14v4l-4 5v9H9v-9L5 7zM5 7h14m-7 6v3"/></svg></button>
  <button class="audio" aria-label="Mute room sound" aria-pressed="false">
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><path d="M4 10h4l5-4v12l-5-4H4z"/><path class="waves" d="M16 9q3 3 0 6m3-9q6 6 0 12"/><path class="silent" d="m16 10 5 5m0-5-5 5"/></svg>
  </button>
  <button class="scan" aria-label="Highlight objects" title="Highlight objects (Space)"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"><path d="M3 9V4h5m8 0h5v5M3 15v5h5m8 0h5v-5M2 12h20"/></svg></button>
  <div class="reticle" aria-hidden="true"></div>
  <div class="pad"></div>
</section>
<dialog class="inspection" aria-label="Inspect object"><button class="dismiss" id="close" title="Put down (Esc)" aria-label="Put down">×</button><div class="hand"><article tabindex="-1" autofocus></article></div>
<nav class="commands" aria-label="Object actions">
<button class="turn"><span>Turn over</span></button>
<button class="fold">Fold reply</button>

</nav></dialog>`;
const view = app.querySelector<HTMLElement>('.view')!;
if (matchMedia('(pointer:coarse)').matches)
  view.querySelector('.instructions')!.textContent = 'Slide to walk · Drag to turn · Tap to inspect';
const state: Controls = {
  actions: {},
  hasAdapter: false,
  hasDrive: false,
  mount: () => {},
  supply: () => {},
  calendar: false,
  letters: false,
  backup: false,
  sealed: false,
  crossed: new Set(),
  signed: false,
  update,
  guidance: () => story.guidance(),
  deliver: () => story.deliver(),
};
const story = investigation(state, show);
const dialog = app.querySelector('dialog')!;
const article = app.querySelector('article')!;
const hand = dialog.querySelector<HTMLElement>('.hand')!;
const turn = dialog.querySelector<HTMLButtonElement>('.turn')!;
const fold = dialog.querySelector<HTMLButtonElement>('.fold')!;
const close = dialog.querySelector<HTMLButtonElement>('#close')!;
let objectId = '';
let reverse = false,
  volume = -1,
  turning = false;

let current = 0,
  page = 0;
document.addEventListener('pointerdown', beginAudio, { capture: true, once: true });
document.addEventListener('keydown', beginAudio, { capture: true, once: true });
const audioButton = view.querySelector<HTMLButtonElement>('.audio')!;
audioButton.onclick = () => {
  const muted = sound?.toggle();
  audioButton.setAttribute('aria-pressed', String(muted));
  audioButton.setAttribute('aria-label', muted ? 'Enable room sound' : 'Mute room sound');
};
function assign(id: string, file: number, index: number, label?: string) {
  const sheet = files[file]!.sheets[index]!;
  state.actions[id] = {
    label: label ?? sheet.title,
    use() {
      this.read = true;
      objectId = id;
      current = file;
      page = index;
      reverse = false;
      volume = -1;
      if (file === 3 && index === 0 && story.opened) reverse = true;
      if (file === 0 && story.ready) state.calendar = true;
      show();
      dialog.showModal();
    },
  };
}
assign('paper0', 0, 0, 'Wall calendar');
assign('paper1', 1, 0, 'Class photograph');
assign('paper2', 2, 0, 'Red exercise book');
assign('paper5', 5, 0, 'Family portrait');
assign('satchel', 6, 0, 'Inside the satchel');
assign('album', 5, 0, 'Family photograph');
Object.entries(printouts).forEach(([id, [file, index]]) => assign(id, file, index));
binders.forEach(([, file, index], i) => assign('file' + i, file, index));
volumes.forEach(
  (v, i) =>
    (state.actions['volume' + i] = {
      label: v.label,
      use() {
        this.read = true;
        volume = i;
        reverse = false;
        article.dataset.paper = 'volume';
        article.classList.remove('answer', 'research', 'december');
        article.innerHTML = book(i);
        sound?.paper();
        actions(true, false);
        dialog.showModal();
      },
    }),
);
installDevices(view, state);
play(view, state).catch((error) => {
  console.error(error);
  view.querySelector('.hint')!.textContent = 'Could not start the 3D room. Check WebGL 2 and reload.';
});
function update() {
  const calendar = state.actions.paper0!;
  calendar.label = story.marked ? 'Seminar exercise' : story.ready ? 'Class register' : 'Wall calendar';
  if (story.predicted) state.actions.paper3!.label = story.opened ? 'My reply' : 'Check the exam result';
  if (story.ready && !state.sealed) calendar.read = false;
  if (state.sealed && !story.delivered) state.actions.door!.label = 'Pass reply under door';
}
function chart(rows: NonNullable<Sheet['rows']>) {
  const max = Math.max(...rows.map((r) => r[1])),
    min = Math.min(0, ...rows.map((r) => r[1]));
  return rows
    .map(
      ([label, n, value]) =>
        `<div class="row"><span>${label}</span><div><i style="left:${((Math.min(0, n) - min) * 100) / (max - min)}%;width:${(Math.abs(n) * 100) / (max - min)}%;background:${n < 0 ? '#982f18' : '#344944'}"></i></div><strong>${value}</strong></div>`,
    )
    .join('');
}

function actions(twoSided: boolean, answer: boolean) {
  turn.hidden = !twoSided;
  hand.classList.toggle('turnable', twoSided);
  turn.querySelector('span')!.textContent =
    volume >= 0 ? (reverse ? 'Close book' : 'Open book') : 'Turn over';
  fold.hidden = !answer || state.sealed;
}
function show() {
  sound?.paper();
  const exam = current === 3 && page === 0;
  if (exam && !reverse) story.openExam();
  const test = exam && story.predicted && reverse;
  const calendar = current === 0;
  const register = calendar && story.ready;
  if (calendar) state.calendar = true;
  const letters = current === 2 && page === 0;
  if (letters) state.letters = true;
  const sheet = files[current]!.sheets[page]!;
  update();
  const printed = Object.hasOwn(printouts, objectId);
  actions(Boolean(sheet.print || printed || (calendar && !register)), test);
  article.dataset.paper = sheet.print
    ? 'photo'
    : current === 6
      ? 'satchel'
      : calendar
        ? 'calendar'
        : letters
          ? 'book'
          : exam
            ? 'exam'
            : 'report';
  article.classList.toggle('answer', test);
  article.classList.toggle('december', calendar && !register);
  article.classList.toggle('research', printed);
  if (sheet.print) {
    article.innerHTML = reverse
      ? `<div class="reverse"><i>${sheet.body}</i><aside>${sheet.note}</aside></div>`
      : `<div class="print ${sheet.print}" role="img" aria-label="${sheet.title}"></div>`;
  } else if (current === 6) {
    article.innerHTML = `<time>14 XII</time><p>Ania,

${sheet.body}

${sheet.note}</p>`;
  } else if (register && !reverse) {
    article.innerHTML = story.register();
  } else if (calendar) {
    article.innerHTML = reverse
      ? `<aside>${sheet.note}</aside>`
      : `<img class="month" alt="December 2026, 15th circled" src="${printedFace('calendar')}">`;
  } else if (printed) {
    const comparison = exam && story.predicted;
    if (reverse) {
      article.innerHTML = test
        ? story.finalSheet()
        : `<p>${sheet.body}</p><a href="${sheet.url}" target="_blank" rel="noopener">${sheet.cite}</a><aside>${sheet.note}</aside>`;
    } else {
      const alt = [
        sheet.title,
        sheet.metric,
        sheet.quote,
        ...(sheet.rows ?? []).map(([label, , v]) => label + ' ' + v),
        sheet.cite,
      ]
        .filter(Boolean)
        .join(' · ');
      article.innerHTML = `<img class="figure" src="${printedFace(objectId)}" alt="${alt}">${comparison ? story.comparison() : ''}`;
    }
  } else {
    article.innerHTML = `<h1>${sheet.title}</h1>
      ${sheet.quote ? `<div class="quote ${sheet.quote.length > 15 ? 'long' : ''}">${sheet.quote}</div>` : ''}
      ${sheet.metric ? `<h2>${sheet.metric}</h2>` : ''}
      ${sheet.rows ? chart(sheet.rows) : ''}
      ${letters ? postcards() : `<p>${sheet.body}</p>`}
      ${sheet.url ? `<a href="${sheet.url}" target="_blank" rel="noopener">${sheet.cite}</a>` : ''}
      <aside>${sheet.note}</aside>`;
  }
  story.bind(article);
  const field = article.querySelector('textarea');
  if (field) {
    field.value = story.answer;
    let lastStroke = 0;
    field.oninput = () => {
      story.answer = field.value;
      if (performance.now() - lastStroke > 110) {
        sound?.pencil();
        lastStroke = performance.now();
      }
    };
  }
  article.scrollTop = 0;
}
fold.onclick = () => {
  const field = article.querySelector('textarea');
  if (!story.answer.trim()) {
    field?.focus();
    if (field) field.placeholder = 'Write a few words before folding the sheet.';
    return;
  }
  state.sealed = true;
  sound?.paper(true);
  show();
};
async function flip(direction = 1) {
  if (turn.hidden || turning) return;
  if (volume >= 0) {
    reverse = !reverse;
    article.querySelector('.binding')!.classList.toggle('open', reverse);
    actions(true, false);
    sound?.paper();
    return;
  }
  const animate = !matchMedia('(prefers-reduced-motion: reduce)').matches;
  const rotation = (degrees: number) => ({
    transform: `perspective(1200px) rotateY(${direction * degrees}deg)`,
    filter: `brightness(${1 - Math.abs(degrees) / 200})`,
  });
  turning = true;
  if (animate)
    await hand.animate([rotation(0), rotation(90)], { duration: 195, easing: 'ease-in', fill: 'forwards' })
      .finished;
  hand.getAnimations().forEach((a) => a.cancel());
  if (dialog.open) {
    reverse = !reverse;
    show();
    if (animate)
      await hand.animate([rotation(-90), rotation(0)], { duration: 225, easing: 'ease-out' }).finished;
  }
  turning = false;
}
turn.onclick = () => void flip();
close.onclick = () => dialog.close();
dialog.onclose = () => {
  sound?.paper();
};
dialog.onclick = (e) => {
  if (e.target === dialog) dialog.close();
};
let startX = 0,
  startY = 0;
hand.onpointerdown = (e) => {
  if (volume >= 0) hand.setPointerCapture(e.pointerId);
  startX = e.clientX;
  startY = e.clientY;
};
hand.onpointermove = (e) => {
  if (!hand.hasPointerCapture(e.pointerId) || volume < 0) return;
  const hinge = article.querySelector<HTMLElement>('.hinge')!;
  const progress = Math.min(1, Math.max(0, Number(reverse) + (startX - e.clientX) / hand.offsetWidth));
  hinge.style.transition = 'none';
  hinge.style.transform = 'rotateY(' + -progress * (innerWidth / innerHeight < 0.8 ? 113 : 173) + 'deg)';
};
function releaseHinge() {
  const hinge = article.querySelector<HTMLElement>('.hinge');
  if (hinge) {
    hinge.style.transition = '';
    hinge.style.transform = '';
  }
}
hand.onpointercancel = releaseHinge;
hand.onpointerup = (e) => {
  releaseHinge();
  if (e.button !== 0 || (e.target as Element).closest('button,a,textarea,summary,input')) return;
  const dx = e.clientX - startX,
    dy = e.clientY - startY;
  if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) void flip(Math.sign(dx));
  else if (Math.hypot(dx, dy) < 6 && !turn.hidden) void flip();
};
dialog.onkeydown = (e) => {
  if (e.target instanceof HTMLTextAreaElement || e.repeat) return;
  if (['r', 'ArrowLeft', 'ArrowRight'].includes(e.key === 'R' ? 'r' : e.key)) {
    e.preventDefault();
    void flip(e.key === 'ArrowLeft' ? -1 : 1);
  }
};
