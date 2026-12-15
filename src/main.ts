import { beginAudio, sound } from './sound';
import '@fontsource/oswald/latin-600.css';
import '@fontsource/caveat/latin-600.css';
import './style.css';
import { installShelf } from './library';
import { installDevices } from './devices';
import { files, type Sheet } from './papers';

import { play, type Controls } from './game';
import { investigation, postcards } from './inquiry';

const app = document.querySelector<HTMLElement>('#app')!;
app.innerHTML = `<section class="view">
  <div class="hint" role="status"></div>
  <div class="instructions"><b>WASD</b> walk　 <b>Click empty space</b> mouse look　 <b>E</b> inspect　 <b>Space</b> highlight</div>
  <button class="help" title="Controls and hint (H)" aria-expanded="false" aria-label="Controls">?</button>
  <button class="light" title="Inspection light (F)" aria-pressed="false" aria-label="Inspection light"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M5 3h14v4l-4 5v9H9v-9L5 7zM5 7h14m-7 6v3"/></svg></button>
  <button class="audio" aria-label="Mute room sound" aria-pressed="false">
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><path d="M4 10h4l5-4v12l-5-4H4z"/><path class="waves" d="M16 9q3 3 0 6m3-9q6 6 0 12"/><path class="silent" d="m16 10 5 5m0-5-5 5"/></svg>
  </button>
  <button class="scan" aria-label="Highlight objects" title="Highlight objects (Space)"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"><path d="M3 9V4h5m8 0h5v5M3 15v5h5m8 0h5v-5M2 12h20"/></svg></button>
  <div class="reticle" aria-hidden="true"></div>
  <div class="pad"></div>
</section>
<dialog aria-label="Papers"><article></article></dialog>`;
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
const seen = new Set<Sheet>();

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
files.forEach((file, i) => (state.actions['paper' + i] = { label: file.name, use: () => openFile(i) }));
for (const [id, file, title] of [
  ['plot', 1, 'The younger brothers'],
  ['hist', 2, 'With help'],
  ['trend', 3, 'Without help'],
  ['network', 5, 'The next class'],
] as const) {
  const i = files[file]!.sheets.findIndex((s) => s.title === title);
  state.actions[id] = { label: title, use: () => openFile(file, i) };
}
state.actions.satchel = {
  label: 'Inside the satchel',
  use() {
    this.read = true;
    openFile(files.length - 1);
  },
};
installDevices(view, state);
installShelf(view, state);
play(view, state).catch((error) => {
  console.error(error);
  view.querySelector('.hint')!.textContent = 'Could not start the 3D room. Check WebGL 2 and reload.';
});
function update() {
  files.forEach((file, i) => (state.actions['paper' + i]!.read = file.sheets.every((s) => seen.has(s))));
  const calendar = state.actions.paper0!;
  calendar.label = story.marked ? 'Seminar exercise' : story.ready ? 'Class register' : 'Wall calendar';
  if (story.predicted) state.actions.paper3!.label = story.opened ? 'My reply' : 'Check the exam result';
  if (story.ready && !state.sealed) calendar.read = false;
  if (state.sealed && !story.delivered) state.actions.door!.label = 'Pass reply under door';
}
function openFile(i: number, initial?: number) {
  current = i;
  page = initial ?? 0;
  if (i === 0 && story.ready) page = files[0]!.sheets.length;
  if (i === 3 && story.opened && initial === undefined) page = 1;
  show();
  dialog.showModal();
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
function show() {
  sound?.paper();
  const file = files[current]!;
  const exam = current === 3 && story.predicted;
  if (current === 3 && page === 0) story.openExam();
  const test = exam && page === 1;
  const sheet = test ? undefined : file.sheets[exam && page > 1 ? page - 1 : page];
  if (sheet) seen.add(sheet);
  if (current === 0) state.calendar = true;
  const letters = current === 2 && page === 0;
  if (letters) state.letters = true;
  update();
  const length = file.sheets.length + Number((current === 0 && story.ready) || exam);
  const intro = current === 0 && page === 0;
  article.dataset.paper = ['calendar', 'photo', 'book', 'exam', 'window', 'family', 'satchel'][current]!;
  article.classList.toggle('answer', test);
  const forwardLabel = () => {
    if (test) return state.sealed ? 'Put down' : 'Fold reply';
    if (exam && page === 0) return 'My answer sheet →';
    if (page === length - 1) return 'Put down';
    if (intro) return 'Reading list →';
    if (sheet?.print) return 'Notes behind the print →';
    if (letters) return 'Research notes →';
    return 'Next →';
  };
  article.innerHTML = `
    <header>${file.name} &nbsp; / &nbsp; ${page + 1} of ${length}<button aria-label="Put down" id="close">×</button></header>
    ${
      sheet?.print
        ? `<figure><div class="print ${sheet.print}" role="img" aria-label="${sheet.title}"></div>
        <figcaption>${sheet.body}</figcaption></figure><aside>${sheet.note}</aside>`
        : sheet
          ? `<h1>${sheet.title}</h1>
      ${sheet.quote ? `<div class="quote ${sheet.quote.length > 15 ? 'long' : ''}">${sheet.quote}</div>` : ''}
      ${sheet.metric ? `<h2>${sheet.metric}</h2>` : ''}
      ${sheet.rows ? chart(sheet.rows) : ''}
      ${letters ? postcards() : `<p>${sheet.body}</p>`}
      ${sheet.url ? `<a href="${sheet.url}" target="_blank" rel="noopener">${sheet.cite} ↗</a>` : ''}
      ${exam && page === 0 ? story.comparison() : `<aside>${sheet.note}</aside>`}`
          : test
            ? story.finalSheet()
            : story.register()
    }
    <footer><button id="back" ${page ? '' : 'disabled'}>← Back</button>
    ${test ? '<button id="notes">Research notes</button>' : ''}
    <button id="next">${forwardLabel()}</button></footer>`;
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
  const notesButton = article.querySelector<HTMLButtonElement>('#notes');
  if (notesButton)
    notesButton.onclick = () => {
      page = 2;
      show();
    };
  article.querySelector<HTMLButtonElement>('#close')!.onclick = () => dialog.close();
  article.querySelector<HTMLButtonElement>('#back')!.onclick = () => {
    page--;
    show();
  };
  article.querySelector<HTMLButtonElement>('#next')!.onclick = () => {
    if (test && !state.sealed) {
      if (!story.answer.trim()) {
        field?.focus();
        if (field) field.placeholder = 'Write a few words before folding the sheet.';
        return;
      }
      state.sealed = true;
      sound?.paper(true);
      show();
    } else if (test || page === length - 1) dialog.close();
    else {
      page++;
      show();
    }
  };
  article.scrollTop = 0;
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  article.animate([{ opacity: 0.55, transform: 'rotate(-2deg) translateY(8px)' }, { opacity: 1 }], {
    duration: 230,
  });
}
dialog.onclose = () => {
  sound?.paper();
};
dialog.onclick = (e) => {
  if (e.target === dialog) dialog.close();
};
document.addEventListener('keydown', (e) => {
  if (e.target instanceof HTMLTextAreaElement) return;
  if (dialog.open) {
    if (e.key === 'ArrowRight') article.querySelector<HTMLButtonElement>('#next')!.click();
    if (e.key === 'ArrowLeft') article.querySelector<HTMLButtonElement>('#back')!.click();
  }
});
