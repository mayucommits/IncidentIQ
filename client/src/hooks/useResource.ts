import { useEffect, useState } from 'react';
import { api, errorMessage } from '../services/api';

export function useResource<T>(url: string | null) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(!!url);
  const [revision, setRevision] = useState(0);
  useEffect(() => {
    if (!url) {
      setLoading(false);
      return;
    }
    const controller = new AbortController();
    setLoading(true);
    setError('');
    setData(null);
    api
      .get(url, { signal: controller.signal })
      .then((response) => {
        if (!controller.signal.aborted) setData(response.data.data);
      })
      .catch((error) => {
        if (!controller.signal.aborted) setError(errorMessage(error));
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [url, revision]);
  return { data, error, loading, reload: () => setRevision((value) => value + 1), setData };
}
