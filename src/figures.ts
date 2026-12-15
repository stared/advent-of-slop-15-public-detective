import type { Sheet } from './papers';

export function drawFigure(c: CanvasRenderingContext2D, id: string, sheet: Sheet) {
  const ink = '#1c3038',
    blue = '#245777',
    red = '#a43120',
    ochre = '#b26a23';
  const text = (
    s: string,
    x: number,
    y: number,
    font: string,
    color = ink,
    align: CanvasTextAlign = 'left',
    max = 562,
  ) => {
    c.font = font;
    c.fillStyle = color;
    c.textAlign = align;
    c.fillText(s, x, y, max);
  };
  const dot = (x: number, y: number, r: number, color: string) => {
    c.fillStyle = color;
    c.beginPath();
    c.arc(x, y, r, 0, Math.PI * 2);
    c.fill();
  };
  const line = (x: number, y: number, u: number, v: number, color: string, width = 2) => {
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(u, v);
    c.strokeStyle = color;
    c.lineWidth = width;
    c.stroke();
  };
  const exam = id === 'exam' || id === 'paper3';
  const climate = id === 'weather' || id === 'warming';
  const stock = exam
    ? '#fff5da'
    : climate
      ? '#f3efdf'
      : id === 'reading'
        ? '#f6edd6'
        : id === 'plot'
          ? '#e4edf0'
          : '#faf7ed';
  c.fillStyle = stock;
  c.fillRect(0, 0, 640, 432);
  const metric = exam
    ? 'Scores compared with pupils who practised without AI'
    : id === 'reading'
      ? 'Unable to understand a short text'
      : id === 'plot'
        ? 'Norwegian men · IQ points vs. 1962 birth cohort'
        : sheet.metric!;
  text(sheet.title, 36, 59, exam ? '600 45px Oswald' : 'bold 37px Georgia', climate ? red : ink);
  text(metric, 37, 96, '23px Arial');
  text(sheet.cite!, 36, 406, 'italic 19px Georgia');
  if (!sheet.rows) {
    text(sheet.quote!, 38, 234, 'bold 83px Georgia', blue);
    text('About 9 in 10 particles were nanoscale.', 38, 315, '22px Georgia');
    return;
  }
  const rows = sheet.rows;
  if (exam) {
    const zero = 309;
    line(zero, 130, zero, 313, ink);
    rows.forEach(([, n, v], i) => {
      const y = 174 + i * 100,
        color = i ? red : blue;
      c.fillStyle = color;
      c.fillRect(zero, y - 23, n * 4, 46);
      text(
        i ? 'Exam alone' : 'Practice with AI',
        i ? zero + 16 : zero - 16,
        y + 9,
        'bold 26px Arial',
        ink,
        i ? 'left' : 'right',
      );
      text(v, zero + n * 4 + (i ? -12 : 12), y + 11, 'bold 32px Arial', color, i ? 'right' : 'left');
    });
    text('Ordinary GPT-4. No AI on the exam.', 45, 359, '600 32px Caveat', blue);
  } else if (id === 'plot' || id === 'network') {
    const first = +rows[0]![0],
      last = +rows.at(-1)![0];
    const y = (n: number) => (id === 'plot' ? 308 - 53 * n : 320 - 48 * n);
    line(60, y(0), 584, y(0), '#677275');
    let prev: [number, number] | undefined;
    rows.forEach(([label, n, value], i) => {
      const x = 75 + (475 * (+label - first)) / (last - first),
        level = y(n);
      const color = id === 'plot' && i < 2 ? blue : red;
      if (prev) line(...prev, x, level, color, 5);
      dot(x, level, 8, color);
      const dx = id === 'plot' && i === 2 ? -24 : id === 'plot' && i === 3 ? 17 : 0;
      text(value, x + dx, level - (id === 'plot' && i === 2 ? 52 : 18), 'bold 26px Georgia', color, 'center');
      text(label, x + dx, 353, '23px Arial', ink, 'center');
      prev = [x, level];
    });
  } else if (id === 'reading') {
    rows.forEach(([label, n, value], i) => {
      const x = 45 + i * 302;
      for (let j = 0; j < 100; j++)
        dot(x + (j % 10) * 15, 133 + Math.floor(j / 10) * 15, 6, j < n ? red : '#c9bfa9');
      text(value, x + 147, 217, 'bold 39px Georgia', red);
      text(label, x, 313, 'bold 23px Arial');
    });
    text('Low- and middle-income countries · 2022 projected', 40, 363, 'italic 22px Georgia');
  } else if (climate || id === 'trend') {
    // Horizontal intervals share a scale across both years.
    const lo = climate ? 1.2 : 2,
      hi = climate ? 1.8 : 4;
    const x = (v: number) => 160 + (400 * (v - lo)) / (hi - lo);
    rows.forEach(([label, n, v], i) => {
      const y = climate ? 169 + i * 110 : 217;
      if (!climate && i !== 1) return;
      const a = climate ? n - [0.12, 0.13][i]! : rows[0]![1],
        b = climate ? n + [0.12, 0.13][i]! : rows[2]![1];
      text(climate ? label : 'Mean', 38, y + 9, 'bold 26px Arial');
      line(x(a), y, x(b), y, ink, 4);
      for (const end of [a, b]) line(x(end), y - 10, x(end), y + 10, ink, 3);
      dot(x(n), y, 11, climate ? red : blue);
      text(v, x(n), y - 20, 'bold 28px Georgia', ink, 'center');
      text(a.toFixed(climate ? 2 : 1), x(a), y + 36, '20px Arial', ink, 'center');
      text(b.toFixed(climate ? 2 : 1), x(b), y + 36, '20px Arial', ink, 'center');
    });
    text(
      climate
        ? 'Annual estimates with WMO uncertainty ranges'
        : 'IQ points per decade · 95% confidence interval',
      36,
      357,
      'italic 22px Georgia',
    );
  } else {
    const max = Math.max(...rows.map((r) => r[1]));
    rows.forEach(([label, n, v], i) => {
      const y = 176 + 99 * i,
        color = id === 'pisa' ? red : i ? blue : ochre;
      text(label, 35, y + 9, 'bold 25px Arial', ink, 'left', 170);
      c.fillStyle = color;
      c.fillRect(216, y - 19, (262 * n) / max, 38);
      text(v, 228 + (262 * n) / max, y + 10, 'bold 29px Arial', color);
    });
    text(
      id === 'pisa' ? 'Science showed no clear change.' : 'Base gives answers. Tutor offers hints.',
      38,
      357,
      '600 31px Caveat',
      blue,
    );
  }
}
