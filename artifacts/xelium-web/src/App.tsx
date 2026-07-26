import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Toaster } from '@/components/ui/toaster';
import { TooltipProvider } from '@/components/ui/tooltip';
import NotFound from '@/pages/not-found';
import { Route, Switch, Router as WouterRouter, Redirect } from 'wouter';

import { AuthProvider, useAuth } from '@/contexts/auth';
import Login from '@/pages/login';
import Theory from '@/pages/theory';
import Stories from '@/pages/stories';
import Profile from '@/pages/profile';
import Vault from '@/pages/vault';
import Admin from '@/pages/admin';

const queryClient = new QueryClient();

function ProtectedRoute({ component: Component, ...rest }: any) {
  const { isAuthenticated } = useAuth();
  return (
    <Route
      {...rest}
      component={(props: any) =>
        isAuthenticated ? <Component {...props} /> : <Redirect to="/login" />
      }
    />
  );
}

function AuthRoute({ component: Component, ...rest }: any) {
  const { isAuthenticated, user } = useAuth();
  return (
    <Route
      {...rest}
      component={(props: any) =>
        !isAuthenticated
          ? <Component {...props} />
          : <Redirect to={user?.userId === 'admin' ? '/admin' : '/theory'} />
      }
    />
  );
}

function AdminRoute({ component: Component, ...rest }: any) {
  const { user } = useAuth();
  return (
    <Route
      {...rest}
      component={(props: any) =>
        user?.userId === 'admin' ? <Component {...props} /> : <Redirect to="/login" />
      }
    />
  );
}

function Router() {
  return (
    <Switch>
      <Route path="/" component={() => <Redirect to="/theory" />} />
      <AuthRoute path="/login" component={Login} />
      <AdminRoute path="/admin" component={Admin} />
      <ProtectedRoute path="/theory" component={Theory} />
      <ProtectedRoute path="/stories" component={Stories} />
      <ProtectedRoute path="/profile" component={Profile} />
      <ProtectedRoute path="/vault" component={Vault} />
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, '')}>
          <AuthProvider>
            <Router />
          </AuthProvider>
        </WouterRouter>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
