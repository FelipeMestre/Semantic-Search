import type { Geography } from "./types";

const geographyAliasMap = {
  us: "us",
  "us-only": "us",
  "us/uk": "us/uk",
  "us-eu-uk": "us/uk",
  global: "global",
} as const satisfies Record<Geography, "us" | "us/uk" | "global">;

const geographyLabels = {
  us: "US",
  "us/uk": "US / UK",
  global: "Global",
} as const;

const geographyCountryCodes = {
  us: ["US"],
  "us/uk": ["US", "GB", "UK"],
} as const;

const regionNames = new Intl.DisplayNames(["en"], {
  type: "region",
});

export function normalizeGeography(geography: Geography) {
  return geographyAliasMap[geography];
}

export function formatGeography(geography: Geography) {
  return geographyLabels[normalizeGeography(geography)];
}

export function matchesGeographySelection(
  countryCode: string | null | undefined,
  geographies: Geography[],
) {
  if (geographies.length === 0) {
    return true;
  }

  const normalizedSelections = Array.from(
    new Set(geographies.map(normalizeGeography)),
  );

  if (normalizedSelections.includes("global")) {
    return true;
  }

  if (!countryCode) {
    return false;
  }

  return normalizedSelections.some((selection) =>
    selection === "global"
      ? true
      : (geographyCountryCodes[selection] as readonly string[]).includes(
          countryCode,
        ),
  );
}

export function formatCountryCode(countryCode: string | null | undefined) {
  if (!countryCode) {
    return "Country unavailable";
  }

  return regionNames.of(countryCode) ?? countryCode;
}
