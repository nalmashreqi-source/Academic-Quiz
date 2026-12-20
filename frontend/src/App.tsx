import { AppRouter } from './app/router/app-router';
import { AuthProvider } from './features/auth/context/auth-context';

export default function App() {
  return (
    <AuthProvider>
      <AppRouter />
    </AuthProvider>
  );
}
