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

export const volumes = [
  {
    label: 'Stanisław Lem · Pamiętnik znaleziony w wannie',
    author: 'Stanisław Lem',
    title: 'Pamiętnik znaleziony w wannie',
    publisher: 'Memoirs Found in a Bathtub',
    inscription: 'J. Wrona<br>Marta Wrona · Warszawa, 1994',
    note: 'Dad gave me this when I left for university. He thought the paper plague was the funny part.',
  },
  {
    label: 'Diuna · I',
    author: 'Frank Herbert',
    title: 'Diuna',
    publisher: 'I　·　Iskry　1985',
    inscription: 'Antykwariat　 /　 1998',
    note: 'I underlined the bit about handing our thinking over to machines. Twenty-eight years later I put it on the reading list.',
  },
  {
    label: 'Diuna · II',
    author: 'Frank Herbert',
    title: 'Diuna',
    publisher: 'II　·　Iskry　1985',
    inscription: 'Antykwariat　 /　 1998',
    note: 'We went twice. The second time I wanted to know why the machines picked our decade.',
  },
  {
    label: 'Half-Real',
    author: 'Jesper Juul',
    title: 'Half-Real',
    publisher: 'MIT Press　2005',
    inscription: 'M. Wrona · Sociology<br>Warszawa　 /　 2009',
    note: 'For the games seminar. Ask them to bring a rule they obeyed even though the game never enforced it.',
  },
];

export function book(index: number) {
  const item = volumes[index]!;
  const ticket =
    index === 2
      ? '<div class="ticket"><strong>MATRIX</strong>Warszawa · 21 VIII 1999<br>19:30 · Rząd 7 · Miejsce 12</div><i>Pick up the keys to 4B!</i>'
      : '';
  return `<div class="binding vol${index}">
    <div class="pageBlock"><div class="flyleaf"><i>${item.inscription}</i>${ticket}<aside>${item.note}</aside></div></div>
    <div class="hinge">
      <div class="jacket"><strong>${item.author}</strong><b>${item.title}</b><div class="stamp"></div><small>${item.publisher}</small></div>
      <div class="endpaper"></div>
    </div>
  </div>`;
}
