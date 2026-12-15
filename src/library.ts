import type { Controls } from './game';
// Marta's acquisitions and marginalia are fictional. Publication and release sources are in README.
const finds = [
  {
    label: 'Lem',
    title: 'Memoirs Found in a Bathtub',
    imprint: 'Stanisław Lem · Pamiętnik znaleziony w wannie',
    detail:
      'A cracked paperback. Two names on the flyleaf, each in a different hand. Her father’s first, then “Marta, Warsaw, 1994”.',
    note: 'Dad gave me this when I left for university. He thought the paper plague was the funny part.',
  },
  {
    label: 'Diuna I',
    title: 'Dune · Volume I',
    imprint: 'Frank Herbert · Iskry · Warsaw, 1985',
    detail:
      'A secondhand bookseller’s pencil mark on the endpaper. Both volumes have the same tea stain, a semicircle on each.',
    note: 'Bought the pair in 1998. I underlined the bit about handing our thinking over to machines. Twenty-eight years later I put it on the reading list.',
  },
  {
    label: 'Diuna II',
    title: 'Dune · Volume II',
    imprint: 'Frank Herbert · Iskry · Warsaw, 1985',
    detail:
      'A cinema ticket falls out. The ink has almost gone. On the back, in blue ballpoint, a reminder to pick up the keys to classroom 4B.',
    note: 'We went twice. The second time I wanted to know why the machines picked our decade.',
    ticket: true,
  },
  {
    label: 'Half-Real',
    title: 'Half-Real',
    imprint: 'Jesper Juul · MIT Press · 2005',
    detail:
      'The book still has its padded mailer, folded into the back cover. The address is the university’s sociology department. The postmark reads 2009.',
    note: 'For the games seminar. Ask them to bring a rule they obeyed even though the game never enforced it.',
  },
  {
    label: 'Gamepad',
    title: 'The spare controller',
    imprint: 'Under the lid · 2022',
    detail:
      'A folded receipt for a secondhand USB controller. A strip of masking tape on the underside says “P2”. The left stick has a crescent worn through the rubber.',
    note: 'Ola steers. I keep the map. We switch every time one of us says “obviously”.\n\nMy list is on the laptop, under Games.',
  },
];

const games = [
  ['2012', 'Amnesia: The Dark Descent', 'Steam purchase', 'I left the desk lamp on.'],
  ['2014', 'Dishonored', 'Steam gift from Ola', 'Still unplayed. She asks every Christmas.'],
  [
    '2016',
    'We Become What We Behold',
    'Free browser game · Nicky Case',
    'Played it twice with the seminar. Second time, nobody wanted to take the first picture.',
  ],
  ['2017', 'DOOM (2016)', 'Steam purchase', 'Tried it after marking eighty essays. The music helped.'],
  [
    '2018',
    'SOMA',
    'GOG giveaway · 29 December',
    'Downloaded the installer to the old external drive. Keep that copy.',
  ],
  ['2022', 'The Medium', 'Steam purchase', 'Ola recognised the Kraków streets before I did.'],
];

export function gameLog() {
  return `<section class="draft game-log">
    <small>December 2026 · Personal notes</small>
    <h1>Before I wipe the old PC</h1>
    ${games
      .map(
        ([year, title, source, note]) => `<details>
      <summary><time>${year}</time> ${title}</summary>
      <small>${source}</small><p>${note}</p></details>`,
      )
      .join('')}
  </section>`;
}

export function installShelf(room: HTMLElement, state: Controls) {
  const panel = document.createElement('dialog');
  panel.setAttribute('aria-label', 'Books and controller');
  room.after(panel);
  panel.innerHTML = `<article class="shelf-paper">
    <header>Beside the family photograph<button aria-label="Put down">×</button></header>
    <nav aria-label="Shelf objects">${finds.map((f) => `<button>${f.label}</button>`).join('')}</nav>
    <section aria-live="polite"></section></article>`;
  const tabs = panel.querySelectorAll<HTMLButtonElement>('nav button');
  const content = panel.querySelector('section')!;
  const inspected = new Set<number>();
  function select(index: number) {
    const item = finds[index]!;
    tabs.forEach((tab, i) => tab.setAttribute('aria-pressed', String(i === index)));
    inspected.add(index);
    state.actions.shelf!.read = inspected.size === finds.length;
    content.innerHTML = `<h1>${item.title}</h1><h2>${item.imprint}</h2><p>${item.detail}</p>
      ${item.ticket ? '<div class="ticket"><strong>MATRIX</strong>Warszawa · 21 VIII 1999<br>19:30　·　 Rząd 7　·　 Miejsce 12</div>' : ''}
      <aside>${item.note}</aside>`;
  }
  tabs.forEach((tab, i) => (tab.onclick = () => select(i)));
  state.actions.shelf = {
    label: 'Books and controller',
    use: () => {
      if (!inspected.size) select(0);
      panel.showModal();
    },
  };
  panel.querySelector<HTMLButtonElement>('header button')!.onclick = () => panel.close();
  panel.onclick = (e) => {
    if (e.target === panel) panel.close();
  };
}
