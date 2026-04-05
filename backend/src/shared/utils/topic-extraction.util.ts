import { normalizeText } from './text-normalization.util';

const TOPIC_KEYWORDS = {
  automation: ['automation', 'automate', 'automated'],
  battery: ['battery', 'batteries', 'lithium'],
  climate: ['climate', 'decarbonization', 'decarbonisation', 'emissions'],
  energy: ['energy', 'power', 'grid', 'storage'],
  ev: ['ev', 'electric vehicle', 'electric vehicles'],
  fundraising: [
    'seed',
    'series a',
    'series b',
    'funding',
    'fundraise',
    'raised',
  ],
  hospitality: ['hospitality', 'foodservice', 'quick serve', 'quick-serve'],
  labor: ['labor', 'labour', 'staffing', 'workforce'],
  materials: ['materials', 'mining', 'minerals', 'extraction'],
  mobility: ['mobility', 'transportation', 'transport'],
  operations: ['operations', 'throughput', 'efficiency', 'roi'],
  restaurant: ['restaurant', 'kitchen', 'qsr', 'quick serve', 'quick-serve'],
  robotics: ['robot', 'robots', 'robotic', 'robotics'],
  supplyChain: ['supply chain', 'supply-chain', 'logistics'],
  ventureCapital: ['investor', 'investors', 'venture capital', 'vc'],
} as const;

function containsNormalizedPhrase(
  normalizedHaystack: string,
  normalizedNeedle: string,
): boolean {
  return ` ${normalizedHaystack} `.includes(` ${normalizedNeedle} `);
}

export function extractTopicsFromText(
  values: Array<string | null | undefined>,
): string[] {
  const normalizedText = normalizeText(values.filter(Boolean).join(' '));

  if (normalizedText.length === 0) {
    return [];
  }

  return Object.entries(TOPIC_KEYWORDS)
    .filter(([, keywords]) =>
      keywords.some((keyword) =>
        containsNormalizedPhrase(normalizedText, normalizeText(keyword)),
      ),
    )
    .map(([topic]) => topic);
}
