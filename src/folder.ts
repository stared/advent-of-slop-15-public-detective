import { folders } from './collection';
import { files, type Sheet } from './papers';
import { sound } from './sound';
import './folder.css';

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

export function folder(index: number, article: HTMLElement) {
  const f = folders[index]!;
  const pages = f.pages.map(([file, i]) => files[file]!.sheets[i]!);
  const sleeves = pages
    .map(
      (s, i) => `<section class="leaf sleeve" style="--tab:${i}">
   <div class="recto"><div class="insert">
    <h1>${s.title}</h1>
    ${s.quote ? `<strong class="metric">${s.quote}</strong>` : ''}
    <h2>${s.metric}</h2>${s.rows ? chart(s.rows) : ''}
    <p>${s.body}</p>
    <a href="${s.url}" target="_blank" rel="noopener">${s.cite}</a>
    ${s.note ? `<aside>${s.note}</aside>` : ''}
   </div></div>
   <div class="verso"><div class="insert" aria-hidden="true"><div class="through"><h1>${s.title}</h1><p>${s.body}</p></div></div></div>
 </section>`,
    )
    .join('');
  article.dataset.paper = 'folder';
  article.className = '';
  article.innerHTML = `<div class="folder" style="--stock:${f.color}">
    <section class="leaf cover"><div class="recto"><div class="paperLabel">${f.label}<small>${f.sub}</small></div></div><div class="verso"></div></section>
    ${sleeves}
    <div class="hardwareRail"><i></i><i></i></div>
  </div>`;
  const body = article.querySelector<HTMLElement>('.folder')!;
  const leaves = Array.from(article.querySelectorAll<HTMLElement>('.leaf'));
  let at = 0;
  function arrange() {
    body.classList.toggle('opened', at > 0);
    leaves.forEach((leaf, i) => {
      const past = i < at;
      leaf.classList.toggle('passed', past);
      leaf.style.zIndex = String(past ? i + 1 : leaves.length - i);
      leaf.inert = i !== at && i !== at - 1;
      leaf.classList.toggle('current', i === at);
      leaf.querySelector('a')?.setAttribute('tabindex', i === at ? '0' : '-1');
    });
  }
  arrange();
  return (step: number) => {
    const next = at + step;
    if (next < 0 || next >= leaves.length) return;
    const moving = leaves[Math.min(at, next)]!;
    at = next;
    arrange();
    moving.style.zIndex = '10';
    sound?.paper();
    return at;
  };
}
