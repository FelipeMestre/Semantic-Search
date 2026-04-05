const COMBINING_MARKS_REGEX = /[\u0300-\u036f]/g;
const NON_ALPHANUMERIC_REGEX = /[^a-z0-9]+/g;
const MULTIPLE_SPACES_REGEX = /\s+/g;

export function normalizeText(value: string): string {
  return value
    .normalize('NFD')
    .replace(COMBINING_MARKS_REGEX, '')
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(NON_ALPHANUMERIC_REGEX, ' ')
    .trim()
    .replace(MULTIPLE_SPACES_REGEX, ' ');
}

export function normalizeOptionalText(value?: string | null): string {
  return value ? normalizeText(value) : '';
}

export function splitCommaSeparatedList(value?: string): string[] {
  if (!value) {
    return [];
  }

  return Array.from(
    new Set(
      value
        .split(/[,\n;]+/)
        .map((item) => normalizeText(item))
        .filter((item) => item.length > 0),
    ),
  );
}
