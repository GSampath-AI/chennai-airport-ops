export function levelColor(level: 'green' | 'amber' | 'red'): string {
  if (level === 'red') return '#f07178';
  if (level === 'amber') return '#f0b429';
  return '#3ecf8e';
}
