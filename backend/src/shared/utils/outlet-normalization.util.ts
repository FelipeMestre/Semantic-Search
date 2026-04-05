const LEADING_PROTOCOL_REGEX = /^https?:\/\//iu;
const LEADING_WWW_REGEX = /^www\./iu;
const MULTIPLE_SPACES_REGEX = /\s+/g;
const NON_ALPHANUMERIC_REGEX = /[^a-z0-9]+/g;
const NON_ALPHANUMERIC_WITH_HYPHEN_REGEX = /[^a-z0-9]+/g;
const TRIM_HYPHENS_REGEX = /^-+|-+$/g;

function tryCreateUrl(value: string): URL | null {
  try {
    return new URL(value);
  } catch {
    try {
      return new URL(`https://${value}`);
    } catch {
      return null;
    }
  }
}

export function normalizeOutletName(
  value: string | null | undefined,
): string | null {
  if (!value) {
    return null;
  }

  const normalizedName = value
    .normalize('NFKC')
    .toLowerCase()
    .trim()
    .replace(LEADING_PROTOCOL_REGEX, '')
    .replace(LEADING_WWW_REGEX, '')
    .replace(/&/g, ' and ')
    .replace(NON_ALPHANUMERIC_REGEX, ' ')
    .replace(MULTIPLE_SPACES_REGEX, ' ')
    .trim();

  return normalizedName.length > 0 ? normalizedName : null;
}

export function normalizeOutletDomain(
  value: string | null | undefined,
): string | null {
  if (!value) {
    return null;
  }

  const url = tryCreateUrl(value.trim());
  const hostname = url?.hostname?.trim();

  if (!hostname) {
    return null;
  }

  const normalizedDomain = hostname
    .toLowerCase()
    .replace(LEADING_WWW_REGEX, '')
    .trim();

  return normalizedDomain.length > 0 ? normalizedDomain : null;
}

export function normalizeCategorySlug(
  value: string | null | undefined,
): string | null {
  if (!value) {
    return null;
  }

  const slug = value
    .normalize('NFKC')
    .toLowerCase()
    .trim()
    .replace(/&/g, ' and ')
    .replace(NON_ALPHANUMERIC_WITH_HYPHEN_REGEX, '-')
    .replace(/-+/g, '-')
    .replace(TRIM_HYPHENS_REGEX, '');

  return slug.length > 0 ? slug : null;
}

export function formatCategoryDisplayName(
  value: string | null | undefined,
): string | null {
  const slug = normalizeCategorySlug(value);

  if (!slug) {
    return null;
  }

  return slug
    .split('-')
    .map((segment) =>
      segment.length === 0
        ? segment
        : `${segment[0].toUpperCase()}${segment.slice(1)}`,
    )
    .join(' ');
}
