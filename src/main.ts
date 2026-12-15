import { folders } from './collection';
import { folder } from './folder';
import { turnSheet } from './turn';
import { printedFace } from './surfaces';
import { beginAudio, sound } from './sound';
import '@fontsource/oswald/latin-600.css';
import '@fontsource/caveat/latin-600.css';
import './style.css';
import './inspection.css';
import { volumes, book } from './library';
import { installDevices } from './devices';
import { printouts, files } from './papers';

import { play, type Controls } from './game';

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
};
const dialog = app.querySelector('dialog')!;
const article = app.querySelector('article')!;
const hand = dialog.querySelector<HTMLElement>('.hand')!;
const turn = dialog.querySelector<HTMLButtonElement>('.turn')!;
const close = dialog.querySelector<HTMLButtonElement>('#close')!;
let objectId = '';
let leafTurn: ReturnType<typeof folder> | undefined;
let leafIndex = 0;
function moveLeaf(step: number) {
  if (!leafTurn) return;
  const at = leafTurn(step);
  if (at === undefined) return;
  leafIndex = at;
  turn.querySelector('span')!.textContent = at === 0 ? 'Open binder' : 'Turn page';
  turn.hidden = false;
  const last = at === article.querySelectorAll('.sleeve').length;
  // Hiding the focused button would send subsequent arrow keys outside the dialog.
  if (last && document.activeElement === turn) article.focus({ preventScroll: true });
  turn.style.visibility = last ? 'hidden' : '';
}

let reverse = false,
  volume = -1;
let stopTurn: (() => void) | undefined;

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
      leafTurn = undefined;
      objectId = id;
      current = file;
      page = index;
      reverse = false;
      volume = -1;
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
folders.forEach(
  (f, i) =>
    (state.actions['file' + i] = {
      label: f.label + ' · binder',
      use() {
        this.read = true;
        volume = -1;
        reverse = false;
        leafIndex = 0;
        leafTurn = folder(i, article);
        actions(true);
        turn.querySelector('span')!.textContent = 'Open binder';
        sound?.paper();
        dialog.showModal();
      },
    }),
);
volumes.forEach(
  (v, i) =>
    (state.actions['volume' + i] = {
      label: v.label,
      use() {
        this.read = true;
        leafTurn = undefined;
        volume = i;
        reverse = false;
        article.dataset.paper = 'volume';
        article.classList.remove('research', 'december');
        article.innerHTML = book(i);
        sound?.paper();
        actions(true);
        dialog.showModal();
      },
    }),
);
installDevices(view, state);
play(view, state).catch((error) => {
  console.error(error);
  view.querySelector('.hint')!.textContent = 'Could not start the 3D room. Check WebGL 2 and reload.';
});
function actions(twoSided: boolean) {
  turn.style.visibility = '';
  turn.hidden = !twoSided;
  hand.classList.toggle('turnable', twoSided);
  turn.querySelector('span')!.textContent =
    volume >= 0 ? (reverse ? 'Close book' : 'Open book') : 'Turn over';
}
function show() {
  sound?.paper();
  const calendar = current === 0;
  const notebook = objectId === 'paper2';
  const sheet = files[current]!.sheets[page]!;
  const printed = Object.hasOwn(printouts, objectId);
  actions(Boolean(sheet.print || printed || calendar));
  article.dataset.paper = sheet.print
    ? 'photo'
    : current === 6
      ? 'satchel'
      : calendar
        ? 'calendar'
        : notebook
          ? 'book'
          : 'report';
  article.classList.toggle('december', calendar);
  article.classList.toggle('research', printed);
  if (sheet.print) {
    article.innerHTML = reverse
      ? `<div class="reverse"><i>${sheet.body}</i><aside>${sheet.note}</aside></div>`
      : `<div class="print ${sheet.print}" role="img" aria-label="${sheet.title}"></div>`;
  } else if (current === 6) {
    article.innerHTML = `<time>14 XII</time><p>Marta,

${sheet.body}

${sheet.note}</p>`;
  } else if (notebook) {
    article.innerHTML = `<aside>${sheet.body}</aside><aside>${sheet.note}</aside>`;
  } else if (calendar) {
    article.innerHTML = reverse
      ? `<aside>${sheet.note}</aside>`
      : `<img class="month" alt="December 2026, 15th circled" src="${printedFace('calendar')}">`;
  } else if (printed) {
    if (reverse) {
      article.innerHTML = `<p>${sheet.body}</p><a href="${sheet.url}" target="_blank" rel="noopener">${sheet.cite}</a><aside>${sheet.note}</aside>`;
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
      article.innerHTML = `<img class="figure" src="${printedFace(objectId)}" alt="${alt}">`;
    }
  }
  article.scrollTop = 0;
}
function flip(direction = 1) {
  if (leafTurn) {
    moveLeaf(direction);
    return;
  }
  if (turn.hidden || hand.classList.contains('in-motion')) return;
  if (volume >= 0) {
    reverse = !reverse;
    article.querySelector('.binding')!.classList.toggle('open', reverse);
    actions(true);
    sound?.paper();
    return;
  }
  stopTurn = turnSheet(
    hand,
    article,
    direction,
    files[current]!.sheets[page]!.print ?? (current === 0 ? 'calendar' : objectId),
    () => {
      reverse = !reverse;
      show();
    },
  );
}
turn.onclick = () => void flip();
close.onclick = () => dialog.close();
dialog.onclose = () => {
  if (dialog.open) return;
  stopTurn?.();
  sound?.paper();
};
dialog.onclick = (e) => {
  if (e.target === dialog) dialog.close();
};
let originLeaf = false;
let startX = 0,
  startY = 0;
hand.onpointerdown = (e) => {
  if (volume >= 0 || (leafTurn && !(e.target as Element).closest('a'))) hand.setPointerCapture(e.pointerId);
  originLeaf = (e.target as Element).closest('.passed') !== null;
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
  if (leafTurn) {
    if (Math.abs(dx) > 32 && Math.abs(dx) > Math.abs(dy)) moveLeaf(dx < 0 ? 1 : -1);
    else if (Math.hypot(dx, dy) < 6) moveLeaf(leafIndex && originLeaf ? -1 : 1);
    return;
  }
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
