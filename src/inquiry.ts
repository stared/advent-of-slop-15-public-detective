import type { Controls } from './game';

// Fictional alumni correspondence. Identifiers tie the two media together.
const voices = [
  ['02', 'Ola', 'Tie a bowline. Only with my eyes shut.'],
  ['04', 'Michał', 'The first four bars of the piece we played for you.'],
  ['07', 'Jan', 'Find south with a watch. I still wear the one with hands.'],
  ['11', 'Ewa', 'The order of the planets. I always leave a space at the end for Pluto.'],
  ['14', 'Piotr', 'Nothing. Give me a moment.'],
  ['16', 'Zofia', 'Get home from school. I could describe every turn.'],
  ['18', 'Tomek', 'Your phone number. Do you still live there?'],
] as const;
const letters = [
  ['04', 'Michał', 'Found the sheet music. I got the third bar wrong.'],
  ['06', 'Agnieszka', 'Mend a sock with a light bulb inside it.'],
  ['13', 'Adam', 'Count to ten in Finnish. I forget why we learnt that.'],
  ['16', 'Zofia', 'I tried the route yesterday. The footbridge is gone.'],
] as const;
const voiceIds = new Set<string>(voices.map(([id]) => id));

export function transcripts() {
  return `<section class="draft game-log">
    <small>BACKUP / 4B / December 2026</small>
    <h1>Voice replies</h1>
    <p>What can you still do from memory?</p>
    ${voices.map(([id,name,reply])=>`<details><summary><time>4B–${id}</time>${name} · transcript</summary><p>${reply}</p></details>`).join('')}
    <small>Letters in the red book. Return the register to the calendar.</small>
  </section>`;
}

export function postcards() {
  return `<div class="postcards">${letters.map(([id,name,reply])=>`
    <div><small>4B–${id}　/　${name}</small><aside>${reply}</aside></div>`).join('')}</div>`;
}

export function investigation(state:Controls, refresh:()=>void) {
  const crossed = new Set<string>();
  let marked=false, delivered=false, answer='';
  function guidance() {
    if(delivered)return 'The envelope is in the hall. You can stay and look around.';
    if(state.sealed)return 'Turn around. Slip your paper under the door.';
    if(!state.calendar)return 'Look under the wall calendar.';
    if(!state.hasAdapter)return 'Open the top drawer on the right of the desk. Take the charger inside.';
    if(!state.hasDrive)return 'Look on the low cabinet by the door, behind you. Take the drive marked BACKUP.';
    if(!state.backup)return 'Power the laptop and connect the backup drive.';
    if(!state.letters)return 'The replies on paper are in the red exercise book.';
    if(!marked)return 'Return to the calendar. Count each pupil once, even if they wrote and called.';
    return 'Finish your own reply at the calendar.';
  }
  function register() {
    if(marked)return '';
    const count=letters.length+voices.length-crossed.size;
    return `<section class="register">
      <h2>Class 4B　 /　 Return register</h2>
      <p>Keep all voice replies. Cross out any letters from the same people.</p>
      <small>Voice transcripts · 7</small>
      <div class="roster">${voices.map(([id,name])=>`<span>${id}　${name}</span>`).join('')}</div>
      <small>Letters · 4</small>
      <div class="roster">${letters.map(([id,name])=>`<button data-id="${id}" aria-pressed="${crossed.has(id)}">${id}　${name}</button>`).join('')}</div>
      <div class="sum"><output>${count} pupils</output><button type="button" class="mark">Sign register</button></div>
      <aside role="status"></aside>
    </section>`;
  }
  function bind(article:HTMLElement) {
    const form=article.querySelector<HTMLElement>('.register');
    if(!form)return;
    const note=form.querySelector('aside')!;
    const out=form.querySelector('output')!;
    form.querySelectorAll<HTMLButtonElement>('[data-id]').forEach(button=>{
      button.onclick=()=>{
        const id=button.dataset.id!;
        if(crossed.has(id))crossed.delete(id);else crossed.add(id);
        button.setAttribute('aria-pressed',String(crossed.has(id)));
        note.textContent='';
        out.textContent=(letters.length+voices.length-crossed.size)+' pupils';
      };
    });
    form.querySelector<HTMLButtonElement>('.mark')!.onclick=()=>{
      const missed=letters.find(([id])=>crossed.has(id)!==voiceIds.has(id));
      if(missed){
        note.textContent=crossed.has(missed[0])?
          `I can’t find a recording for ${missed[1]}.`:`${missed[1]} also left a recording.`;
        return;
      }
      marked=true;
      refresh();
    };
  }
  function finalSheet(){
    return `<h1>One more reply</h1>
      <h2>Class 4B · 9 former pupils　 /　 Marker 06</h2>
      <p>The last line on the register is in Marta’s hand. She has written my serial number in the space for a name.</p>
      <aside>What can you still do from memory?</aside>
      <textarea maxlength="160" aria-label="My reply" placeholder="In my own words…" ${state.sealed?'readonly':''}></textarea>
      <p>${delivered?'The paper is on the other side of the door.':state.sealed?'I fold my reply twice. It will fit under the door.':'The instructions on the back say to pass the answer sheet under the door.'}</p>`;
  }
  return {
    guidance,register,bind,finalSheet,
    get ready(){return state.letters&&state.backup},
    get marked(){return marked},
    get answer(){return answer},
    set answer(value:string){answer=value},
    deliver(){delivered=true}
  };
}
