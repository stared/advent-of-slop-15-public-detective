import * as T from 'three';
import portraits from './album.jpg';
import weathered from './wear.jpg';
import { volumes } from './library';
import { shelfBooks, folders } from './collection';
import { printouts, files } from './papers';
import atlas from './materials.jpg';

const faces = new Map<string, HTMLCanvasElement>();
export const faceCanvas = (name: string) => faces.get(name)!;
export const printedFace = (name: string) => faces.get(name)!.toDataURL();
export async function makeTextures() {
  const [album, materials, wear] = await Promise.all(
    [portraits, atlas, weathered].map(async (url) => {
      const im = new Image();
      im.src = url;
      await im.decode();
      return im;
    }),
  );
  const maps = new Map<string, T.Texture>();
  function paint(name: string, w = 512, h = 512) {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const texture = new T.CanvasTexture(c);
    texture.colorSpace = T.SRGBColorSpace;
    texture.anisotropy = 8;
    texture.wrapS = texture.wrapT = T.RepeatWrapping;
    maps.set(name, texture);
    return c.getContext('2d')!;
  }
  // Dedicated print artwork. Keep the labels and plotted values in the same source as the papers.
  await Promise.all([document.fonts.load('600 36px Caveat'), document.fonts.load('600 36px Oswald')]);
  const photo = (c: CanvasRenderingContext2D, ix: number, x: number, y: number, w: number, h: number) => {
    const sw = album!.width / 2,
      sh = album!.height / 2;
    c.drawImage(album!, (ix % 2) * sw + 3, Math.floor(ix / 2) * sh + 3, sw - 6, sh - 6, x, y, w, h);
  };
  for (const [i, name] of ['class', 'family', 'peaks', 'trip'].entries()) {
    const c = paint(name, 768, 512);
    faces.set(name, c.canvas);
    c.fillStyle = '#efe6d5';
    c.fillRect(0, 0, 768, 512);
    photo(c, i, 12, 12, 744, 488);
    c.fillStyle = '#c48c4e1f';
    c.fillRect(0, 0, 768, 512);
  }
  const poster = paint('poster', 640, 800);
  poster.fillStyle = '#162b37';
  poster.fillRect(0, 0, 640, 800);
  poster.fillStyle = '#f9b851';
  poster.beginPath();
  poster.arc(320, 312, 237, 0, Math.PI * 2);
  poster.fill();
  poster.fillStyle = '#233038';
  for (let i = 0; i < 30; i++) {
    const y = 188 + 14 * i;
    const advance = Math.sin(i * 0.155) * 119;
    poster.fillRect(43 + advance, y, 552 - advance, 1 + i * 0.36);
  }
  poster.fillStyle = '#ebd9b8';
  poster.font = '600 108px Oswald';
  poster.fillText('LEM', 58, 698);
  poster.font = '24px Arial';
  poster.fillText('1 9 2 1     —     2 0 2 1', 64, 754);
  const cal = paint('calendar', 640, 928);
  cal.fillStyle = '#fff9ea';
  cal.fillRect(0, 0, 640, 928);
  photo(cal, 2, 0, 0, 640, 415);
  cal.textAlign = 'center';
  cal.fillStyle = '#191e23';
  cal.font = 'bold 54px Arial';
  cal.fillText('DECEMBER 2026', 320, 497);
  for (let d = 0; d < 7; d++) {
    cal.font = '23px Arial';
    cal.fillText('MTWTFSS'[d]!, 67 + d * 84, 554);
  }
  for (let d = 1; d <= 31; d++) {
    const x = 67 + (d % 7) * 84,
      y = 626 + Math.floor(d / 7) * 65;
    cal.fillStyle = d % 7 === 6 || [24, 25, 26].includes(d) ? '#b3231a' : '#17191a';
    cal.font = 'bold 41px Georgia';
    cal.fillText(String(d), x, y);
    if (d === 15) {
      cal.strokeStyle = '#b72214';
      cal.lineWidth = 5;
      cal.beginPath();
      cal.ellipse(x, y - 15, 37, 29, -0.19, 0, Math.PI * 2);
      cal.stroke();
    }
  }
  cal.fillStyle = '#b72214';
  cal.font = '600 46px Caveat';
  cal.fillText('10.15 seminar', 467, 894);
  faces.set('calendar', cal.canvas);
  for (const [name, [file, index]] of Object.entries(printouts)) {
    const sheet = files[file]!.sheets[index]!;
    const c = paint(name, 1280, 864);
    c.scale(2, 2);
    faces.set(name, c.canvas);
    c.fillStyle = '#e7e1d4';
    c.fillRect(0, 0, 640, 432);
    c.fillStyle = '#161d22';
    c.font = 'bold 33px Georgia';
    c.fillText(sheet.title, 48, 57);
    c.font = '21px Arial';
    c.fillText(sheet.metric!, 48, 89, 545);
    if (!sheet.rows) {
      c.font = 'bold 86px Georgia';
      c.fillText(sheet.quote!, 48, 222);
      c.font = '20px Georgia';
      c.fillText(sheet.cite!, 48, 390);
      continue;
    }
    const rows = sheet.rows!;
    const min = Math.min(0, ...rows.map((row) => row[1])),
      max = Math.max(...rows.map((row) => row[1]));
    const y = (n: number) => 318 - (173 * (n - min)) / (max - min);
    c.strokeStyle = '#26313966';
    c.lineWidth = 2;
    c.beginPath();
    c.moveTo(52, y(0));
    c.lineTo(588, y(0));
    c.stroke();
    rows.forEach(([label, n, value], i) => {
      const x = 52 + (i + 0.5) * (536 / rows.length);
      c.fillStyle = n < 0 ? '#903920' : '#384e57';
      c.fillRect(x - 35, y(0), 70, y(n) - y(0));
      c.fillStyle = '#1f2c37';
      c.textAlign = 'center';
      c.font = 'bold 21px Arial';
      if (n < 0) c.fillStyle = '#fff';
      c.fillText(value, x, y(n) - 9);
      c.fillStyle = '#1f2c37';
      c.font = '22px Arial';
      c.fillText(label, x, 356, 510 / rows.length);
    });
    c.font = '18px Georgia';
    c.fillText(sheet.cite!, 320, 403);
  }
  for (const [name, lines] of [
    ['memo', ['PISA', 'reading', 'same', 'countries?']],
    ['yellow', ['Maths', 'practice', 'vs.', 'exam']],
  ] as const) {
    const c = paint(name, 320, 320);
    c.fillStyle = '#ead18d';
    c.fillRect(0, 0, 320, 320);
    c.fillStyle = '#283244';
    c.font = '600 51px Caveat';
    c.rotate(-0.05);
    lines.forEach((text, i) => c.fillText(text, 25, 76 + i * 65));
  }
  const pass = paint('pass', 310, 430);
  pass.fillStyle = '#d2cebb';
  pass.fillRect(0, 0, 310, 430);
  pass.fillStyle = '#173956';
  pass.fillRect(0, 0, 310, 93);
  pass.fillStyle = '#fff';
  pass.font = '600 42px Oswald';
  pass.fillText('PILOTAŻ', 36, 63);
  pass.fillStyle = '#173956';
  pass.font = 'bold 30px Arial';
  pass.fillText('dr Marta Wrona', 26, 200);
  pass.font = '26px Arial';
  pass.fillText('Warszawa · 2026', 26, 248);
  for (let i = 0; i < 45; i++) pass.fillRect(26 + i * 5, 357, 1 + (i % 4), 40);
  const mug = paint('mug', 512, 224);
  mug.fillStyle = '#fcf1d7';
  mug.fillRect(0, 0, 512, 224);
  mug.fillStyle = '#263855';
  for (let i = 0; i < 12; i++)
    for (let j = 0; j < 4; j++) {
      mug.beginPath();
      mug.arc(i * 43 + 19, j * 45 + 44, 10, 0, Math.PI * 2);
      mug.fill();
    }
  mug.fillRect(0, 5, 512, 9);
  mug.fillRect(0, 205, 512, 6);
  const label = paint('label', 1400, 400);
  const foil = label.createLinearGradient(0, 0, 0, 400);
  for (const [at, color] of [
    [0, '#68bbc0'],
    [0.09, '#f1faf8'],
    [0.45, '#e1f4ef'],
    [0.89, '#a8d7dc'],
    [1, '#5897a2'],
  ] as const)
    foil.addColorStop(at, color);
  label.fillStyle = foil;
  label.fillRect(0, 0, 1400, 400);
  label.fillStyle = '#fefefe';
  for (const y of [12, 22, 374, 385]) label.fillRect(0, y, 1400, 4);
  label.textAlign = 'center';
  label.fillStyle = '#174453';
  label.font = '600 113px Oswald';
  label.fillText('CISOWIANKA', 700, 232, 500);
  label.font = 'bold 31px Georgia';
  label.fillText('NIEGAZOWANA', 700, 351);
  label.font = '22px Georgia';
  label.fillText('NATURALNA WODA MINERALNA', 700, 108);
  label.fillStyle = '#9e3330';
  label.beginPath();
  label.ellipse(700, 270, 77, 18, 0, 0, Math.PI * 2);
  label.fill();
  label.fillStyle = 'white';
  label.font = 'italic 22px Georgia';
  label.fillText('od 1979', 700, 277);
  label.fillStyle = '#597884';
  for (let i = 0; i < 5; i++) label.fillRect(659 + i * 19, 54, 9, 24);
  label.fillRect(654, 47, 94, 5);
  label.fillRect(654, 78, 94, 5);
  const crest = paint('crest', 280, 200);
  crest.fillStyle = '#cee3e5';
  crest.strokeStyle = '#ac8064';
  crest.lineWidth = 5;
  crest.beginPath();
  crest.ellipse(140, 100, 131, 94, 0, 0, Math.PI * 2);
  crest.fill();
  crest.stroke();
  crest.drawImage(label.canvas, 635, 35, 130, 54, 63, 57, 154, 65);
  crest.font = 'italic 31px Georgia';
  crest.fillStyle = '#942c20';
  crest.textAlign = 'center';
  crest.fillText('1979', 140, 158);
  label.fillStyle = '#244351';
  label.font = 'bold 36px Arial';
  label.fillText('1,5 l', 1065, 329);
  label.font = '21px Arial';
  [
    'Cisowianka',
    'Naturalna woda mineralna',
    'niegazowana',
    'Przechowywać w chłodnym',
    'i zacienionym miejscu.',
    'Najlepiej spożyć przed końcem:',
    'patrz nadruk na butelce.',
  ].forEach((line, i) => label.fillText(line, 230, 75 + 40 * i));
  for (let i = 0; i < 82; i++) label.fillRect(1130 + i * 3, 105, 1 + ((i * 7) % 5) * 0.44, 144);
  label.font = '18px Arial';
  label.fillText('Zwróć butelkę', 1250, 298);
  for (const [i, name] of ['glass', 'grime', 'tweed', 'leather'].entries()) {
    const c = paint(name, 768, 768),
      size = wear!.width / 2;
    c.drawImage(wear!, (i % 2) * size + 4, Math.floor(i / 2) * size + 4, size - 8, size - 8, 0, 0, 768, 768);
    const texture = maps.get(name)!;
    if (i < 2) texture.colorSpace = T.NoColorSpace;
    texture.wrapS = texture.wrapT = T.MirroredRepeatWrapping;
  }
  const half = materials!.width / 2;
  ['oak', 'wall', 'floor', 'rug'].forEach((key, i) => {
    const ctx = paint(key, 768, 768);
    ctx.drawImage(
      materials!,
      (i % 2) * half + 5,
      Math.floor(i / 2) * half + 5,
      half - 10,
      half - 10,
      0,
      0,
      768,
      768,
    );
    maps.get(key)!.wrapS = maps.get(key)!.wrapT = T.MirroredRepeatWrapping;
  });
  maps.set('cushion', maps.get('rug')!);
  const wool = paint('wool');
  wool.drawImage(maps.get('tweed')!.image as HTMLCanvasElement, 0, 0, 512, 512);
  wool.fillStyle = '#20587060';
  wool.fillRect(0, 0, 512, 512);
  for (const y of [398, 410, 457, 465]) {
    wool.fillStyle = '#e6dcb978';
    wool.fillRect(0, y, 512, y === 410 ? 34 : 4);
  }
  const peg = paint('peg', 1024, 512);
  peg.fillStyle = '#b8a48c';
  peg.fillRect(0, 0, 1024, 512);
  for (let x = 10; x < 1024; x += 18)
    for (let y = 10; y < 512; y += 20) {
      peg.fillStyle = '#e3c9ac';
      peg.fillRect(x, y + 1, 3, 7);
      peg.fillStyle = '#352920';
      peg.fillRect(x, y, 3, 7);
    }
  // Canvas stock, grain, title and imprints run the full height of each spine.
  const grille = paint('grille', 540, 336);
  grille.fillStyle = '#39352d';
  grille.fillRect(0, 0, 540, 336);
  for (let y = 0; y < 336; y += 7)
    for (let x = 0; x < 540; x += 7) {
      grille.fillStyle = y % 2 ? '#a69571' : '#847961';
      grille.fillRect(x + (y % 2) * 3, y, 4, 5);
    }
  grille.fillStyle = '#272823';
  grille.fillRect(381, 275, 138, 39);
  grille.fillStyle = '#ddd0ac';
  grille.font = 'italic 25px Georgia';
  grille.fillText('stereo', 416, 302);
  for (const [i, f] of folders.entries()) {
    const c = paint('binder' + i, 256, 800);
    c.fillStyle = ['#e3dec8', '#f8efde', '#e8d6a5', '#c6d2d7'][i]!;
    c.fillRect(0, 0, 256, 800);
    c.fillStyle = f.color;
    c.fillRect(0, 16, 256, 11);
    c.fillStyle = '#282c37';
    c.textAlign = 'center';
    c.font = 'bold 34px Arial';
    c.fillText(['OECD', 'UW', 'PDF', 'MW'][i]!, 128, 89);
    c.translate(123, 406);
    c.rotate(Math.PI / 2 + (i % 2 ? 0.014 : 0));
    c.font = i % 2 ? '600 102px Caveat' : 'bold 86px Arial';
    c.fillText(f.label, 0, 2, 514);
    c.font = '39px Arial';
    c.fillText(f.sub, 0, 65, 527);
  }
  for (const [i, [width, height, , stock, ink, press]] of shelfBooks.entries()) {
    const item = volumes[i]!,
      w = Math.round((1100 * width) / height);
    const c = paint('spine' + i, w, 1100);
    c.fillStyle = stock;
    c.fillRect(0, 0, w, 1100);
    c.fillStyle = ink;
    c.textAlign = 'center';
    if (i === 1 || i === 2) {
      c.fillStyle = i === 1 ? '#de6a3f' : '#e0ad46';
      c.fillRect(0, 0, w, 130);
      c.fillStyle = stock;
      c.font = 'bold 63px Georgia';
      c.fillText(i === 1 ? 'I' : 'II', w / 2, 80);
    } else if (i === 3) {
      c.fillStyle = '#e44722';
      c.fillRect(0, 0, w, 87);
      c.fillStyle = ink;
      for (let j = 0; j < 7; j++)
        c.fillRect(w * 0.18 + j * w * 0.099, j === 2 ? 1016 : 990, w * 0.063, j === 4 ? 30 : 64);
    } else if (i === 0) {
      c.fillStyle = '#ae352d';
      c.fillRect(0, 0, w, 130);
      c.fillStyle = stock;
      c.font = 'bold 43px Arial';
      c.fillText('LEM', w / 2, 78);
    } else {
      c.fillRect(w * 0.13, 48, w * 0.74, 3);
      c.fillRect(w * 0.13, 927, w * 0.74, 4);
    }
    c.fillStyle = ink;
    if (i !== 3) {
      c.font = i === 1 || i === 2 ? 'italic bold 40px Georgia' : 'bold 45px Georgia';
      c.fillText(press, w / 2, 1031, w * 0.86);
    }
    c.save();
    c.translate(w / 2, 538);
    c.rotate(((i === 3 || i === 6 ? 1 : -1) * Math.PI) / 2);
    const author = i === 0 ? '' : item.author;
    c.font = 'bold ' + Math.min(42, w * 0.34) + 'px Arial';
    c.fillText(author, 0, -w * 0.16, 700);
    c.font =
      i === 0
        ? 'bold 47px Arial'
        : i === 1 || i === 2
          ? 'bold 65px Georgia'
          : i === 3
            ? 'bold 69px Arial'
            : i % 2
              ? 'bold 64px Georgia'
              : '600 76px Oswald';
    c.fillText(item.title, 0, author ? w * 0.32 : 16, 794);
    c.restore();
    const roll = c.createLinearGradient(0, 0, w, 0);
    roll.addColorStop(0, '#0009');
    roll.addColorStop(0.14, '#fff2');
    roll.addColorStop(0.88, '#0000');
    roll.addColorStop(1, '#0008');
    c.fillStyle = roll;
    c.fillRect(0, 0, w, 1100);
    c.fillStyle = '#e4d8c29a';
    for (let n = 0; n < 65; n++) c.fillRect((n * 53) % w, n % 2 ? 1099 - (n % 8) : n % 9, 2 + (n % 6), 2);
  }
  const tape = paint('tape', 512, 216);
  tape.fillStyle = '#eddcaa';
  tape.fillRect(0, 0, 512, 216);
  tape.font = '600 88px Caveat';
  tape.fillStyle = '#172c50';
  tape.fillText('Ola', 145, 102);
  tape.font = '600 65px Caveat';
  tape.fillText('lewy drążek!', 67, 178, 382);
  const book = paint('notebook');
  book.drawImage(maps.get('leather')!.image as HTMLCanvasElement, 0, 0, 512, 512);
  book.fillStyle = '#b12c1c90';
  book.fillRect(0, 0, 512, 512);
  book.fillStyle = '#431f17';
  book.fillRect(21, 0, 6, 512);
  book.fillStyle = '#d8c29a';
  book.fillRect(117, 83, 295, 86);
  book.fillStyle = '#413024';
  book.font = 'italic 31px Georgia';
  book.fillText('M. Wrona   /   2026', 132, 136);
  const keys = paint('keys');
  keys.fillStyle = '#535156';
  keys.fillRect(0, 0, 512, 512);
  const rows = ['', '·1234567890-=←', '·QWERTYUIOP[]', '·ASDFGHJKL;', '·ZXCVBNM,./↑', '····     ···←↓→'];
  keys.font = '14px Arial';
  for (let i = 0; i < 15; i++)
    for (let j = 0; j < 6; j++) {
      keys.fillStyle = '#191920';
      keys.fillRect(i * 34, j * 85, 31, 76);
      keys.fillStyle = '#ccc';
      keys.fillText(
        j === 0
          ? ['Esc', ...Array.from({ length: 12 }, (_, k) => 'F' + (k + 1)), 'Del', ''][i]!
          : (rows[j]![i] ?? ''),
        i * 34 + 7,
        j * 85 + 38,
      );
    }
  keys.fillStyle = '#191920';
  keys.fillRect(136, 425, 167, 76);
  const disk = paint('disk', 1024, 660);
  const anodised = disk.createLinearGradient(0, 0, 0, 660);
  anodised.addColorStop(0, '#506478');
  anodised.addColorStop(0.46, '#63798b');
  anodised.addColorStop(1, '#506478');
  disk.fillStyle = anodised;
  disk.fillRect(0, 0, 1024, 660);
  for (let i = 0; i < 660; i++) {
    disk.fillStyle = i % 13 < 3 ? '#dcebf40a' : '#12283508';
    disk.fillRect(0, i, 1024, 1);
  }
  disk.fillStyle = '#dedfd8';
  disk.font = 'bold 54px Arial';
  disk.fillText('Portable SSD', 60, 106);
  disk.font = '31px Arial';
  disk.fillText('1 TB', 62, 157);
  disk.translate(102, 376);
  disk.rotate(-0.048);
  disk.fillStyle = '#ddd0ac';
  disk.beginPath();
  disk.moveTo(0, 0);
  for (let i = 0; i <= 22; i++) disk.lineTo(546 - (i % 2) * 6, i * 7);
  for (let i = 22; i >= 0; i--) disk.lineTo((i % 3) * 4, i * 7);
  disk.fill();
  disk.fillStyle = '#283856';
  disk.font = '600 105px Caveat';
  disk.fillText('backup  XII 26', 27, 114, 478);
  function specifications(name: string, lines: string[], bg: string, ink: string) {
    const c = paint(name, 900, 570);
    c.fillStyle = bg;
    c.fillRect(0, 0, 900, 570);
    c.fillStyle = ink;
    lines.forEach((line, i) => {
      c.font = i === 0 ? 'bold 49px Arial' : '33px Arial';
      c.fillText(line, 66, 103 + i * 56, 780);
    });
    for (let i = 0; i < 94; i++) c.fillRect(66 + i * 5, 351, 1 + ((i * 3) % 4), 72);
    c.font = '28px monospace';
    c.fillText(name === 'serial' ? 'S/N   PL23–051–803142' : 'S/N   P65–0424–0082', 66, 469);
    c.font = 'bold 59px Arial';
    c.fillText('CE', 730, 461);
  }
  specifications(
    'serial',
    ['Portable Solid State Drive', 'USB 3.2   /   1 TB', 'Model   PS10     DC 5 V ⎓ 1 A', 'Made in Taiwan'],
    '#394957',
    '#c0c6c7',
  );
  const usb = paint('usb', 620, 470);
  usb.fillStyle = '#d7d4ca';
  usb.fillRect(0, 0, 620, 470);
  usb.fillStyle = '#636565';
  usb.font = 'bold 68px Arial';
  usb.fillText('65W', 23, 375);
  usb.font = '27px Arial';
  usb.fillText('GaN  ·  USB PD', 26, 415);
  specifications(
    'powerSpec',
    [
      'USB-C Power Adapter',
      'Input    100–240 V ~ 50/60 Hz',
      'Output   5 V ⎓ 3 A     9 V ⎓ 3 A',
      '15 V ⎓ 3 A     20 V ⎓ 3.25 A',
    ],
    '#d7d4ca',
    '#6a6965',
  );
  for (const f of ['on', 'mobile']) {
    const c = paint(f);
    c.fillStyle = '#23394c';
    c.fillRect(0, 0, 512, 512);
    c.fillStyle = '#eeeeeb';
    c.font = 'bold 22px Arial';
    c.fillText(f === 'on' ? 'MARTA WRONA    /    LOCAL DRAFTS' : '0%       USB power', 35, 66);
    if (f === 'on') {
      c.fillRect(33, 100, 446, 364);
      c.fillStyle = '#283649';
      c.font = 'bold 33px Georgia';
      c.fillText('After the hint', 66, 165);
      for (let j = 0; j < 9; j++) c.fillRect(67, 200 + 20 * j, 360 - ((j * 11) % 56), 6);
    }
  }
  return maps;
}
