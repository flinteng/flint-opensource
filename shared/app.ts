export interface IBuildInfo {
  latestBuildTimestamp?: number;
  latestBuildHash?: string;
  forceRefreshExpiry?: number;
  forceRefreshExpiryOverride?: number;
}
