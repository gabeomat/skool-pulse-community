import { useAuth } from '@/hooks/useAuth';
import AuthPage from './AuthPage';
import Dashboard from './Dashboard';

export default function Index() {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="memphis-card-coral p-8 text-center">
          <h2 className="font-display font-bold text-xl">Loading...</h2>
        </div>
      </div>
    );
  }

  return user ? <Dashboard /> : <AuthPage />;
}
