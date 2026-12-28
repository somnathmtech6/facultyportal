
import React from "react";
import {
  BrowserRouter,
  Routes,
  Route,
  Navigate
} from "react-router-dom";

import {
  AuthProvider,
  useAuth
} from "./contexts/AuthContext";

import ProtectedRoute from "./components/auth/ProtectedRoute";

// Pages
import Login from "./pages/Login";
import Dashboard from "./pages/Dashboard";
import SubjectSelection from "./pages/SubjectSelection";
import MySelections from "./pages/MySelections";
import MyProfile from "./pages/MyProfile";

// Layout and Components
import FacultyLayout from "./layouts/FacultyLayout";
import Footer from "./components/Footer";

// Loading Screen
function LoadingScreen() {
  return (
    <div className="app-loading-screen">
      <div className="app-loader"></div>
      <h3>Faculty Portal</h3>
      <p>Loading your account...</p>
    </div>
  );
}

// Application Routes
function AppRoutes() {
  const { isAuthenticated, loading } = useAuth();

  if (loading) {
    return <LoadingScreen />;
  }

  return (
    <>
      <Routes>

        {/* Login Page */}
        <Route
          path="/login"
          element={
            isAuthenticated
              ? <Navigate to="/dashboard" replace />
              : <Login />
          }
        />

        {/* Protected Faculty Routes */}
        <Route
          element={
            <ProtectedRoute>
              <FacultyLayout />
            </ProtectedRoute>
          }
        >
          <Route
            path="/dashboard"
            element={<Dashboard />}
          />

          <Route
            path="/subject-selection"
            element={<SubjectSelection />}
          />

          <Route
            path="/my-selections"
            element={<MySelections />}
          />

          <Route
            path="/profile"
            element={<MyProfile />}
          />
        </Route>

        {/* Default Route */}
        <Route
          path="/"
          element={
            <Navigate
              to={isAuthenticated ? "/dashboard" : "/login"}
              replace
            />
          }
        />

        {/* Invalid Route */}
        <Route
          path="*"
          element={
            <Navigate
              to={isAuthenticated ? "/dashboard" : "/login"}
              replace
            />
          }
        />

      </Routes>
    </>
  );
}

// Main Application
export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <AppRoutes />
        <Footer />
      </BrowserRouter>
    </AuthProvider>
  );
}

