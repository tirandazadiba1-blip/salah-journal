export type TajweedRuleFamily =
  | 'ghunnah'
  | 'ikhfa'
  | 'idgham'
  | 'iqlab'
  | 'qalqalah'
  | 'madd'
  | 'silent';

export interface TajweedRuleInfo {
  family: TajweedRuleFamily;
  label: string;
  arabicLabel: string;
  cssClass: string;
  swatchColor: string;
  patternLabel: string;
  summary: string;
}

export const TAJWEED_RULES_LEGEND: Record<TajweedRuleFamily, TajweedRuleInfo> = {
  ghunnah: {
    family: 'ghunnah',
    label: 'Ghunnah',
    arabicLabel: 'غُنَّة',
    cssClass: 'tajweed-ghunnah',
    swatchColor: '#b45309',
    patternLabel: 'Wavy underline',
    summary: 'Nasalized resonance held for approximately 2 counts on Noon or Meem Mushaddadah.',
  },
  ikhfa: {
    family: 'ikhfa',
    label: 'Ikhfa',
    arabicLabel: 'إِخْفَاء',
    cssClass: 'tajweed-ikhfa',
    swatchColor: '#0e7490',
    patternLabel: 'Dashed underline',
    summary: 'Concealing Noon Sakinah, Tanween, or Meem Sakinah softly with light nasalization.',
  },
  idgham: {
    family: 'idgham',
    label: 'Idgham',
    arabicLabel: 'إِدْغَام',
    cssClass: 'tajweed-idgham',
    swatchColor: '#15803d',
    patternLabel: 'Dotted underline',
    summary: 'Merging a quiescent letter smoothly into the following letter (with or without Ghunnah).',
  },
  iqlab: {
    family: 'iqlab',
    label: 'Iqlab',
    arabicLabel: 'إِقْلَاب',
    cssClass: 'tajweed-iqlab',
    swatchColor: '#7e22ce',
    patternLabel: 'Double underline',
    summary: 'Converting Noon Sakinah or Tanween into a light Meem sound before the letter Ba (ب).',
  },
  qalqalah: {
    family: 'qalqalah',
    label: 'Qalqalah',
    arabicLabel: 'قَلْقَلَة',
    cssClass: 'tajweed-qalqalah',
    swatchColor: '#1d4ed8',
    patternLabel: 'Solid bottom border',
    summary: 'Gentle echoing bounce on quiescent Qalqalah letters (ق ط ب ج د).',
  },
  madd: {
    family: 'madd',
    label: 'Madd',
    arabicLabel: 'مَدّ',
    cssClass: 'tajweed-madd',
    swatchColor: '#be123c',
    patternLabel: 'Overline bar',
    summary: 'Elongation of vowel sound according to the verified Madd category (2, 4–5, or 6 counts).',
  },
  silent: {
    family: 'silent',
    label: 'Silent / Connecting',
    arabicLabel: 'حَرْف صَامِت / وَصْل',
    cssClass: 'tajweed-silent',
    swatchColor: '#6b7280',
    patternLabel: 'Muted glyph',
    summary: 'Silent letters, Hamzat al-Wasl, or Solar Lam that merge silently in continuous recitation.',
  },
};

const RAW_CLASS_TO_FAMILY: Record<string, { family: TajweedRuleFamily; detail: string }> = {
  ghunnah: { family: 'ghunnah', detail: 'Ghunnah (2-count nasalization)' },
  ikhafa: { family: 'ikhfa', detail: 'Ikhfa Haqiqi (concealing Noon Sakinah / Tanween)' },
  ikhafa_shafawi: { family: 'ikhfa', detail: 'Ikhfa Shafawi (concealing Meem Sakinah before Ba)' },
  idgham_ghunnah: { family: 'idgham', detail: 'Idgham with Ghunnah (merging with 2-count nasalization)' },
  idgham_wo_ghunnah: { family: 'idgham', detail: 'Idgham without Ghunnah (complete merging before Lam/Ra)' },
  idgham_shafawi: { family: 'idgham', detail: 'Idgham Shafawi (merging Meem Sakinah into Meem)' },
  idgham_mutajanisayn: { family: 'idgham', detail: 'Idgham Mutajanisayn (homorganic letter merging)' },
  idgham_mutaqaribayn: { family: 'idgham', detail: 'Idgham Mutaqaribayn (adjacent articulation merging)' },
  iqlab: { family: 'iqlab', detail: 'Iqlab (converting Noon Sakinah/Tanween into Meem before Ba)' },
  qalaqah: { family: 'qalqalah', detail: 'Qalqalah (gentle echoing bounce on quiescent ق ط ب ج د)' },
  qalqalah: { family: 'qalqalah', detail: 'Qalqalah (gentle echoing bounce on quiescent ق ط ب ج د)' },
  madda_normal: { family: 'madd', detail: 'Madd Tabi‘i (Natural elongation — 2 counts)' },
  madda_permissible: { family: 'madd', detail: 'Madd Ja’iz / ‘Arid lis-Sukun (Permissible elongation — 2, 4, or 6 counts)' },
  madda_obligatory: { family: 'madd', detail: 'Madd Wajib (Obligatory elongation — 4 to 5 counts)' },
  madda_obligatory_mottasel: { family: 'madd', detail: 'Madd Wajib Muttasil (Connected obligatory elongation — 4 to 5 counts)' },
  madda_obligatory_monfasel: { family: 'madd', detail: 'Madd Ja’iz Munfasil (Separated elongation — 4 to 5 counts)' },
  madda_necessary: { family: 'madd', detail: 'Madd Lazim (Necessary elongation — 6 counts)' },
  ham_wasl: { family: 'silent', detail: 'Hamzat al-Wasl (elided when continuing from the previous word)' },
  laam_shamsiyah: { family: 'silent', detail: 'Lam Shamsiyyah (assimilated solar Lam)' },
  slnt: { family: 'silent', detail: 'Silent letter (written in Uthmani orthography, not pronounced)' },
};

export interface TajweedSpan {
  text: string;
  ruleFamily: TajweedRuleFamily | null;
  rawClass: string | null;
  ruleDetail: string | null;
}

/**
 * Parses verified Quran.com Uthmani Tajweed markup (`<rule class=...>...</rule>` or
 * `<tajweed class=...>...</tajweed>`) into pure text spans without altering, stripping,
 * or rewriting a single Arabic character or diacritic.
 */
export function parseTajweedMarkup(markup: string): TajweedSpan[] {
  if (!markup) return [];
  const spans: TajweedSpan[] = [];
  const tagRegex = /<(?:rule|tajweed|span)\s+class=["']?([a-zA-Z0-9_-]+)["']?\s*>([\s\S]*?)<\/(?:rule|tajweed|span)>/gi;

  let lastIndex = 0;
  let match: RegExpExecArray | null;
  while ((match = tagRegex.exec(markup)) !== null) {
    if (match.index > lastIndex) {
      const plain = markup.slice(lastIndex, match.index);
      if (plain) {
        spans.push({ text: plain, ruleFamily: null, rawClass: null, ruleDetail: null });
      }
    }
    const rawClass = match[1] ?? '';
    const innerText = match[2] ?? '';
    // Skip trailing end-of-ayah markers if present in verse-level strings
    if (rawClass === 'end') {
      lastIndex = tagRegex.lastIndex;
      continue;
    }
    const mapped = RAW_CLASS_TO_FAMILY[rawClass] ?? null;
    spans.push({
      text: innerText,
      ruleFamily: mapped?.family ?? null,
      rawClass: mapped ? rawClass : null,
      ruleDetail: mapped?.detail ?? null,
    });
    lastIndex = tagRegex.lastIndex;
  }

  if (lastIndex < markup.length) {
    const tail = markup.slice(lastIndex);
    if (tail) {
      spans.push({ text: tail, ruleFamily: null, rawClass: null, ruleDetail: null });
    }
  }

  return spans;
}

/**
 * Extracts raw plain Arabic text from parsed Tajweed spans (used to verify zero text mutation).
 */
export function stripTajweedMarkupToText(markup: string): string {
  return parseTajweedMarkup(markup)
    .map((s) => s.text)
    .join('');
}
