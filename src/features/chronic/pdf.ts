// Doctor report as a PDF (Dec 8, 2026). Loaded only when someone taps Save PDF.
import type { reportLines } from './chronic';

export async function reportPdf(r: ReturnType<typeof reportLines>): Promise<Blob> {
  const { jsPDF } = await import('jspdf');
  const doc = new jsPDF({ unit: 'pt', format: 'letter' });
  const left = 54;
  const width = 612 - left * 2;
  let y = 64;
  const line = (text: string, size: number, bold = false, gap = 4) => {
    doc.setFont('helvetica', bold ? 'bold' : 'normal');
    doc.setFontSize(size);
    for (const l of doc.splitTextToSize(text, width) as string[]) {
      if (y > 740) {
        doc.addPage();
        y = 64;
      }
      doc.text(l, left, y);
      y += size * 1.35;
    }
    y += gap;
  };
  line(r.title, 20, true, 2);
  line(r.sub, 10, false, 14);
  for (const s of r.sections) {
    line(s.head, 14, true, 2);
    for (const l of s.lines) line(l, 11, false, 2);
    y += 10;
  }
  line('Self-reported in the Body By Devin app. Not a medical record.', 9, false, 0);
  return doc.output('blob');
}
