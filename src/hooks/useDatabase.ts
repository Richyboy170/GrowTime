import { useState, useEffect } from 'react';
import { initDatabase } from '../db';

export function useDatabase(): { isReady: boolean; error: string | null } {
  const [isReady, setIsReady] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;

    async function init() {
      try {
        await initDatabase();
        if (mounted) {
          setIsReady(true);
        }
      } catch (err) {
        console.error('Database initialization failed:', err);
        if (mounted) {
          setError(err instanceof Error ? err.message : 'Unknown database error');
        }
      }
    }

    init();

    return () => {
      mounted = false;
    };
  }, []);

  return { isReady, error };
}
