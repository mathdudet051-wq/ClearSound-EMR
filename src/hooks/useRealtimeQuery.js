import { db } from "@/api/base44Client";

import { useEffect } from 'react';
import { useQueryClient } from '@tanstack/react-query';

/**
 * Subscribes to real-time updates for an entity and invalidates react-query cache on changes.
 * @param {string} entityName - e.g. 'Patient', 'Appointment'
 * @param {string|string[]} queryKey - query key(s) to invalidate on change
 */
export function useRealtimeQuery(entityName, queryKey) {
  const queryClient = useQueryClient();

  useEffect(() => {
    if (!entityName || !db.entities[entityName]) return;

    const keys = Array.isArray(queryKey) ? queryKey : [queryKey];

    const unsubscribe = db.entities[entityName].subscribe(() => {
      keys.forEach(key => {
        queryClient.invalidateQueries({ queryKey: Array.isArray(key) ? key : [key] });
      });
    });

    return unsubscribe;
  }, [entityName, queryClient]);
}