import { useCallback, useEffect, useState } from 'react';
import { tripService } from '../lib/supabase';
import type { Expense, Member } from '../lib/supabase';
import { Receipt } from 'lucide-react';

interface ExpenseListProps {
  tripId: string;
  refreshSignal?: number;
}

export default function ExpenseList({ tripId, refreshSignal = 0 }: ExpenseListProps) {
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [members, setMembers] = useState<Member[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const [expensesData, membersData] = await Promise.all([
        tripService.getExpenses(tripId),
        tripService.getMembers(tripId),
      ]);
      setExpenses(expensesData);
      setMembers(membersData);
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'Impossible de récupérer les dépenses.';
      setError(message);
    } finally {
      setLoading(false);
    }
  }, [tripId]);

  useEffect(() => {
    loadData();
  }, [loadData, refreshSignal]);

  const getMemberName = (userId: string) => {
    const member = members.find((m) => m.user_id === userId);
    return member?.display_name || 'Inconnu';
  };

  const getCategoryEmoji = (category?: string) => {
    const emojis: Record<string, string> = {
      restaurant: '🍜',
      transport: '🚕',
      accommodation: '🏨',
      activity: '🎡',
      shopping: '🛍️',
      other: '📦',
    };
    return emojis[category || 'other'] || '📦';
  };

  if (loading) {
    return (
      <div className="bg-white rounded-lg shadow-md p-6">
        <p className="text-center text-gray-500">Chargement...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-white rounded-lg shadow-md p-6 space-y-3">
        <p className="text-center text-red-600 text-sm">{error}</p>
        <button
          onClick={() => loadData()}
          className="w-full text-sm font-medium bg-line-green text-white py-2 rounded-md hover:bg-line-green-dark transition-colors"
        >
          Réessayer
        </button>
      </div>
    );
  }

  if (members.length === 0) {
    return (
      <div className="bg-white rounded-lg shadow-md p-6">
        <div className="text-center text-gray-500 space-y-2">
          <Receipt className="w-12 h-12 mx-auto opacity-40" />
          <p>Ajoutez des membres au voyage pour suivre les dépenses.</p>
        </div>
      </div>
    );
  }

  if (expenses.length === 0) {
    return (
      <div className="bg-white rounded-lg shadow-md p-6">
        <div className="text-center text-gray-400">
          <Receipt className="w-12 h-12 mx-auto mb-2 opacity-50" />
          <p>Aucune dépense pour le moment</p>
          <p className="text-sm mt-1">Ajoutez votre première dépense ci-dessus</p>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-lg shadow-md p-4">
      <h2 className="text-lg font-semibold text-gray-800 mb-4 flex items-center gap-2">
        <Receipt className="w-5 h-5 text-line-green" />
        Dernières dépenses
      </h2>

      <div className="space-y-3">
        {expenses.map((expense) => (
          <div
            key={expense.id}
            className="flex items-center justify-between p-3 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors"
          >
            <div className="flex items-center gap-3 flex-1">
              <span className="text-2xl">{getCategoryEmoji(expense.category)}</span>
              <div className="flex-1 min-w-0">
                <p className="font-medium text-gray-800 truncate">{expense.description}</p>
                <p className="text-xs text-gray-500">
                  Payé par {getMemberName(expense.paid_by)}
                </p>
              </div>
            </div>
            <div className="text-right">
              <p className="font-bold text-line-green text-lg">¥{expense.amount.toFixed(2)}</p>
              <p className="text-xs text-gray-500">
                {new Date(expense.created_at).toLocaleDateString('fr-FR', {
                  day: 'numeric',
                  month: 'short',
                })}
              </p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
