import { createClient, type PostgrestError } from '@supabase/supabase-js';
import { CONFIG } from './config';

export const supabase = createClient(CONFIG.SUPABASE_URL, CONFIG.SUPABASE_ANON_KEY);

const withTimeout = async <T>(task: () => PromiseLike<T>, timeoutMs = 8000): Promise<T> => {
  let timeoutId: ReturnType<typeof setTimeout> | undefined;
  const timeoutPromise = new Promise<never>((_, reject) => {
    timeoutId = setTimeout(() => {
      reject(new Error('La requête Supabase a expiré. Vérifiez votre connexion internet.'));
    }, timeoutMs);
  });

  try {
    const resultPromise = Promise.resolve(task());
    return await Promise.race([resultPromise, timeoutPromise]);
  } finally {
    if (timeoutId) {
      clearTimeout(timeoutId);
    }
  }
};

const throwOnError = (error: PostgrestError | null, fallback: string) => {
  if (error) {
    throw new Error(error.message || fallback);
  }
};

export interface Trip {
  id: string;
  name: string;
  group_id: string;
  created_by: string;
  created_at: string;
  currency: string;
  is_premium: boolean;
}

export interface Member {
  id: string;
  trip_id: string;
  user_id: string;
  display_name: string;
  avatar_url?: string;
}

export interface Expense {
  id: string;
  trip_id: string;
  paid_by: string;
  amount: number;
  description: string;
  category?: string;
  created_at: string;
}

export interface Split {
  id: string;
  expense_id: string;
  user_id: string;
  amount: number;
}

// Fonctions utilitaires pour Supabase
export const tripService = {
  async getTrip(tripId: string) {
    const { data, error } = await withTimeout(
      () =>
        supabase
          .from('trips')
          .select('*')
          .eq('id', tripId)
          .maybeSingle(),
    );
    throwOnError(error, 'Impossible de récupérer le voyage.');
    if (!data) {
      throw new Error('Voyage introuvable ou supprimé.');
    }
    return data as Trip;
  },

  async findTripByGroup(groupId: string) {
    const { data, error } = await withTimeout(
      () =>
        supabase
          .from('trips')
          .select('*')
          .eq('group_id', groupId)
          .order('created_at', { ascending: true })
          .limit(1)
          .maybeSingle(),
    );
    throwOnError(error, 'Impossible de rechercher le voyage.');
    return (data as Trip) ?? null;
  },

  async createTrip(trip: Partial<Trip>) {
    const { data, error } = await withTimeout(
      () =>
        supabase
          .from('trips')
          .insert(trip)
          .select()
          .single(),
    );
    throwOnError(error, 'Impossible de créer le voyage.');
    return data as Trip;
  },

  async getExpenses(tripId: string) {
    const { data, error } = await withTimeout(
      () =>
        supabase
          .from('expenses')
          .select('*')
          .eq('trip_id', tripId)
          .order('created_at', { ascending: false }),
    );
    throwOnError(error, 'Impossible de récupérer les dépenses.');
    return (data ?? []) as Expense[];
  },

  async createExpense(expense: Partial<Expense>) {
    const { data, error } = await withTimeout(
      () =>
        supabase
          .from('expenses')
          .insert(expense)
          .select()
          .single(),
    );
    throwOnError(error, 'Impossible de créer la dépense.');
    return data as Expense;
  },

  async getMembers(tripId: string) {
    const { data, error } = await withTimeout(
      () =>
        supabase
          .from('members')
          .select('*')
          .eq('trip_id', tripId)
          .order('created_at', { ascending: true }),
    );
    throwOnError(error, 'Impossible de récupérer les membres.');
    return (data ?? []) as Member[];
  },

  async addMember(member: Partial<Member>) {
    const { data, error } = await withTimeout(
      () =>
        supabase
          .from('members')
          .insert(member)
          .select()
          .single(),
    );
    throwOnError(error, 'Impossible d’ajouter le membre.');
    return data as Member;
  },
};
