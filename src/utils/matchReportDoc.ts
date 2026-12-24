import {
  AlignmentType,
  BorderStyle,
  Document,
  Footer,
  Packer,
  Paragraph,
  ShadingType,
  Table,
  TableCell,
  TableRow,
  TextRun,
  WidthType,
} from 'docx';
import { DisciplinaryRecord, Fixture, Stadium, Team } from '@/types/league';

const NAVY = '0B192C';
const GREEN = '0F5132';
const GREEN_LIGHT = 'E8F5EE';
const AMBER_LIGHT = 'FEF9C3';
const AMBER_BORDER = 'D97706';
const SLATE_BG = 'F1F5F9';
const BORDER_COLOR = 'CBD5E1';
const TEXT_MUTED = '475569';

const cellBorders = {
  top: { style: BorderStyle.SINGLE, size: 4, color: BORDER_COLOR },
  bottom: { style: BorderStyle.SINGLE, size: 4, color: BORDER_COLOR },
  left: { style: BorderStyle.SINGLE, size: 4, color: BORDER_COLOR },
  right: { style: BorderStyle.SINGLE, size: 4, color: BORDER_COLOR },
};

const amberBorders = {
  top: { style: BorderStyle.SINGLE, size: 8, color: AMBER_BORDER },
  bottom: { style: BorderStyle.SINGLE, size: 8, color: AMBER_BORDER },
  left: { style: BorderStyle.SINGLE, size: 8, color: AMBER_BORDER },
  right: { style: BorderStyle.SINGLE, size: 8, color: AMBER_BORDER },
};

function makeCell(
  text: string,
  options?: {
    bold?: boolean;
    size?: number;
    color?: string;
    fill?: string;
    widthPct?: number;
    align?: (typeof AlignmentType)[keyof typeof AlignmentType];
    colSpan?: number;
    borders?: typeof cellBorders;
    padTop?: number;
    padBottom?: number;
    lineAfter?: number;
  }
): TableCell {
  const lines = text.split('\n');
  return new TableCell({
    columnSpan: options?.colSpan,
    width: options?.widthPct
      ? { size: options.widthPct, type: WidthType.PERCENTAGE }
      : undefined,
    shading: options?.fill
      ? { type: ShadingType.SOLID, color: options.fill }
      : undefined,
    borders: options?.borders || cellBorders,
    margins: {
      top: options?.padTop ?? 55,
      bottom: options?.padBottom ?? 55,
      left: 90,
      right: 90,
    },
    children: lines.map(
      (line, idx) =>
        new Paragraph({
          alignment: options?.align || AlignmentType.LEFT,
          spacing: {
            before: 0,
            after: idx < lines.length - 1 ? options?.lineAfter ?? 35 : 0,
          },
          children: [
            new TextRun({
              text: line,
              bold: options?.bold ?? false,
              size: options?.size ?? 18, // 9pt
              color: options?.color || NAVY,
              font: 'Calibri',
            }),
          ],
        })
    ),
  });
}

function sectionHeader(
  number: string,
  title: string,
  subtitle?: string,
  pageBreakBefore = false
): Paragraph {
  return new Paragraph({
    pageBreakBefore,
    spacing: { before: pageBreakBefore ? 0 : 150, after: 55 },
    border: {
      bottom: { style: BorderStyle.SINGLE, size: 8, color: GREEN },
    },
    children: [
      new TextRun({
        text: `${number}. ${title.toUpperCase()}`,
        bold: true,
        size: 19, // 9.5pt
        color: GREEN,
        font: 'Calibri',
      }),
      ...(subtitle
        ? [
            new TextRun({
              text: `   (${subtitle})`,
              italics: true,
              size: 16,
              color: TEXT_MUTED,
              font: 'Calibri',
            }),
          ]
        : []),
    ],
  });
}

export interface FourthRefereeFormParams {
  competitionName: string;
  season?: string;
  fixture?: Fixture;
  homeTeam?: Team;
  awayTeam?: Team;
  stadium?: Stadium;
  cards?: DisciplinaryRecord[];
  teamLookup?: (id: string) => Team | undefined;
}

export async function downloadFourthRefereeDocx(
  params: FourthRefereeFormParams
): Promise<string> {
  const {
    competitionName,
    season = '2027',
    fixture,
    homeTeam,
    awayTeam,
    stadium,
    cards = [],
    teamLookup,
  } = params;

  const isBlank = !fixture;
  const isPlain =
    !fixture || fixture.status === 'Upcoming' || fixture.status === 'Scheduled';
  const activeFixture = isPlain ? undefined : fixture;
  const activeHome = isPlain ? undefined : homeTeam;
  const activeAway = isPlain ? undefined : awayTeam;
  const activeCards = isPlain ? [] : cards;

  const divisionLine = activeFixture
    ? ['Division 1', 'Division 2', 'Division 3']
        .map((d) =>
          activeHome?.division === d || activeAway?.division === d
            ? `[X] ${d}`
            : `[ ] ${d}`
        )
        .join('    ')
    : '[ ] Division 1    [ ] Division 2    [ ] Division 3';

  const statusLine = activeFixture
    ? ['Played', 'Upcoming', 'Scheduled']
        .map((s) => (activeFixture.status === s ? `[X] ${s}` : `[ ] ${s}`))
        .join('    ')
    : '[ ] Played    [ ] Upcoming    [ ] Scheduled';

  // Header Banner (Matches updated template)
  const headerBanner = new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    rows: [
      new TableRow({
        cantSplit: true,
        children: [
          new TableCell({
            shading: { type: ShadingType.SOLID, color: NAVY },
            borders: {
              top: { style: BorderStyle.SINGLE, size: 6, color: NAVY },
              bottom: { style: BorderStyle.SINGLE, size: 18, color: GREEN },
              left: { style: BorderStyle.SINGLE, size: 6, color: NAVY },
              right: { style: BorderStyle.SINGLE, size: 6, color: NAVY },
            },
            margins: { top: 120, bottom: 120, left: 160, right: 160 },
            children: [
              new Paragraph({
                alignment: AlignmentType.CENTER,
                spacing: { before: 0, after: 35 },
                children: [
                  new TextRun({
                    text: `HARGEISASCORE ${season}`,
                    bold: true,
                    size: 22,
                    color: 'A7F3D0',
                    font: 'Calibri',
                  }),
                ],
              }),
              new Paragraph({
                alignment: AlignmentType.CENTER,
                spacing: { before: 0, after: 30 },
                children: [
                  new TextRun({
                    text: 'MATCH REPORT FORM',
                    bold: true,
                    size: 26,
                    color: 'FFFFFF',
                    font: 'Calibri',
                  }),
                ],
              }),
              new Paragraph({
                alignment: AlignmentType.CENTER,
                spacing: { before: 0, after: 0 },
                children: [
                  new TextRun({
                    text: stadium?.name || competitionName,
                    bold: true,
                    size: 18,
                    color: 'E2E8F0',
                    font: 'Calibri',
                  }),
                ],
              }),
            ],
          }),
        ],
      }),
    ],
  });

  // PAGE 1 — Section 1: Match Details & Final Score
  const matchDetailsTable = new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    rows: [
      new TableRow({
        cantSplit: true,
        children: [
          makeCell('Competition / Stadium', { bold: true, fill: SLATE_BG, widthPct: 24 }),
          makeCell(stadium?.name || competitionName, { widthPct: 26 }),
          makeCell('Round / Matchday', { bold: true, fill: SLATE_BG, widthPct: 22 }),
          makeCell(activeFixture?.round || '', { widthPct: 28 }),
        ],
      }),
      new TableRow({
        cantSplit: true,
        children: [
          makeCell('Match Date', { bold: true, fill: SLATE_BG }),
          makeCell(activeFixture?.date || '____ / ____ / 2027'),
          makeCell('Kickoff Time', { bold: true, fill: SLATE_BG }),
          makeCell(activeFixture?.kickoffTime || '____ : ____'),
        ],
      }),
      new TableRow({
        cantSplit: true,
        children: [
          makeCell('Division', { bold: true, fill: SLATE_BG }),
          makeCell(divisionLine, { colSpan: 3 }),
        ],
      }),
      new TableRow({
        cantSplit: true,
        children: [
          makeCell('Match Status', { bold: true, fill: SLATE_BG }),
          makeCell(statusLine, { colSpan: 3 }),
        ],
      }),
      new TableRow({
        cantSplit: true,
        children: [
          makeCell('Center Referee', { bold: true, fill: SLATE_BG }),
          makeCell(activeFixture?.referee || ''),
          makeCell('Fourth Referee', { bold: true, fill: SLATE_BG }),
          makeCell(''),
        ],
      }),
      new TableRow({
        cantSplit: true,
        children: [
          makeCell('Assistant Referee 1', { bold: true, fill: SLATE_BG }),
          makeCell(''),
          makeCell('Assistant Referee 2', { bold: true, fill: SLATE_BG }),
          makeCell(''),
        ],
      }),
    ],
  });

  const scoreTable = new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    rows: [
      new TableRow({
        cantSplit: true,
        children: [
          makeCell('HOME TEAM', {
            bold: true,
            fill: GREEN_LIGHT,
            color: GREEN,
            widthPct: 37,
            align: AlignmentType.CENTER,
          }),
          makeCell('HALF-TIME', {
            bold: true,
            fill: SLATE_BG,
            widthPct: 13,
            align: AlignmentType.CENTER,
          }),
          makeCell('FINAL SCORE', {
            bold: true,
            fill: NAVY,
            color: 'FFFFFF',
            widthPct: 13,
            align: AlignmentType.CENTER,
          }),
          makeCell('AWAY TEAM', {
            bold: true,
            fill: GREEN_LIGHT,
            color: GREEN,
            widthPct: 37,
            align: AlignmentType.CENTER,
          }),
        ],
      }),
      new TableRow({
        cantSplit: true,
        children: [
          makeCell(activeHome?.name || '', {
            bold: true,
            size: 21,
            align: AlignmentType.CENTER,
            padTop: 105,
            padBottom: 105,
          }),
          makeCell('___  -  ___', {
            size: 18,
            align: AlignmentType.CENTER,
            padTop: 105,
            padBottom: 105,
          }),
          makeCell(
            activeFixture?.status === 'Played' &&
              typeof activeFixture.homeScore === 'number' &&
              typeof activeFixture.awayScore === 'number'
              ? `${activeFixture.homeScore}  -  ${activeFixture.awayScore}`
              : '___  -  ___',
            {
              bold: true,
              size: 21,
              color: GREEN,
              align: AlignmentType.CENTER,
              padTop: 105,
              padBottom: 105,
            }
          ),
          makeCell(activeAway?.name || '', {
            bold: true,
            size: 21,
            align: AlignmentType.CENTER,
            padTop: 105,
            padBottom: 105,
          }),
        ],
      }),
    ],
  });

  // PAGE 1 — Section 2: Starting Lineups & Substitutes (Optional)
  const homeStarters = activeFixture?.lineup?.homeStarters || [];
  const awayStarters = activeFixture?.lineup?.awayStarters || [];
  const homeSubs = activeFixture?.lineup?.homeSubstitutes || [];
  const awaySubs = activeFixture?.lineup?.awaySubstitutes || [];

  const lineupRows: TableRow[] = [
    new TableRow({
      cantSplit: true,
      children: [
        makeCell('#', {
          bold: true,
          fill: NAVY,
          color: 'FFFFFF',
          widthPct: 6,
          align: AlignmentType.CENTER,
          padTop: 50,
          padBottom: 50,
        }),
        makeCell(
          `HOME: ${activeHome?.name || '________________'}  (Form: ${activeFixture?.lineup?.homeFormation || '___'})`,
          {
            bold: true,
            fill: NAVY,
            color: 'FFFFFF',
            widthPct: 44,
            padTop: 50,
            padBottom: 50,
          }
        ),
        makeCell('#', {
          bold: true,
          fill: NAVY,
          color: 'FFFFFF',
          widthPct: 6,
          align: AlignmentType.CENTER,
          padTop: 50,
          padBottom: 50,
        }),
        makeCell(
          `AWAY: ${activeAway?.name || '________________'}  (Form: ${activeFixture?.lineup?.awayFormation || '___'})`,
          {
            bold: true,
            fill: NAVY,
            color: 'FFFFFF',
            widthPct: 44,
            padTop: 50,
            padBottom: 50,
          }
        ),
      ],
    }),
  ];

  for (let i = 0; i < 11; i++) {
    lineupRows.push(
      new TableRow({
        cantSplit: true,
        children: [
          makeCell(String(i + 1), {
            fill: SLATE_BG,
            size: 16,
            align: AlignmentType.CENTER,
            padTop: 48,
            padBottom: 48,
          }),
          makeCell(homeStarters[i] || '', { size: 17, padTop: 48, padBottom: 48 }),
          makeCell(String(i + 1), {
            fill: SLATE_BG,
            size: 16,
            align: AlignmentType.CENTER,
            padTop: 48,
            padBottom: 48,
          }),
          makeCell(awayStarters[i] || '', { size: 17, padTop: 48, padBottom: 48 }),
        ],
      })
    );
  }

  lineupRows.push(
    new TableRow({
      cantSplit: true,
      children: [
        makeCell('SUBSTITUTES (OPTIONAL)', {
          bold: true,
          fill: GREEN_LIGHT,
          color: GREEN,
          size: 16,
          colSpan: 2,
          padTop: 48,
          padBottom: 48,
        }),
        makeCell('SUBSTITUTES (OPTIONAL)', {
          bold: true,
          fill: GREEN_LIGHT,
          color: GREEN,
          size: 16,
          colSpan: 2,
          padTop: 48,
          padBottom: 48,
        }),
      ],
    })
  );

  for (let i = 0; i < 5; i++) {
    lineupRows.push(
      new TableRow({
        cantSplit: true,
        children: [
          makeCell(`S${i + 1}`, {
            fill: SLATE_BG,
            size: 16,
            align: AlignmentType.CENTER,
            padTop: 48,
            padBottom: 48,
          }),
          makeCell(homeSubs[i] || '', { size: 17, padTop: 48, padBottom: 48 }),
          makeCell(`S${i + 1}`, {
            fill: SLATE_BG,
            size: 16,
            align: AlignmentType.CENTER,
            padTop: 48,
            padBottom: 48,
          }),
          makeCell(awaySubs[i] || '', { size: 17, padTop: 48, padBottom: 48 }),
        ],
      })
    );
  }

  const lineupTable = new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    rows: lineupRows,
  });

  // PAGE 2 — Section 3: Goal Scorers (8 rows)
  const sortedGoals = (activeFixture?.goalScorers || [])
    .slice()
    .sort((a, b) => a.minute - b.minute);
  const goalRowCount = 8;
  const goalRows: TableRow[] = [
    new TableRow({
      cantSplit: true,
      children: [
        makeCell('#', { bold: true, fill: GREEN, color: 'FFFFFF', widthPct: 6, align: AlignmentType.CENTER }),
        makeCell('Minute', { bold: true, fill: GREEN, color: 'FFFFFF', widthPct: 12, align: AlignmentType.CENTER }),
        makeCell('Player Full Name', { bold: true, fill: GREEN, color: 'FFFFFF', widthPct: 38 }),
        makeCell('Jersey #', { bold: true, fill: GREEN, color: 'FFFFFF', widthPct: 12, align: AlignmentType.CENTER }),
        makeCell('Team (Home / Away)', { bold: true, fill: GREEN, color: 'FFFFFF', widthPct: 32 }),
      ],
    }),
  ];
  for (let i = 0; i < goalRowCount; i++) {
    const g = sortedGoals[i];
    const teamName = g ? teamLookup?.(g.teamId)?.name || '' : '';
    goalRows.push(
      new TableRow({
        cantSplit: true,
        children: [
          makeCell(String(i + 1), { fill: SLATE_BG, size: 16, align: AlignmentType.CENTER, padTop: 55, padBottom: 55 }),
          makeCell(g ? `${g.minute}'` : '', { align: AlignmentType.CENTER, padTop: 55, padBottom: 55 }),
          makeCell(g ? g.playerName : '', { padTop: 55, padBottom: 55 }),
          makeCell('', { align: AlignmentType.CENTER, padTop: 55, padBottom: 55 }),
          makeCell(teamName, { padTop: 55, padBottom: 55 }),
        ],
      })
    );
  }
  const goalsTable = new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    rows: goalRows,
  });

  // PAGE 2 — Section 4: Disciplinary Cards (8 rows)
  const sortedCards = activeCards.slice().sort((a, b) => a.minute - b.minute);
  const cardRowCount = 8;
  const cardRows: TableRow[] = [
    new TableRow({
      cantSplit: true,
      children: [
        makeCell('#', { bold: true, fill: NAVY, color: 'FFFFFF', widthPct: 5, align: AlignmentType.CENTER }),
        makeCell('Min', { bold: true, fill: NAVY, color: 'FFFFFF', widthPct: 8, align: AlignmentType.CENTER }),
        makeCell('Player Full Name', { bold: true, fill: NAVY, color: 'FFFFFF', widthPct: 24 }),
        makeCell('No.', { bold: true, fill: NAVY, color: 'FFFFFF', widthPct: 8, align: AlignmentType.CENTER }),
        makeCell('Team', { bold: true, fill: NAVY, color: 'FFFFFF', widthPct: 20 }),
        makeCell('Card (Y / R)', { bold: true, fill: NAVY, color: 'FFFFFF', widthPct: 14, align: AlignmentType.CENTER }),
        makeCell('Reason / Offence', { bold: true, fill: NAVY, color: 'FFFFFF', widthPct: 21 }),
      ],
    }),
  ];
  for (let i = 0; i < cardRowCount; i++) {
    const c = sortedCards[i];
    const teamName = c ? teamLookup?.(c.teamId)?.name || '' : '';
    cardRows.push(
      new TableRow({
        cantSplit: true,
        children: [
          makeCell(String(i + 1), { fill: SLATE_BG, size: 16, align: AlignmentType.CENTER, padTop: 55, padBottom: 55 }),
          makeCell(c ? `${c.minute}'` : '', { align: AlignmentType.CENTER, padTop: 55, padBottom: 55 }),
          makeCell(c ? c.playerName : '', { padTop: 55, padBottom: 55 }),
          makeCell(c?.jerseyNumber ? `#${c.jerseyNumber}` : '', { align: AlignmentType.CENTER, padTop: 55, padBottom: 55 }),
          makeCell(teamName, { padTop: 55, padBottom: 55 }),
          makeCell(c ? c.cardType.toUpperCase() : '[ ] Y   [ ] R', {
            size: 16,
            color: c?.cardType === 'Red' ? '991B1B' : c?.cardType === 'Yellow' ? '92400E' : TEXT_MUTED,
            bold: Boolean(c),
            align: AlignmentType.CENTER,
            padTop: 55,
            padBottom: 55,
          }),
          makeCell(c?.reason || '', { size: 16, padTop: 55, padBottom: 55 }),
        ],
      })
    );
  }
  const cardsTable = new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    rows: cardRows,
  });

  // PAGE 2 — Section 5: Man of the Match (Optional)
  const motm = activeFixture?.manOfTheMatch;
  const motmTable = new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    rows: [
      new TableRow({
        cantSplit: true,
        children: [
          makeCell('Player Full Name', {
            bold: true,
            fill: AMBER_LIGHT,
            color: '92400E',
            widthPct: 45,
            borders: amberBorders,
          }),
          makeCell('Team', {
            bold: true,
            fill: AMBER_LIGHT,
            color: '92400E',
            widthPct: 38,
            borders: amberBorders,
          }),
          makeCell('Jersey #', {
            bold: true,
            fill: AMBER_LIGHT,
            color: '92400E',
            widthPct: 17,
            align: AlignmentType.CENTER,
            borders: amberBorders,
          }),
        ],
      }),
      new TableRow({
        cantSplit: true,
        children: [
          makeCell(motm?.playerName || '', {
            bold: true,
            size: 20,
            padTop: 90,
            padBottom: 90,
            borders: amberBorders,
          }),
          makeCell(motm ? teamLookup?.(motm.teamId)?.name || '' : '', {
            size: 20,
            padTop: 90,
            padBottom: 90,
            borders: amberBorders,
          }),
          makeCell(motm?.jerseyNumber ? `#${motm.jerseyNumber}` : '', {
            align: AlignmentType.CENTER,
            size: 20,
            padTop: 90,
            padBottom: 90,
            borders: amberBorders,
          }),
        ],
      }),
    ],
  });

  // PAGE 2 — Section 6: Official Signatures (Officials 3-col + Coaches 2-col cleanly attached)
  const officialsSigTable = new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    rows: [
      new TableRow({
        cantSplit: true,
        children: [
          makeCell('Fourth Referee Name & Signature', {
            bold: true,
            fill: SLATE_BG,
            widthPct: 33.3,
            padTop: 50,
            padBottom: 50,
          }),
          makeCell('Center Referee Name & Signature', {
            bold: true,
            fill: SLATE_BG,
            widthPct: 33.4,
            padTop: 50,
            padBottom: 50,
          }),
          makeCell('League Manager Verification', {
            bold: true,
            fill: SLATE_BG,
            widthPct: 33.3,
            padTop: 50,
            padBottom: 50,
          }),
        ],
      }),
      new TableRow({
        cantSplit: true,
        children: [
          makeCell('Name: ___________________\nSign: ____________________\nDate: _____ / _____ / 2027', {
            size: 16,
            padTop: 85,
            padBottom: 85,
            lineAfter: 55,
          }),
          makeCell('Name: ___________________\nSign: ____________________\nDate: _____ / _____ / 2027', {
            size: 16,
            padTop: 85,
            padBottom: 85,
            lineAfter: 55,
          }),
          makeCell('Entered in System: [ ] Yes\nSign: ____________________\nDate: _____ / _____ / 2027', {
            size: 16,
            padTop: 85,
            padBottom: 85,
            lineAfter: 55,
          }),
        ],
      }),
    ],
  });

  const coachesSigTable = new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    rows: [
      new TableRow({
        cantSplit: true,
        children: [
          makeCell('Home Coach / Captain Signature', {
            bold: true,
            fill: SLATE_BG,
            widthPct: 50,
            padTop: 50,
            padBottom: 50,
          }),
          makeCell('Away Coach / Captain Signature', {
            bold: true,
            fill: SLATE_BG,
            widthPct: 50,
            padTop: 50,
            padBottom: 50,
          }),
        ],
      }),
      new TableRow({
        cantSplit: true,
        children: [
          makeCell('Name: __________________   Sign: __________________', {
            size: 16,
            padTop: 85,
            padBottom: 85,
          }),
          makeCell('Name: __________________   Sign: __________________', {
            size: 16,
            padTop: 85,
            padBottom: 85,
          }),
        ],
      }),
    ],
  });

  const doc = new Document({
    creator: 'HargeisaScore',
    title: isBlank
      ? `Match Report Form - ${competitionName}`
      : `Match Report - ${homeTeam?.name || 'Home'} vs ${awayTeam?.name || 'Away'}`,
    description: '2-page official match activity recording form.',
    sections: [
      {
        properties: {
          page: {
            margin: { top: 440, right: 480, bottom: 440, left: 480 },
          },
        },
        footers: {
          default: new Footer({
            children: [
              new Paragraph({
                alignment: AlignmentType.CENTER,
                children: [
                  new TextRun({
                    text: '©Sigma softwares · Contact: 063-6644130',
                    size: 16,
                    color: '64748B',
                    font: 'Calibri',
                  }),
                ],
              }),
            ],
          }),
        },
        children: [
          // PAGE 1
          headerBanner,
          sectionHeader('1', 'Match Details & Final Score'),
          matchDetailsTable,
          new Paragraph({ spacing: { before: 90, after: 0 }, children: [] }),
          scoreTable,
          sectionHeader('2', 'Starting Lineups & Substitutes', 'Optional'),
          lineupTable,

          // PAGE 2 (forced clean break, guaranteed to fit on 1 page)
          sectionHeader('3', 'Goal Scorers', undefined, true),
          goalsTable,
          sectionHeader('4', 'Disciplinary Cards', 'Yellow [Y] and Red [R] cards'),
          cardsTable,
          sectionHeader('5', 'Man of the Match', 'Optional'),
          motmTable,
          sectionHeader('6', 'Official Signatures'),
          officialsSigTable,
          coachesSigTable,
        ],
      },
    ],
  });

  const blob = await Packer.toBlob(doc);
  const slug = isBlank
    ? `fourth-referee-form-${competitionName}`
    : `fourth-referee-${homeTeam?.shortCode || 'home'}-vs-${awayTeam?.shortCode || 'away'}-${fixture.date}`;
  const filename = `${slug.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}.docx`;

  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);

  return filename;
}
