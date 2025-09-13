import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import LoginPage from './pages/LoginPage';
import DashboardPage from './pages/DashboardPage';
import TransactionsPage from './pages/TransactionsPage';
import AccountsPage from './pages/AccountsPage';
import AddTransactionPage from './pages/AddTransactionPage';
import CategoriesPage from './pages/CategoriesPage';
import BillRecognitionPage from './pages/BillRecognitionPage';
import BillConfirmPage from './pages/BillConfirmPage';
import Layout from './components/Layout';
import LoadingSpinner from './components/LoadingSpinner';
import ErrorBoundary from './components/ErrorBoundary';

const ProtectedRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { isAuthenticated, isLoading } = useAuth();

  if (isLoading) {
    return <LoadingSpinner />;
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  return <>{children}</>;
};

const AppRoutes: React.FC = () => {
  const { isAuthenticated, isLoading } = useAuth();

  if (isLoading) {
    return <LoadingSpinner />;
  }

  return (
    <Routes>
      <Route
        path="/login"
        element={isAuthenticated ? <Navigate to="/" replace /> : <LoginPage />}
      />
      <Route
        path="/"
        element={
          <ProtectedRoute>
            <Layout />
          </ProtectedRoute>
        }
      >
        <Route index element={<ErrorBoundary><DashboardPage /></ErrorBoundary>} />
        <Route path="transactions" element={<ErrorBoundary><TransactionsPage /></ErrorBoundary>} />
        <Route path="accounts" element={<ErrorBoundary><AccountsPage /></ErrorBoundary>} />
        <Route path="add-transaction" element={<ErrorBoundary><AddTransactionPage /></ErrorBoundary>} />
        <Route path="categories" element={<ErrorBoundary><CategoriesPage /></ErrorBoundary>} />
        <Route path="bill-recognition" element={<ErrorBoundary><BillRecognitionPage /></ErrorBoundary>} />
        <Route path="bill-recognition/:id/confirm" element={<ErrorBoundary><BillConfirmPage /></ErrorBoundary>} />
      </Route>
    </Routes>
  );
};

const App: React.FC = () => {
  return (
    <AuthProvider>
      <AppRoutes />
    </AuthProvider>
  );
};

export default App;


