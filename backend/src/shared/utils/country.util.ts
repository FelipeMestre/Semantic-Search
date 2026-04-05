const countryDisplayNames = new Intl.DisplayNames(['en'], {
  type: 'region',
});

export function normalizeCountryCode(
  value: string | null | undefined,
): string | null {
  if (!value) {
    return null;
  }

  const normalizedCode = value.trim().toUpperCase();

  return /^[A-Z]{2}$/.test(normalizedCode) ? normalizedCode : null;
}

export function resolveCountryName(code: string): string {
  return countryDisplayNames.of(code) ?? code;
}
