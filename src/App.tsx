import React from "react";
import { AuthProvider, useAuth } from "./contexts/AuthContext";
import { ProtectedRoute, AppTopBar } from "./components/layout";
import { SessionRouter } from "./components/session";
import { FriesLoader } from "./components/design";
import { HiddenGameLauncher } from "./components/game";
import "./App.css";
import { Route, Routes } from "react-router-dom";
import { 
  StartPage, 
  AuthPage, 
  ConfirmationPage, 
  TooLatePage,
  NotFoundPage,
  DesignPage
} from "./pages";

export type UserT = {
  id: string;
};

// Composant interne qui utilise le contexte d'auth
const AppContent: React.FC = () => {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div data-testid="loading-screen" className="flex min-h-screen items-center justify-center bg-page">
        <FriesLoader />
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col">
      <AppTopBar />
      {user && <HiddenGameLauncher />}
      <div className="App flex flex-1 flex-col">
        <Routes>
          {/* Route publique pour l'authentification */}
          <Route path="/auth" element={<AuthPage />} />

          {/* Route publique : les styles de l'application */}
          <Route path="/design" element={<DesignPage />} />
          
          {/* Routes protégées */}
          <Route
            path="/"
            element={
              <ProtectedRoute>
                <StartPage userId={user?.id} />
              </ProtectedRoute>
            }
          />
          <Route
            path="/session/:sessionCode/confirmation"
            element={
              <ProtectedRoute>
                <ConfirmationPage userId={user?.id} />
              </ProtectedRoute>
            }
          />
          <Route
            path="/session/:sessionCode/too-late"
            element={
              <ProtectedRoute>
                <TooLatePage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/session/:sessionCode"
            element={
              <ProtectedRoute>
                <SessionRouter user={user} />
              </ProtectedRoute>
            }
          />
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </div>
    </div>
  );
};

function App() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
}

export default App;
