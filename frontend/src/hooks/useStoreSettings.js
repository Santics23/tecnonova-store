import { getStoreSettings } from '../api/settingsService.js';
import { useFetch } from './useFetch.js';

export function useStoreSettings() {
  const { data: settings, loading, error, reload } = useFetch(() => getStoreSettings(), []);
  return { settings, loading, error, reload };
}
