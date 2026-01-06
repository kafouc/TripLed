import { useCallback, useEffect, useMemo, useState } from 'react';
import { initializeLiff } from './lib/liff';
import { tripService } from './lib/supabase';
import { useAppStore } from './store/useAppStore';
import ExpenseForm from './components/ExpenseForm';
import ExpenseList from './components/ExpenseList';
import BalanceSheet from './components/BalanceSheet';
import LoadingScreen from './components/LoadingScreen';
import { Plane, Settings } from 'lucide-react';
import './App.css';

type AppStatus = 'loading' | 'ready' | 'error';

function App() {
  const [status, setStatus] = useState<AppStatus>('loading');
  const [appError, setAppError] = useState<string | null>(null);
  const [infoMessage, setInfoMessage] = useState<string | null>(null);
  const [refreshToken, setRefreshToken] = useState(0);
  const [memberCount, setMemberCount] = useState<number>(0);

  const {
    user,
    context,
    isInClient,
    currentTripId,
    setUser,
    setContext,
    setIsInClient,
    setCurrentTripId,
  } = useAppStore();

  const canManageExpenses = useMemo(() => memberCount > 0, [memberCount]);

  const syncMembers = useCallback(
    async (tripId: string, userId: string, displayName: string) => {
      let members = await tripService.getMembers(tripId);

      const alreadyMember = members.some((member) => member.user_id === userId);
      if (!alreadyMember) {
        const newMember = await tripService.addMember({
          trip_id: tripId,
          user_id: userId,
          display_name: displayName,
        });
        members = [...members, newMember];
      }

      if (members.length === 0) {
        setInfoMessage('Aucun membre associé au voyage. Ajoutez au moins un participant pour commencer.');
      } else {
        setInfoMessage(null);
      }

      setMemberCount(members.length);
      return members;
    },
    [],
  );

  const initializeTrip = useCallback(
    async (groupId: string, userId: string, displayName: string) => {
      const existingTrip = await tripService.findTripByGroup(groupId);

      const trip =
        existingTrip ||
        (await tripService.createTrip({
          name: `Voyage ${new Date().toLocaleDateString('fr-FR')}`,
          group_id: groupId,
          created_by: userId,
          currency: 'JPY',
          is_premium: false,
        }));

      setCurrentTripId(trip.id);

      await syncMembers(trip.id, userId, displayName);
    },
    [setCurrentTripId, syncMembers],
  );

  const initializeApp = useCallback(async () => {
    setStatus('loading');
    setAppError(null);

    try {
      const liffData = await initializeLiff();

      if (!liffData) {
        // L'utilisateur vient d'être redirigé pour login, on attend son retour.
        setStatus('ready');
        return;
      }

      setUser(liffData.profile);
      setContext(liffData.context);
      setIsInClient(liffData.isInClient);

      if (liffData.context?.groupId) {
        await initializeTrip(liffData.context.groupId, liffData.profile.userId, liffData.profile.displayName);
      } else {
        setInfoMessage('Ouvrez cette mini-app depuis un groupe LINE pour synchroniser automatiquement les membres.');
      }

      setStatus('ready');
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : "Impossible d'initialiser l'application. Réessayez plus tard.";
      setAppError(message);
      setStatus('error');
    }
  }, [initializeTrip, setContext, setIsInClient, setUser]);

  useEffect(() => {
    initializeApp();
  }, [initializeApp]);

  const handleRetry = () => {
    setAppError(null);
    initializeApp();
  };

  const handleExpenseAdded = () => {
    setRefreshToken((token) => token + 1);
  };

  if (status === 'loading') {
    return <LoadingScreen />;
  }

  if (status === 'error') {
    return (
      <div className="min-h-screen bg-gray-100 flex items-center justify-center p-4">
        <div className="bg-white rounded-xl shadow-lg p-6 max-w-md text-center space-y-4">
          <h1 className="text-xl font-semibold text-gray-800">Une erreur est survenue</h1>
          <p className="text-gray-600">{appError}</p>
          <button
            onClick={handleRetry}
            className="w-full bg-line-green hover:bg-line-green-dark text-white font-medium py-2 rounded-lg transition-colors"
          >
            Réessayer
          </button>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-100 p-4">
        <div className="bg-white rounded-xl shadow-lg p-8 max-w-md text-center space-y-4">
          <h1 className="text-2xl font-bold text-gray-800">TripLedger 🌏</h1>
          <p className="text-gray-600">
            Connectez-vous avec LINE pour accéder à votre voyage.
          </p>
          <p className="text-sm text-gray-400">
            Si vous venez d\'autoriser l\'application, rouvrez-la depuis le chat LINE.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 pb-8">
      <header className="bg-gradient-to-r from-line-green to-line-green-dark text-white p-4 shadow-lg sticky top-0 z-10">
        <div className="max-w-md mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Plane className="w-8 h-8" />
            <div>
              <h1 className="text-xl font-bold">TripLedger</h1>
              <p className="text-xs opacity-90">
                {context?.groupId ? 'Voyage de groupe' : 'Mode personnel'} • {isInClient ? 'App LINE' : 'Navigateur'}
              </p>
            </div>
          </div>
          <button className="p-2 hover:bg-white/20 rounded-full transition-colors" aria-label="Paramètres">
            <Settings className="w-5 h-5" />
          </button>
        </div>
      </header>

      <main className="max-w-md mx-auto p-4 space-y-4 animate-slide-in">
        {infoMessage && (
          <div className="bg-yellow-50 border border-yellow-200 text-yellow-800 text-sm rounded-lg p-3">
            {infoMessage}
          </div>
        )}

        <section className="bg-white rounded-lg shadow-sm p-4 flex items-center gap-3">
          {user.pictureUrl && (
            <img src={user.pictureUrl} alt={user.displayName} className="w-12 h-12 rounded-full border border-white shadow" />
          )}
          <div>
            <p className="font-medium text-gray-800">{user.displayName}</p>
            <p className="text-xs text-gray-500">{context?.groupId ? 'Membre du groupe' : 'Mode individuel'}</p>
          </div>
        </section>

        {currentTripId ? (
          <>
            <ExpenseForm
              tripId={currentTripId}
              onExpenseAdded={handleExpenseAdded}
              disabled={!canManageExpenses}
            />
            <BalanceSheet tripId={currentTripId} refreshSignal={refreshToken} />
            <ExpenseList tripId={currentTripId} refreshSignal={refreshToken} />
          </>
        ) : (
          <div className="bg-white rounded-lg shadow-sm p-8 text-center">
            <p className="text-gray-600 mb-4">
              Ouvrez TripLedger depuis un groupe LINE pour démarrer un voyage collaboratif.
            </p>
            <p className="text-sm text-gray-400">Partagez le lien LIFF ou le QR code dans votre groupe.</p>
          </div>
        )}
      </main>

      <footer className="max-w-md mx-auto px-4 mt-8 text-center text-xs text-gray-500">
        <p>TripLedger – Suivi de dépenses de voyage</p>
        <p className="mt-1">Version gratuite : jusqu\'à 50 transactions</p>
      </footer>
    </div>
  );
}

export default App;
