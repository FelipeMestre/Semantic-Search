import type { Geography } from "./types";

const geographyLabels: Record<Geography, string> = {
  "us-only": "US",
  "us-eu-uk": "US / UK",
  global: "Global",
};

const geographyCountryCodes: Partial<Record<Geography, readonly string[]>> = {
  "us-only": ["US"],
  "us-eu-uk": ["US", "GB", "UK"],
};

const regionNames = new Intl.DisplayNames(["en"], {
  type: "region",
});

export function formatGeography(geography: Geography) {
  return geographyLabels[geography];
}

export function matchesGeographySelection(
  countryCode: string | null | undefined,
  geographies: Geography[],
) {
  if (geographies.length === 0) {
    return true;
  }

  if (geographies.includes("global")) {
    return true;
  }

  if (!countryCode) {
    return false;
  }

  return geographies.some((selection) => {
    const codes = geographyCountryCodes[selection];
    return codes ? (codes as readonly string[]).includes(countryCode) : false;
  });
}

export function formatCountryCode(countryCode: string | null | undefined) {
  if (!countryCode) {
    return "Country unavailable";
  }

  return regionNames.of(countryCode) ?? countryCode;
}
