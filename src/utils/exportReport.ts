import { localDateTime } from '@/domain/dates';
import type { Report } from '@/domain/reports';

// The export libraries are large, so they load only when someone exports.

const fileName = (report: Report, scope: string, extension: string) =>
  `${['hargeisascore', scope, report.title].join('-').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/-+$/, '')}.${extension}`;

export async function downloadExcel(report: Report, scope: string): Promise<string> {
  const { default: writeExcelFile } = await import('write-excel-file/browser');
  const name = fileName(report, scope, 'xlsx');
  const widths = report.columns.map((c, i) =>
    Math.min(45, Math.max(c.label.length, ...report.rows.map((row) => String(row[i]).length)) + 3)
  );
  await writeExcelFile(
    [
      report.columns.map((c) => ({ value: c.label, fontWeight: 'bold' as const })),
      // Text cells are written as text, so a name starting with "=" can never run as a formula.
      ...report.rows.map((row) => row.map((value) => (typeof value === 'number' ? { value, type: Number } : { value, type: String }))),
    ],
    { columns: widths.map((width) => ({ width })), stickyRowsCount: 1, sheet: report.title.slice(0, 31) }
  ).toFile(name);
  return name;
}

export async function downloadPdf(report: Report, scope: string): Promise<string> {
  const [{ jsPDF }, { default: autoTable }] = await Promise.all([import('jspdf'), import('jspdf-autotable')]);
  const pdf = new jsPDF({ orientation: report.columns.length > 6 ? 'landscape' : 'portrait' });
  pdf.setFontSize(15).text(`HargeisaScore: ${report.title}`, 14, 16);
  pdf.setFontSize(9).setTextColor(90).text(`${scope} · ${localDateTime(new Date())} (Hargeisa time)`, 14, 22);
  autoTable(pdf, {
    startY: 27,
    head: [report.columns.map((c) => ({ content: c.label, styles: { halign: c.numeric ? ('right' as const) : ('left' as const) } }))],
    body: report.rows.length ? report.rows : [[{ content: 'No records', colSpan: report.columns.length }]],
    styles: { fontSize: 8 },
    headStyles: { fillColor: [11, 25, 44] },
    columnStyles: Object.fromEntries(report.columns.flatMap((c, i) => (c.numeric ? [[i, { halign: 'right' as const }]] : []))),
    didDrawPage: ({ pageNumber }) => {
      const { width, height } = pdf.internal.pageSize;
      pdf.setFontSize(8).text(`Page ${pageNumber}`, width - 14, height - 8, { align: 'right' });
    },
  });
  const name = fileName(report, scope, 'pdf');
  pdf.save(name);
  return name;
}
