import type { OverviewMetrics } from './metrics';

export interface SummaryInput {
  simDay: string;
  clock: string;
  metrics: OverviewMetrics;
  activeRunway: string | null;
  redZones: number;
}

export function summaryRows(input: SummaryInput): Array<[string, string]> {
  const m = input.metrics;
  return [
    ['Day', input.simDay],
    ['Clock (IST)', input.clock],
    ['Flights today', String(m.flightsToday)],
    ['Movements this hour', String(m.movementsPerHour)],
    ['On-time %', String(m.onTimePct)],
    ['Passengers in terminals', String(m.paxNow)],
    ['Avg security wait (min)', String(m.avgSecurityWaitMin)],
    ['Bags processed', String(m.bagsProcessed)],
    ['Open alerts', String(m.openAlerts)],
    ['Red zones', String(input.redZones)],
    ['Active runway', input.activeRunway ?? '—'],
  ];
}

export function summaryToCsv(input: SummaryInput): string {
  const lines = ['metric,value'];
  for (const [k, v] of summaryRows(input)) {
    lines.push(`${csvCell(k)},${csvCell(v)}`);
  }
  return lines.join('\n');
}

function csvCell(value: string): string {
  if (/[",\n]/.test(value)) return `"${value.replace(/"/g, '""')}"`;
  return value;
}

function pdfEscape(text: string): string {
  return text.replace(/[^\x20-\x7E]/g, '?').replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)');
}

/** One-page Helvetica PDF. No extra dependency. */
export function summaryToPdf(input: SummaryInput): Uint8Array {
  const lines = [
    'Chennai Airport (MAA) — daily summary',
    ...summaryRows(input).map(([k, v]) => `${k}: ${v}`),
  ];
  const commands = ['BT', '/F1 12 Tf', '48 740 Td', '16 TL'];
  for (const line of lines) {
    commands.push(`(${pdfEscape(line)}) Tj`, 'T*');
  }
  commands.push('ET');
  const stream = commands.join('\n');
  const objects = [
    '1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj\n',
    '2 0 obj << /Type /Pages /Count 1 /Kids [3 0 R] >> endobj\n',
    `3 0 obj << /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >> endobj\n`,
    `4 0 obj << /Length ${stream.length} >> stream\n${stream}\nendstream\nendobj\n`,
    '5 0 obj << /Type /Font /Subtype /Type1 /BaseFont /Helvetica >> endobj\n',
  ];
  let body = '%PDF-1.4\n';
  const offsets: number[] = [0];
  for (const obj of objects) {
    offsets.push(body.length);
    body += obj;
  }
  const xrefAt = body.length;
  let xref = `xref\n0 ${offsets.length}\n`;
  xref += '0000000000 65535 f \n';
  for (let i = 1; i < offsets.length; i++) {
    xref += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
  }
  const trailer = `trailer << /Size ${offsets.length} /Root 1 0 R >>\nstartxref\n${xrefAt}\n%%EOF`;
  return new TextEncoder().encode(body + xref + trailer);
}

export function downloadText(filename: string, contents: string, mime: string): void {
  const blob = new Blob([contents], { type: mime });
  triggerDownload(filename, blob);
}

export function downloadBytes(filename: string, bytes: Uint8Array, mime: string): void {
  const blob = new Blob([bytes], { type: mime });
  triggerDownload(filename, blob);
}

function triggerDownload(filename: string, blob: Blob): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
