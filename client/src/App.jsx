import { BrowserRouter, Routes, Route, Navigate, Outlet } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import Layout from './components/Layout';
import Login from './pages/Login';
import Signup from './pages/Signup';
import VerifyOtp from './pages/VerifyOtp';
import Dashboard from './pages/Dashboard';
import Expenses from './pages/Expenses';
import Stats from './pages/Stats';
import Settings from './pages/Settings';

const ProtectedRoute = () => {
  const { user, loading } = useAuth();

  // We might need a better loading state handling, but for now:
  if (loading) return <div className="min-h-screen flex items-center justify-center">Loading...</div>;

  return user ? <Layout /> : <Navigate to="/login" />;
};

const PublicRoute = () => {
  const { user, loading } = useAuth();
  if (loading) return <div>Loading...</div>;
  return !user ? <Outlet /> : <Navigate to="/" />;
};

function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          {/* Public Routes */}
          <Route element={<PublicRoute />}>
            <Route path="/login" element={<Login />} />
            <Route path="/signup" element={<Signup />} />
            <Route path="/verify" element={<VerifyOtp />} />
          </Route>

          {/* Protected Routes */}
          <Route element={<ProtectedRoute />}>
            <Route path="/" element={<Dashboard />} />
            <Route path="/expenses" element={<Expenses />} />
            <Route path="/stats" element={<Stats />} />
            {/* Adding settings route even if I didn't link it in nav yet, users can access via url or I can add to nav */}
            <Route path="/settings" element={<Settings />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
