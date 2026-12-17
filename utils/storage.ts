import { storage } from 'wxt/utils/storage';

export interface FeatureToggles {
  replaceOnClick: boolean;
}

export const defaultToggles: FeatureToggles = {
  replaceOnClick: true,
};

export const features = storage.defineItem<FeatureToggles>('sync:features', {
  fallback: defaultToggles,
});
