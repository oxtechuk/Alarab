import { useCallback, useEffect, useRef, useState, type DependencyList } from 'react';
import { useI18n } from '@/i18n/I18nProvider';

/**
 * Loads data from the services, with loading/error state.
 * - The current language is part of the dependencies: the API returns translated text, so switching language reloads.
 * - `loading` is true only while there is nothing to show yet; a language reload keeps the previous data on screen
 *   (`refreshing` tells you a reload is in progress), so skeletons never flash over real content.
 */
export function useAsync<T>(fn: () => Promise<T>, deps: DependencyList = []) {
  const { lang } = useI18n();
  const [data, setData] = useState<T | undefined>(undefined);
  const [pending, setPending] = useState(true);
  const [error, setError] = useState<unknown>(null);
  const callId = useRef(0);

  const run = useCallback(() => {
    const id = ++callId.current;
    setPending(true);
    setError(null);
    fn()
      .then((d) => id === callId.current && setData(d))
      .catch((e) => id === callId.current && setError(e))
      .finally(() => id === callId.current && setPending(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, lang]);

  // New inputs (another slug, other filters) → drop the old result so it is never shown for the wrong item.
  // A language switch alone keeps it until the translated data arrives.
  useEffect(() => {
    setData(undefined);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);

  useEffect(() => {
    run();
  }, [run]);

  return { data, loading: pending && data === undefined, refreshing: pending, error, reload: run };
}
