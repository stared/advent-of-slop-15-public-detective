export type Sheet = {
  title: string;
  body: string;
  note: string;
  cite?: string;
  url?: string;
  metric?: string;
  rows?: [string, number, string][];
  quote?: string;
  print?: 'class' | 'family';
};
export type File = { name: string; sheets: Sheet[] };
const trial = {
  cite: 'Bastani et al. · PNAS · 2025',
  url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC12232635/',
};
export const files: File[] = [
  {
    name: 'Wall calendar',
    sheets: [
      {
        title: 'The class of 1999',
        metric: 'Warsaw　 /　 15 Dec 2041　 /　 Marking unit 06',
        body: 'Survey of abandoned dwellings\nCause of human disappearance　________________\n\nFolded into the calendar　 /　15 December 2026',
        note: 'Count everyone who replied. Letters in the red book. Voice replies on the backup drive by the door. Laptop charger in the top drawer.\n— Marta',
      },
      {
        title: 'Behind December',
        body: 'Dr M. Wrona   /   Sociology of Education\nResearch seminar   /   15 December 2026\n\nA photocopied page from the winter reading list.',
        quote:
          '“Once, men turned their thinking over to machines in the hope that this would set them free.”',
        cite: 'Frank Herbert · Dune · 1965',
        url: 'https://sites.prh.com/dune/read-an-excerpt',
        note: 'I underlined this for my students. One of them asked who marks my work.',
      },
    ],
  },
  {
    name: 'Class photograph',
    sheets: [
      {
        title: 'Class 4B with their teacher beneath the Polish eagle',
        print: 'class',
        body: 'September 1999　 /　 4B',
        note: 'Dad took this on my first day. I was more afraid of them than they were of me.　 M.',
      },
      {
        title: 'A moving average',
        metric: 'IQ points gained per decade',
        rows: [
          ['Low estimate', 2.3, '2.3'],
          ['Mean gain', 2.93, '2.93'],
          ['High estimate', 3.5, '3.5'],
        ],
        body: 'Give the same person two editions of an intelligence test. They tend to score higher against the older norms. This is the Flynn effect. Across 53 comparisons of modern Stanford–Binet and Wechsler tests, the mean gain was nearly three points per decade. The bounds show the 95% confidence interval.',
        cite: 'Trahan et al. · Psychological Bulletin · 2014',
        url: 'https://pubmed.ncbi.nlm.nih.gov/24979188/',
        note: 'What would I have scored on my mother’s test?',
      },
      {
        title: 'The younger brothers',
        metric: 'Norway · IQ points relative to 1962 cohort',
        rows: [
          ['1962', 0, '0'],
          ['1975', 2.8, '+2.8'],
          ['1989', -0.1, '−0.1'],
          ['1991', 0.2, '+0.2'],
        ],
        body: 'Scores of Norwegian male conscripts rose from a mean of 99.5 for those born in 1962 to 102.3 for 1975, then fell. The same turn appeared when researchers compared brothers within families. Something about the environment changed. These records alone cannot identify what changed or extend the result worldwide.',
        cite: 'Bratsberg & Rogeberg · PNAS · 2018',
        url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC6042097/',
        note: '1975. My year.',
      },
      {
        title: 'A short story',
        metric: 'Children in learning poverty · share',
        rows: [
          ['2019', 57, '57%'],
          ['2022 model', 70, '70%'],
        ],
        body: 'Could a ten-year-old read and understand a short, simple passage? In low- and middle-income countries, an estimated 57% could not before the pandemic. The 2022 update simulated how school disruption could raise that share. The second figure is a projection.',
        cite: 'World Bank et al. · Learning Poverty · Fig. 6 · 2022',
        url: 'https://thedocs.worldbank.org/en/doc/e52f55322528903b27f1b7e61238e416-0200022022/original/Learning-poverty-report-2022-06-21-final-V7-0-conferenceEdition.pdf#page=31',
        note: 'Try the same story in Polish and English. Which words did we make easier in translation?',
      },
      {
        title: 'The missing marks',
        metric: 'PISA · approximate points lost, 2018–22',
        rows: [
          ['Mathematics', 15, '≈ 15'],
          ['Reading', 10, '≈ 10'],
        ],
        body: 'Across 35 OECD countries, fifteen-year-olds lost ground in maths and reading. The average change in science was statistically insignificant. These tests span the pandemic, with no way to isolate a single cause from these averages.',
        cite: 'OECD · PISA 2022 Results · Vol. I, ch. 5',
        url: 'https://doi.org/10.1787/53f23881-en',
        note: 'I left room in the margin for the next sitting.',
      },
      {
        title: 'The next sitting',
        metric: 'PISA reading · systems by trend, 2018–25',
        rows: [
          ['Decline', 56, '56'],
          ['No clear shift', 13, '13'],
          ['Improvement', 5, '5'],
        ],
        body: 'Of 74 education systems with comparable reading data, 56 recorded a statistically significant drop. Just five improved. Across the 35 comparable OECD countries in this analysis, fifteen-year-olds lost 25 points on average over seven years.',
        cite: 'OECD · PISA 2025 Results · Vol. I, Annex A1',
        url: 'https://www.oecd.org/en/publications/pisa-2025-results-volume-i_73451bc5-en/full-report/trends-in-reading-scores-over-three-pisa-cycles-2018-2025_3fb6c775.html',
        note: 'I found the 1999 class register today. I remember every name.',
      },
    ],
  },
  {
    name: 'Red exercise book',
    sheets: [
      {
        title: 'Four letters',
        metric: 'Class 4B　 /　 December 2026',
        body: '',
        note: 'Check the backup drive for voice replies before signing the register at the calendar.',
      },
      {
        title: 'Leave it at the door',
        quote: '+0.0641 SD',
        metric: 'Change in exam performance after phone bans',
        body: 'Researchers compared exam results before and after schools in four English cities banned mobile phones. Their estimate was a gain of 6.41% of a standard deviation. Pupils with lower prior scores gained most. Schools chose their own policies, so other changes could matter.',
        cite: 'Béland & Murphy · Labour Economics · 2016',
        url: 'https://www.lpbeland.com/uploads/7/8/7/5/7875420/lpblabour_1-s2.0-s0927537116300136-main.pdf',
        note: 'In my classroom I used a biscuit tin. I could still tell which phone was mine by the buzz.',
      },
      {
        ...trial,
        title: 'With help',
        metric: 'Maths practice · relative gain over control',
        rows: [
          ['GPT Base', 48, '+48%'],
          ['GPT Tutor', 127, '+127%'],
        ],
        body: 'In a randomised trial at a Turkish high school, one group practised with notes and a textbook. A second could also ask GPT-4 for answers. A third got a version designed with teachers to guide the pupil through the steps. Both groups with AI did better during practice.',
        note: 'I kept the exam sheets by the laptop.',
      },
      {
        title: 'A patient tutor',
        quote: '> 2×',
        metric: 'Median learning gain · tutor versus class',
        body: 'In a Harvard physics experiment, students learned one topic in an active classroom and another with a purpose-built AI tutor. The median gain from pre-test to immediate post-test was more than twice as large with the tutor. Long-term retention was a different question.',
        cite: 'Kestin et al. · Scientific Reports · 2025',
        url: 'https://www.nature.com/articles/s41598-025-97652-6',
        note: 'It waited for her to try. I wish I always had.',
      },
    ],
  },
  {
    name: 'Exam sheets',
    sheets: [
      {
        ...trial,
        title: 'Without help',
        metric: 'GPT Base · score relative to control',
        rows: [
          ['Practice', 48, '+48%'],
          ['Exam', -17, '−17%'],
        ],
        body: 'After practising maths, pupils in a Turkish high school sat an exam without any aids. Those who practised with ordinary GPT-4 scored 17% below the control group. The guided tutor group showed no statistically significant exam difference from controls.',
        note: 'Which of the two marks did I put in the register?',
      },
      {
        title: 'The reading list',
        quote: '208,493',
        metric: 'New submissions to arXiv in 2023',
        body: 'From 2019 to 2023 submission volume grew by 33.6%. In October 2023 alone the archive received 20,710 new submissions. The count measures papers entering a preprint archive. It says little about their quality or who wrote them.',
        cite: 'arXiv · Annual Report · 2023, pp. 5, 20',
        url: 'https://info.arxiv.org/about/reports/2023_arXiv_annual_report.pdf',
        note: 'I printed the abstracts until we ran out of toner.',
      },
      {
        title: 'Follow the footnote',
        quote: '1 in 5',
        metric: 'Articles affected by reference rot',
        body: 'Researchers traced web references in scientific articles from 1997–2012. In roughly a fifth of articles, some of the original web context was lost. A link might break, or the page at the same address might change without a preserved copy.',
        cite: 'Klein et al. · PLOS ONE · 2014',
        url: 'https://journals.plos.org/plosone/article?id=10.1371/journal.pone.0115253',
        note: 'The bibliography survived. Try opening the things it names.',
      },
    ],
  },
  {
    name: 'Field notes by the window',
    sheets: [
      {
        title: 'Outside',
        metric: 'Global temperature above 1850–1900 · °C',
        rows: [
          ['2023', 1.45, '+1.45'],
          ['2024', 1.55, '+1.55'],
        ],
        body: 'WMO combined six global datasets. In its 2024 report, the annual near-surface temperature anomalies had uncertainties of ±0.12 °C and ±0.13 °C respectively. The Paris warming threshold concerns a long-term average. A single year above it cannot settle that question.',
        cite: 'WMO · State of the Global Climate 2024 · p. 7',
        url: 'https://wmo.int/sites/default/files/2025-03/WMO-1368-2024_en.pdf#page=7',
        note: 'Ask the physics department for the old weather station logs.',
      },
      {
        title: 'Inside',
        quote: '≈ 240,000',
        metric: 'Plastic particles per litre · bottled water',
        body: 'A microscope using stimulated Raman scattering picked out microplastics and smaller nanoplastics in samples from three bottled water brands. About nine particles in ten were nanoscale. This count cannot tell us the health effect of drinking the water.',
        cite: 'Qian et al. · PNAS · 2024',
        url: 'https://pubmed.ncbi.nlm.nih.gov/38190543/',
        note: 'We used to count the things we could see.',
      },
    ],
  },
  {
    name: 'Family portrait',
    sheets: [
      {
        title: 'A family of four in the mountains',
        print: 'family',
        body: 'Tatry　 /　 August 2012',
        note: 'Dad learnt to use the timer. The first six are just the three of us and the back of his head.',
      },
      {
        title: 'Where they met',
        metric: 'US heterosexual couples · met online',
        rows: [
          ['2009', 22, '22%'],
          ['2017', 39, '39%'],
        ],
        body: 'In a nationally representative American survey, meeting online overtook introductions through friends. The figures describe how relationships began. An online introduction could still lead to a lifetime spent in the same room.',
        cite: 'Rosenfeld et al. · Stanford / PNAS · 2019',
        url: 'https://news.stanford.edu/stories/2019/08/online-dating-popular-way-u-s-couples-meet',
        note: 'Your father insists we met at the station.',
      },
      {
        title: 'The first handset',
        quote: '1.5–7.2%',
        metric: 'Estimated reduction in births · US ages 20–24',
        body: 'During the US iPhone rollout in 2007–11, one carrier had exclusive rights. Economists used differences in its coverage to estimate effects on births. The range varies by model. They found no evidence of a decline at ages 25–29. This working paper cannot tell us completed family size.',
        cite: 'Myers & Hooper · NBER WP 35310 · Oct 2026 revision',
        url: 'https://www.nber.org/papers/w35310',
        note: 'A birth postponed and a birth that never happens look alike at first.',
      },
      {
        title: 'Under glass',
        metric: 'Estimated decline · 1973–2018',
        rows: [
          ['Concentration', 51.6, '51.6%'],
          ['Total count', 62.3, '62.3%'],
        ],
        body: 'A meta-analysis covering 223 studies modelled sperm concentration and total sperm count over time. These estimates concern men unselected by fertility status. Neither measure directly counts births. The study could not assign a cause to the trend.',
        cite: 'Levine et al. · Human Reproduction Update · 2023',
        url: 'https://pubmed.ncbi.nlm.nih.gov/36377604/',
        note: 'I moved this away from the water sample.',
      },
      {
        title: 'The next class',
        metric: 'World · total fertility rate, births per woman',
        rows: [
          ['1990', 3.31, '3.31'],
          ['2024', 2.25, '2.25'],
        ],
        body: 'The UN estimates how many births a woman would have over a lifetime if each age’s fertility rate stayed at that year’s level. This global measure combines very different local trajectories. It cannot say how many children any one generation will actually have.',
        cite: 'UN DESA · World Population Prospects · 2024',
        url: 'https://www.un.org/development/desa/pd/sites/www.un.org.development.desa.pd/files/undesa_pd_2024_wpp_2024_advance_unedited_0.pdf#page=11',
        note: 'I kept the seating plans. Could we trace the missing names?',
      },
    ],
  },
  {
    name: 'Inside pocket',
    sheets: [
      {
        title: 'Spare keys',
        metric: 'For Ania　 /　 14 December',
        body: 'I left your set with the neighbours. Ring upstairs if you get in before me. Dinner’s in the fridge.',
        note: 'The bell’s still broken. Two quick knocks, a pause, then one. I’ll know it’s you.\nM.',
      },
    ],
  },
];
