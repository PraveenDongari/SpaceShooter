declare global {
  interface Window {
    adsbygoogle?: unknown[];
    adBreak?: (config: {
      type: 'start' | 'pause' | 'next' | 'browse' | 'reward';
      name?: string;
      beforeAd?: () => void;
      afterAd?: () => void;
      beforeReward?: (showAdFn: () => void) => void;
      adDismissed?: () => void;
      adViewed?: () => void;
      adBreakDone?: (placementInfo: { breakStatus: string }) => void;
    }) => void;
    adConfig?: (config: {
      preloadAdBreaks?: 'on' | 'auto';
      sound?: 'on' | 'off';
    }) => void;
  }
}

export type AdSlotPosition = 'top' | 'bottom';

export const adService = {
  /**
   * Google H5 Games Ads SDK is only active when the site/account is approved
   * and the AdSense/H5 script is loaded on the page. Never simulates fake ads.
   */
  isH5AdsAvailable(): boolean {
    return typeof window !== 'undefined' && typeof window.adBreak === 'function';
  },

  configureH5Ads(muted: boolean): void {
    if (typeof window !== 'undefined' && typeof window.adConfig === 'function') {
      window.adConfig({
        preloadAdBreaks: 'on',
        sound: muted ? 'off' : 'on',
      });
    }
  },

  /**
   * Requests a real Google H5 Games rewarded ad break for player respawn.
   * Resolves to true ONLY if a real rewarded ad was viewed via Google H5 Ads.
   */
  requestRewardedRespawn(onBeforeAd?: () => void, onAfterAd?: () => void): Promise<boolean> {
    return new Promise((resolve) => {
      if (!this.isH5AdsAvailable() || !window.adBreak) {
        resolve(false);
        return;
      }

      let rewarded = false;
      try {
        window.adBreak({
          type: 'reward',
          name: 'respawn_extra_life',
          beforeAd: () => {
            onBeforeAd?.();
          },
          afterAd: () => {
            onAfterAd?.();
          },
          beforeReward: (showAdFn) => {
            showAdFn();
          },
          adViewed: () => {
            rewarded = true;
          },
          adDismissed: () => {
            rewarded = false;
          },
          adBreakDone: () => {
            resolve(rewarded);
          },
        });
      } catch {
        resolve(false);
      }
    });
  },
};
