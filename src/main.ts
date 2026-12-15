import '@fontsource/oswald/latin-600.css';
import '@fontsource/caveat/latin-600.css';
import './style.css';
import { installShelf } from './library';
import { installDevices } from './devices';
import { files, type Sheet } from './papers';

const app = document.querySelector<HTMLElement>('#app')!;
import {play, type Controls} from './game';
app.innerHTML = `<section class="view">
  <div class="hint" role="status"></div>
  <div class="instructions"><b>WASD</b> walk　 <b>Drag</b> look　 <b>Click</b> inspect　 <b>F</b> light</div>
  <button class="help" aria-label="Controls">?</button>
  <button class="light" aria-label="Inspection light"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M5 3h14v4l-4 5v9H9v-9L5 7zM5 7h14m-7 6v3"/></svg></button>
  <div class="pad"></div>
</section>
<dialog aria-label="Papers"><article></article></dialog>`;
const view=app.querySelector<HTMLElement>('.view')!;
if(matchMedia('(pointer:coarse)').matches)view.querySelector('.instructions')!.textContent='Slide to walk · Drag to turn · Tap to inspect';
const state: Controls={actions:{},hasAdapter:false,hasDrive:false,mount:()=>{},supply:()=>{}};
const dialog = app.querySelector('dialog')!;
const article = app.querySelector('article')!;
const seen = new Set<Sheet>();
const total = files.flatMap((f) => f.sheets).length;
let current = 0,
  page = 0,
  answer = '',
  finished = false;
let audio: AudioContext | undefined;
function rustle() {
  if (!window.AudioContext) return;
  audio ??= new AudioContext();
  const ctx = audio,
    t = ctx.currentTime;
  const buffer = ctx.createBuffer(1, ctx.sampleRate * 0.32, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++)
    data[i] = (Math.random() - 0.5) * Math.sin((i / data.length) * Math.PI) ** 2;
  const noise = ctx.createBufferSource(),
    filter = ctx.createBiquadFilter(),
    volume = ctx.createGain();
  noise.buffer = buffer;
  filter.type = 'bandpass';
  filter.frequency.setValueAtTime(460, t);
  filter.frequency.exponentialRampToValueAtTime(3500, t + 0.21);
  volume.gain.value = 0.18;
  noise.connect(filter).connect(volume).connect(ctx.destination);
  noise.start();
}
files.forEach((file,i)=>state.actions['paper'+i]={label:file.name,use:()=>openFile(i)});
installDevices(view,state);
installShelf(view,state);
play(view,state).catch(error=>{
  console.error(error);
  view.querySelector('.hint')!.textContent='Could not start the 3D room. Check WebGL 2 and reload.';
});
function update(){
  files.forEach((file,i)=>state.actions['paper'+i]!.read=file.sheets.every(s=>seen.has(s)));
  const calendar=state.actions.paper0!;
  if(seen.size===total&&!finished){
    calendar.label='Turn the calendar over';
    calendar.read=false;
  } else calendar.label=files[0]!.name;
}
function openFile(i: number) {
  current = i;
  const first = files[i]!.sheets.findIndex((s) => !seen.has(s));
  page = i === 0 && seen.size === total ? files[0]!.sheets.length : Math.max(first, 0);
  dialog.showModal();
  show();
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
  rustle();
  const file = files[current]!,
    sheet = file.sheets[page];
  if (sheet) seen.add(sheet);
  update();
  const length = file.sheets.length + Number(current === 0 && seen.size === total);
  const end = seen.size === total && current !== 0 && page === length - 1 && !finished;
  article.innerHTML = `
    <header>${file.name} &nbsp; / &nbsp; ${page + 1} of ${length}<button aria-label="Put down" id="close">×</button></header>
    ${
      sheet
        ? `<h1>${sheet.title}</h1>
      ${sheet.quote ? `<div class="quote ${sheet.quote.length > 15 ? 'long' : ''}">${sheet.quote}</div>` : ''}
      ${sheet.metric ? `<h2>${sheet.metric}</h2>` : ''}
      ${sheet.rows ? chart(sheet.rows) : ''}
      <p>${sheet.body}</p>
      ${sheet.url ? `<a href="${sheet.url}" target="_blank" rel="noopener">${sheet.cite} ↗</a>` : ''}
      <aside>${sheet.note}</aside>`
        : `<h1>Final examination</h1><p>A folded sheet slips out of the calendar backing. It’s one of her old exam forms. I write my serial number where the student’s name should go.</p>
       <h2>Candidate 06 &nbsp; / &nbsp; Closed book</h2>
       <p>What ended human civilisation?</p>
       <textarea aria-label="Write your answer" maxlength="160" placeholder="In your own words…" ${finished ? 'readonly' : ''}></textarea>
       <aside>${finished ? 'A line of her writing shows through the sheet.\n\n“1999 was my first year teaching. I was twenty-four.”' : 'What evidence would tell me whether it was only the record that ended?'}</aside>`
    }
    ${!sheet && finished ? '<p>I clip the class photograph back beside the calendar.</p>' : ''}
    <footer><button id="back" ${page ? '' : 'disabled'}>← Back</button>
    <span>${seen.size} / ${total}</span>
    <button id="next">${!sheet && !finished ? 'Hand in' : end ? 'Turn over ↗' : page === length - 1 ? 'Put down' : 'Next →'}</button></footer>`;
  const field = article.querySelector('textarea');
  if (field) {
    field.value = answer;
    field.oninput = () => (answer = field.value);
  }
  article.querySelector<HTMLButtonElement>('#close')!.onclick = () => dialog.close();
  article.querySelector<HTMLButtonElement>('#back')!.onclick = () => {
    page--;
    show();
  };
  article.querySelector<HTMLButtonElement>('#next')!.onclick = () => {
    if (!sheet && !finished) {
      if (!answer.trim()) {
        field?.focus();
        return;
      }
      finished = true;
      show();
    } else if (end) openFile(0);
    else if (page === length - 1) dialog.close();
    else {
      page++;
      show();
    }
  };
  article.scrollTop = 0;
  article.animate([{ opacity: 0.55, transform: 'rotate(-2deg) translateY(8px)' }, { opacity: 1 }], {
    duration: 230,
  });
}
dialog.onclose = () => {

  rustle();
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
