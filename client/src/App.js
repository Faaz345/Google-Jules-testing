import React from 'react';
import { Routes, Route, Link, useNavigate } from 'react-router-dom';
import HomePage from './pages/HomePage';
import AdminDashboard from './pages/AdminDashboard';
import MatchDashboard from './pages/MatchDashboard';
import JoinMatchPage from './pages/JoinMatchPage';
import MatchDetailPage from './pages/MatchDetailPage';
import LoginPage from './pages/LoginPage';
import { useAuth } from './context/AuthContext';

function App() {
  const { isAuthenticated, logout, user } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  return (
    <Router>
      <div>
        <nav className="bg-gray-800 text-white p-4">
          <div className="container mx-auto flex justify-between items-center">
            <ul className="flex space-x-4">
              <li><Link to="/">Home</Link></li>
              {isAuthenticated && user?.role === 'admin' && (
                <>
                  <li><Link to="/admin">User Management</Link></li>
                  <li><Link to="/matches">Match Management</Link></li>
                </>
              )}
            </ul>
            <ul className="flex space-x-4">
              {isAuthenticated ? (
                <li><button onClick={handleLogout}>Logout</button></li>
              ) : (
                <li><Link to="/login">Login</Link></li>
              )}
            </ul>
          </div>
        </nav>

        <main>
          <Routes>
            <Route path="/login" element={<LoginPage />} />
            <Route path="/join/:matchId" element={<JoinMatchPage />} />
            <Route path="/match/:matchId" element={<MatchDetailPage />} />
            <Route path="/admin" element={<AdminDashboard />} />
            <Route path="/matches" element={<MatchDashboard />} />
            <Route path="/" element={<HomePage />} />
          </Routes>
        </main>
      </div>
    </Router>
  );
}

export default App;
