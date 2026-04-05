export interface MediaOutletMetadataServiceContract {
  loadOutletTypesMap(
    mediaOutletIds: string[],
  ): Promise<Map<string, string[]>>;

  loadTopicsMap(
    mediaOutletIds: string[],
  ): Promise<Map<string, string[]>>;
}
