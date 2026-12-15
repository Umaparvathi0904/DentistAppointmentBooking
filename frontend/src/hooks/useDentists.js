import { useCallback, useEffect, useState } from 'react';
import { extractApiError, fetchDentists } from '../services/api';

export function useDentists() {
  const [dentists, setDentists] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const loadDentists = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchDentists();
      setDentists(data.dentists || []);
    } catch (err) {
      setError(extractApiError(err, 'Unable to load clinic dentists.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDentists();
  }, [loadDentists]);

  return { dentists, loading, error, reload: loadDentists };
}
