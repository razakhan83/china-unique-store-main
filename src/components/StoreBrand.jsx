import StoreLogo from '@/components/StoreLogo';
import { getStoreSettings } from '@/features/settings/settings-queries';

/** The store's logo, as set in the admin settings. */
export async function StoreBrandLogo(props) {
  const settings = await getStoreSettings();

  return (
    <StoreLogo
      storeName={settings.storeName}
      lightLogoUrl={settings.lightLogoUrl}
      darkLogoUrl={settings.darkLogoUrl}
      logoScalePercent={settings.logoScalePercent}
      {...props}
    />
  );
}

export async function StoreBrandName({ fallback }) {
  const settings = await getStoreSettings();
  return settings.storeName || fallback;
}
