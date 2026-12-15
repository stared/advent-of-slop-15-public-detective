import type {Controls} from './game';
import { gameLog } from './library';

const notes = [
  ['Tutorials', 'After the hint', 'In the puzzle game, log the first move after a hint. Then give them the same puzzle rotated ninety degrees. Can they still see it?'],
  ['Seminar', 'The pendulum', 'Ask everyone to draw the path before we run the simulation. Give half the group the AI explanation first. Keep both drawings.'],
  ['Translation', 'Who did the work?', '“Udało mi się.” I managed it. It worked out for me.\n\nWhen we ask who solved the puzzle, which answer does the translation invite?'],
  ['Archive', 'Class of 1999', 'The interviews are on the university drive. I kept the seating plan in the family album. Dad took the group photo.'],
];

export function installDevices(room: HTMLElement,state: Controls) {
  const panel = document.createElement('dialog');
  panel.className = 'electronics';
  panel.setAttribute('aria-label', 'Device inspection');
  room.after(panel);
  for (const kind of ['Phone','Laptop']) {
    const phone=kind==='Phone';
    const id=kind.toLowerCase();
    let plugged = false;
    let selected = 0;
    let awake = false;
    let mounted = false;
    function inspect() {
      panel.className = 'electronics ' + (phone ? 'phone' : 'laptop') + (plugged ? ' live' : '');
      const [name, title, text] = notes[selected] ?? [];
      const tabs = [...notes.map(([label]) => label), 'Games', ...(mounted ? ['Backup'] : [])];
      const backup = `<section class="draft">
        <small>BACKUP / Interviews / 1999 / readme.txt</small>
        <h1>Before you count the missing</h1>
        <p>Only seven recordings here. The other pupils chose paper. Their replies are in the red book.

If you only had this disk, what would you think happened to the rest of the class?</p>
        </section>`;
      const desktop = `<section class="desktop">
        <h2>Marta Wrona &nbsp; / &nbsp; Local drafts</h2>
        <nav>${tabs.map((label, i) => `<button aria-pressed="${i === selected}">${label}</button>`).join('')}</nav>
        ${selected > notes.length ? backup : selected === notes.length ? gameLog() : `<section class="draft"><small>December 2026 &nbsp; / &nbsp; ${name}</small>
        <h1>${title}</h1><p>${text}</p></section>`}
        <small>University drive unavailable · Battery not detected</small>
        ${mounted ? '' : state.hasDrive ? '<button class="mount">Connect backup drive →</button>' : '<small>Backup drive missing. Check the low cabinet by the door.</small>'}
      </section>`;
      const handset = awake
        ? `<section class="lockscreen">
            <small>No service　 ·　 0% ⚡</small>
            <strong>00:00</strong>
            <span>Set date and time</span>
            <p>Dr Marta Wrona<br>Social Research Lab</p>
            <small>Locked　 ·　 USB power only</small>
          </section>`
        : `<section class="battery"><i></i><strong>0%</strong>Battery not charging<button class="wake">Wake phone</button></section>`;
      panel.innerHTML = `<section class="hardware">
        <header>${kind} · ${plugged ? phone ? 'USB power' : 'AC power · Offline' : 'Disconnected'}
          <button aria-label="Return to room" class="return">×</button></header>
        ${plugged ? phone ? handset : desktop : '<section class="dark"></section>'}
        <footer><button class="connect">${plugged ? 'Unplug' : phone ? 'Connect USB cable' : state.hasAdapter ? 'Connect charger & start' : 'Find charger in desk drawer'}</button>
        <button class="leave">Put down</button></footer>
      </section>`;
      panel.querySelectorAll<HTMLButtonElement>('.return, .leave').forEach(b => b.onclick = () => panel.close());
      panel.querySelector<HTMLButtonElement>('.connect')!.onclick = () => {
        if(!phone&&!state.hasAdapter){panel.close();return;}
        plugged = !plugged;
        awake = false;
        state.supply(id,plugged);
        state.actions[id]!.read=plugged;
        inspect();
        panel.querySelector<HTMLButtonElement>('.connect')!.focus();
        if (plugged && !matchMedia('(prefers-reduced-motion: reduce)').matches)
          panel.querySelector('.desktop,.battery')!.animate([{opacity:0},{opacity:0,offset:.55},{opacity:1}],{duration:1100});
      };
      const mount=panel.querySelector<HTMLButtonElement>('.mount');
      if(mount)mount.onclick=()=>{
        mounted=true;state.mount();selected=notes.length+1;inspect();
      };
      const wake = panel.querySelector<HTMLButtonElement>('.wake');
      if (wake) wake.onclick = () => {
        awake = true;
        inspect();
        panel.querySelector<HTMLButtonElement>('.leave')!.focus();
      };
      panel.querySelectorAll<HTMLButtonElement>('nav button').forEach((tab, i) => tab.onclick = () => {
        selected = i;
        inspect();
        panel.querySelector<HTMLButtonElement>('[aria-pressed=true]')!.focus();
      });
    }
    state.actions[id]={label:kind,use:()=>{
      inspect();
      panel.showModal();
    }};
  }
  panel.onclick = e => { if (e.target === panel) panel.close(); };
}
