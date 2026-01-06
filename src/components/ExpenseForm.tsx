import { useState } from 'react';
import { tripService } from '../lib/supabase';
import { sendExpenseNotification } from '../lib/liff';
import { useAppStore } from '../store/useAppStore';
import { Plus } from 'lucide-react';

interface ExpenseFormProps {
  tripId: string;
  onExpenseAdded?: () => void;
  disabled?: boolean;
}

export default function ExpenseForm({ tripId, onExpenseAdded, disabled = false }: ExpenseFormProps) {
  const user = useAppStore((state) => state.user);
  const [description, setDescription] = useState('');
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState('restaurant');
  const [loading, setLoading] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [formSuccess, setFormSuccess] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !description || !amount || disabled) {
      return;
    }

    setLoading(true);
    setFormError(null);
    setFormSuccess(null);

    try {
      const numericAmount = Number(amount);
      if (Number.isNaN(numericAmount) || numericAmount <= 0) {
        setFormError('Veuillez saisir un montant valide.');
        return;
      }

      const members = await tripService.getMembers(tripId);
      if (!members || members.length === 0) {
        setFormError('Ajoutez au moins un membre avant d’enregistrer une dépense.');
        return;
      }

      await tripService.createExpense({
        trip_id: tripId,
        paid_by: user.userId,
        amount: numericAmount,
        description,
        category,
      });

      const splitAmount = members.length > 0 ? numericAmount / members.length : numericAmount;
      const notificationSent = await sendExpenseNotification({
        description,
        amount: numericAmount,
        currency: '¥',
        payerName: user.displayName,
        splitAmount,
      });

      setDescription('');
      setAmount('');
      setFormSuccess(notificationSent ? 'Dépense ajoutée et message LINE envoyé.' : 'Dépense ajoutée. Message non envoyé.');

      if (onExpenseAdded) {
        onExpenseAdded();
      }
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'Impossible d’ajouter la dépense. Réessayez plus tard.';
      setFormError(message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="bg-white rounded-lg shadow-md p-4 space-y-4">
      <h2 className="text-lg font-semibold text-gray-800 flex items-center gap-2">
        <Plus className="w-5 h-5 text-line-green" />
        Ajouter une dépense
      </h2>

      {disabled && (
        <div className="bg-gray-50 border border-gray-200 text-sm text-gray-600 rounded-md p-3">
          Ajoutez des membres au voyage pour activer le formulaire de dépense.
        </div>
      )}

      <div>
        <label htmlFor="description" className="block text-sm font-medium text-gray-700 mb-1">
          Description
        </label>
        <input
          id="description"
          type="text"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Dîner au restaurant"
          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-line-green"
          required
          disabled={disabled}
        />
      </div>

      <div>
        <label htmlFor="amount" className="block text-sm font-medium text-gray-700 mb-1">
          Montant (¥)
        </label>
        <input
          id="amount"
          type="number"
          step="0.01"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          placeholder="5000"
          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-line-green"
          required
          disabled={disabled}
        />
      </div>

      <div>
        <label htmlFor="category" className="block text-sm font-medium text-gray-700 mb-1">
          Catégorie
        </label>
        <select
          id="category"
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-line-green"
          disabled={disabled}
        >
          <option value="restaurant">🍜 Restaurant</option>
          <option value="transport">🚕 Transport</option>
          <option value="accommodation">🏨 Hébergement</option>
          <option value="activity">🎡 Activité</option>
          <option value="shopping">🛍️ Shopping</option>
          <option value="other">📦 Autre</option>
        </select>
      </div>

      {formError && <p className="text-sm text-red-600">{formError}</p>}
      {formSuccess && <p className="text-sm text-green-600">{formSuccess}</p>}

      <button
        type="submit"
        disabled={loading || !description || !amount || disabled}
        className="w-full bg-line-green text-white py-3 rounded-md font-medium hover:bg-line-green-dark disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
      >
        {loading ? 'Ajout en cours…' : 'Ajouter la dépense'}
      </button>
    </form>
  );
}
