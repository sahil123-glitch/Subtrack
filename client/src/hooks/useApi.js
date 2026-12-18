import { useCallback, useEffect, useState } from 'react';

/**
 * Runs `fetcher` when `deps` change and tracks { data, error, loading }.
 * `reload()` runs it again (after a create/delete, or from a "Try again" button).
 * Responses that arrive after the inputs changed are ignored, so a slow old request
 * can't overwrite newer results.
 */
export function useApi(fetcher, deps) {
  const [state, setState] = useState({ data: null, error: null, loading: true });
  const [reloadCount, setReloadCount] = useState(0);

  useEffect(() => {
    let current = true;
    setState((previous) => ({ ...previous, loading: true, error: null }));

    fetcher()
      .then((data) => {
        if (current) setState({ data, error: null, loading: false });
      })
      .catch((error) => {
        if (current) setState((previous) => ({ ...previous, error, loading: false }));
      });

    return () => {
      current = false;
    };
    // `fetcher` is a new function every render; callers list what it depends on in `deps`.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, reloadCount]);

  const reload = useCallback(() => setReloadCount((count) => count + 1), []);

  return { ...state, reload };
}
