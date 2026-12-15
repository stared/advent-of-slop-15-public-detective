import { shelfBooks } from './collection';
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
  ['2018', 'SOMA', 'GOG giveaway · 29 December', 'Ola had to finish it for me.'],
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
    publisher: 'WL · Kraków 1971',
    inscription: 'J. Wrona<br>Marta Wrona · Warszawa, 1994',
    note: 'Martuś, oddaj po sesji. Tata, IX 1994',
  },
  {
    label: 'Diuna · I',
    author: 'Frank Herbert',
    title: 'Diuna',
    publisher: 'I　·　Iskry　1985',
    inscription: 'Antykwariat　 /　 1998',
    note: '“Once, men turned their thinking over to machines in the hope that this would set them free.”<br><br>Read aloud on Tuesday.',
  },
  {
    label: 'Diuna · II',
    author: 'Frank Herbert',
    title: 'Diuna',
    publisher: 'II　·　Iskry　1986',
    inscription: 'Antykwariat　 /　 1998',
    note: 'On the tram home we tried to think of a better year. Ola voted for 1997.',
  },
  {
    label: 'Half-Real',
    author: 'Jesper Juul',
    title: 'Half-Real',
    publisher: 'MIT Press　2005',
    inscription: 'M. Wrona · Sociology<br>Warszawa　 /　 2009',
    note: 'Seminar — a rule you kept even after you realised the game would let you break it.',
  },
  {
    label: 'Słownik języka polskiego',
    author: 'PWN',
    title: 'Słownik języka polskiego',
    publisher: 'Warszawa',
    inscription: 'J. Wrona',
    note: 'Between “pamięć” and “pamiętnik” I found Dad’s shopping list.',
  },
  {
    label: 'English–Polish Dictionary',
    author: 'PWN',
    title: 'English–Polish Dictionary',
    publisher: 'Warszawa',
    inscription: 'M. Wrona',
    note: '“Bias” again. Uprzedzenie? Obciążenie? Depends which department I’m in.',
  },
  {
    label: 'Thinking, Fast and Slow',
    author: 'Daniel Kahneman',
    title: 'Thinking, Fast and Slow',
    publisher: 'Penguin',
    inscription: 'Marta · 2014',
    note: 'Check the replications before using the priming chapter again.',
  },
  {
    label: 'Solaris',
    author: 'Stanisław Lem',
    title: 'Solaris',
    publisher: 'WL',
    inscription: 'Ola',
    note: 'Marta, this one I do want back.',
  },
  {
    label: 'Fizyka',
    author: 'Halliday · Resnick',
    title: 'Fizyka',
    publisher: 'PWN',
    inscription: 'M. Wrona',
    note: 'Pendulum — double the string. Does the swing take twice as long?',
  },
  {
    label: 'Statystyka',
    author: '',
    title: 'Statystyka',
    publisher: 'PWN',
    inscription: 'Zakład Socjologii',
    note: 'Absentees — leave blank. A zero means they sat the test.',
  },
];

export function book(index: number) {
  const item = volumes[index]!;
  const ticket =
    index === 2
      ? '<div class="ticket"><strong>MATRIX</strong>Warszawa · 21 VIII 1999<br>19:30 · Rząd 7 · Miejsce 12</div>'
      : '';
  const [, height, depth, stock, ink] = shelfBooks[index]!;
  return `<div class="binding vol${index}" style="--cloth:${stock};--foil:${ink};--ratio:${depth / height}">
    <div class="pageBlock"><div class="flyleaf"><i>${item.inscription}</i>${ticket}<aside>${item.note}</aside></div></div>
    <div class="hinge">
      <div class="jacket"><strong>${item.author}</strong><b>${item.title}</b><div class="stamp"></div><small>${item.publisher}</small></div>
      <div class="endpaper"></div>
    </div>
  </div>`;
}
