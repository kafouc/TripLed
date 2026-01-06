import { Loader2 } from 'lucide-react';

export default function LoadingScreen() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-line-green to-line-green-dark">
      <div className="text-center">
        <Loader2 className="w-16 h-16 text-white animate-spin mx-auto mb-4" />
        <h1 className="text-2xl font-bold text-white mb-2">TripLedger</h1>
        <p className="text-white/80">Initialisation de l'application...</p>
      </div>
    </div>
  );
}
