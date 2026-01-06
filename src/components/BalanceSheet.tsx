import { useCallback, useEffect, useState } from 'react';
import { tripService, type Member } from '../lib/supabase';
import { Users, ArrowRight } from 'lucide-react';

interface BalanceSheetProps {
  tripId: string;
  refreshSignal?: number;
}

interface Balance {
  userId: string;
  displayName: string;
  balance: number;
}

export default function BalanceSheet({ tripId, refreshSignal = 0 }: BalanceSheetProps) {
  const [balances, setBalances] = useState<Balance[]>([]);
  const [members, setMembers] = useState<Member[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const calculateBalances = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      const [expenses, membersList] = await Promise.all([
        tripService.getExpenses(tripId),
        tripService.getMembers(tripId),
      ]);

      setMembers(membersList);

      if (membersList.length === 0) {
        setBalances([]);
        return;
      }

      const balanceMap = new Map<string, number>();
      membersList.forEach((member) => {
        balanceMap.set(member.user_id, 0);
      });

      const totalExpenses = expenses.reduce((sum, expense) => sum + expense.amount, 0);
      const averagePerPerson = totalExpenses / membersList.length;

      expenses.forEach((expense) => {
        const currentBalance = balanceMap.get(expense.paid_by) ?? 0;
        balanceMap.set(expense.paid_by, currentBalance + expense.amount);
      });

      balanceMap.forEach((value, key) => {
        balanceMap.set(key, value - averagePerPerson);
      });

      const balanceArray = Array.from(balanceMap.entries()).map(([userId, balance]) => {
        const member = membersList.find((m) => m.user_id === userId);
        return {
          userId,
          displayName: member?.display_name ?? 'Inconnu',
          balance,
        };
      });

      balanceArray.sort((a, b) => b.balance - a.balance);
      setBalances(balanceArray);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Impossible de calculer les balances.';
      setError(message);
    } finally {
      setLoading(false);
    }
  }, [tripId]);

  useEffect(() => {
    calculateBalances();
  }, [calculateBalances, refreshSignal]);

  if (loading) {
    return (
      <div className="bg-white rounded-lg shadow-md p-6">
        <p className="text-center text-gray-500">Calcul en cours...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-white rounded-lg shadow-md p-6 space-y-3">
        <p className="text-center text-red-600 text-sm">{error}</p>
        <button
          onClick={() => calculateBalances()}
          className="w-full text-sm font-medium bg-line-green text-white py-2 rounded-md hover:bg-line-green-dark transition-colors"
        >
          Réessayer
        </button>
      </div>
    );
  }

  if (members.length === 0) {
    return (
      <div className="bg-white rounded-lg shadow-md p-6 text-center text-gray-500">
        <Users className="w-12 h-12 mx-auto opacity-40 mb-2" />
        <p>Ajoutez des participants au voyage pour calculer les remboursements.</p>
      </div>
    );
  }

  const creditors = balances.filter((balance) => balance.balance > 0.01);
  const debtors = balances.filter((balance) => balance.balance < -0.01);

  return (
    <div className="bg-white rounded-lg shadow-md p-4">
      <h2 className="text-lg font-semibold text-gray-800 mb-4 flex items-center gap-2">
        <Users className="w-5 h-5 text-line-green" />
        Qui doit combien ?
      </h2>

      {balances.length === 0 ? (
        <p className="text-center text-gray-400 py-4">Pas encore de données</p>
      ) : (
        <div className="space-y-4">
          {creditors.length > 0 && (
            <div>
              <h3 className="text-sm font-medium text-green-600 mb-2">💰 À recevoir</h3>
              <div className="space-y-2">
                {creditors.map((balance) => (
                  <div
                    key={balance.userId}
                    className="flex items-center justify-between p-2 bg-green-50 rounded border border-green-200"
                  >
                    <span className="text-sm font-medium text-gray-700">{balance.displayName}</span>
                    <span className="text-sm font-bold text-green-600">
                      +¥{balance.balance.toFixed(2)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {debtors.length > 0 && (
            <div>
              <h3 className="text-sm font-medium text-red-600 mb-2">💸 À rembourser</h3>
              <div className="space-y-2">
                {debtors.map((balance) => (
                  <div
                    key={balance.userId}
                    className="flex items-center justify-between p-2 bg-red-50 rounded border border-red-200"
                  >
                    <span className="text-sm font-medium text-gray-700">{balance.displayName}</span>
                    <span className="text-sm font-bold text-red-600">
                      ¥{Math.abs(balance.balance).toFixed(2)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {creditors.length > 0 && debtors.length > 0 && (
            <div className="mt-4 pt-4 border-t">
              <h3 className="text-sm font-medium text-gray-700 mb-2">💡 Remboursements suggérés</h3>
              <div className="space-y-2">
                {debtors.slice(0, 2).map((debtor, index) => {
                  const creditor = creditors[index % creditors.length];
                  if (!creditor) {
                    return null;
                  }
                  const amount = Math.min(Math.abs(debtor.balance), creditor.balance);
                  return (
                    <div
                      key={`${debtor.userId}-${creditor.userId}`}
                      className="flex items-center gap-2 p-2 bg-gray-50 rounded text-sm"
                    >
                      <span className="font-medium">{debtor.displayName}</span>
                      <ArrowRight className="w-4 h-4 text-gray-400" />
                      <span className="font-medium">{creditor.displayName}</span>
                      <span className="ml-auto font-bold text-line-green">¥{amount.toFixed(2)}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
