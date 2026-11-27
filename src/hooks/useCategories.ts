import { useEffect, useState } from 'react';
import { fetchCategories } from '../services/needsService';
import { isSupabaseConfigured } from '../services/supabase';
import type { Category } from '../types';

interface CategoriesState {
  categories: Category[];
  loading: boolean;
  error: boolean;
}

/** Loads the active categories from Supabase once when the component mounts. */
export function useCategories(): CategoriesState {
  const [state, setState] = useState<CategoriesState>({ categories: [], loading: isSupabaseConfigured, error: false });

  useEffect(() => {
    if (!isSupabaseConfigured) return;
    let active = true;
    fetchCategories()
      .then((categories) => active && setState({ categories, loading: false, error: false }))
      .catch((err: unknown) => {
        console.error('[Community Pulse] Failed to load categories:', err);
        if (active) setState({ categories: [], loading: false, error: true });
      });
    return () => {
      active = false;
    };
  }, []);

  return state;
}
