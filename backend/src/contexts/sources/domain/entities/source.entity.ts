import type { SourceProviderName } from '../../sources.constants';

export class Source {
  constructor(
    public readonly provider: SourceProviderName,
    public readonly providerSourceId: string,
    public readonly name: string,
    public readonly description: string | null,
    public readonly url: string,
    public readonly category: string,
    public readonly language: string,
    public readonly countryCode: string,
  ) {}
}
