import React from "react";
import { AuthProvider, useAuth } from "./contexts/AuthContext";
import { ProtectedRoute, AppTopBar } from "./components/layout";
import { SessionRouter } from "./components/session";
import { FriesLoader } from "./components/design";
import { HiddenGameLauncher } from "./components/game";
import "./App.css";
import { Route, Routes } from "react-router-dom";
import { useTranslation } from "react-i18next";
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

// Inner component that uses the auth context
const AppContent: React.FC = () => {
  const { user, loading } = useAuth();
  // Renders the whole app again at a change of language: prices and distances have no subscription of their own.
  useTranslation();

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
          {/* Public route for authentication */}
          <Route path="/auth" element={<AuthPage />} />

          {/* Public route: the styles of the app */}
          <Route path="/design" element={<DesignPage />} />
          
          {/* Protected routes */}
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
