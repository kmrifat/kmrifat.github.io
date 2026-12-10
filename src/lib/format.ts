const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** "Sep 2018" from an ISO date. */
export function monthYear(iso: string | null | undefined): string {
  if (!iso) return '';
  const [y, m] = iso.split('-').map(Number);
  return y && m ? `${MONTHS[m - 1]} ${y}` : '';
}

export function year(iso: string | null | undefined): string {
  return iso ? iso.slice(0, 4) : '';
}

/** "2018 — 2020", "2017 — now", or the label when there is one; '' without dates. */
export function yearRange(start: string | null, end: string | null, label = ''): string {
  if (label) return label;
  if (!start && !end) return '';
  const a = year(start) || '—';
  const b = end ? year(end) : 'now';
  return a === b ? a : `${a} — ${b}`;
}

/** "Sep 2018 — Apr 2020" / "Jul 2017 — now". */
export function monthRange(start: string | null, end: string | null, label = ''): string {
  if (label) return label;
  if (!start && !end) return '';
  return `${monthYear(start) || '—'} — ${end ? monthYear(end) : 'now'}`;
}

/**
 * A headline with `*emphasis*` split into parts, so the emphasised words can
 * wear the accent colour: "teams *actually ship*" → [{text:'teams '}, {text:'actually ship', em:true}].
 */
export function emphasis(text: string): Array<{ text: string; em: boolean }> {
  return text
    .split(/(\*[^*]+\*)/)
    .filter(Boolean)
    .map((part) =>
      /^\*[^*]+\*$/.test(part) ? { text: part.slice(1, -1), em: true } : { text: part, em: false },
    );
}

export const plain = (text: string) => text.replace(/\*/g, '');
