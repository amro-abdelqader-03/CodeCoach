import { useEffect, useState } from 'react';
import { Link, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { userApi } from '../shared/api.js';
import UserLayout from './UserLayout.jsx';
import { HomePage, HowItWorksPage } from './PublicPages.jsx';
import { LoginPage, RegisterPage } from './AuthPages.jsx';
import { ChallengesPage, ChallengePage, CreateChallengePage } from './ChallengePages.jsx';
import { ProfilePage, ProgressPage, ShopPage } from './AccountPages.jsx';
import { CoachPage, EvaluationPage, PeerEvaluationsPage } from './LearningPages.jsx';
import { UserProvider, useUser } from './UserContext.js';
function AuthPage({
  children
}) {
  const {
    user,
    loading
  } = useUser();
  if (loading) return <div className="user-loading">Loading your account…</div>;
  if (!user) return <Navigate to="/login" replace />;
  return children;
}
function MissingPage() {
  return <section className="user-card"><h1>Page not found</h1><p>That page may have moved.</p><Link to="/challenges">Browse challenges</Link></section>;
}
export default function UserApp() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const location = useLocation();
  useEffect(() => {
    let active = true;
    userApi('me').then(data => {
      if (active) setUser(data.user);
    }).catch(() => {
      if (active) setUser(null);
    }).finally(() => {
      if (active) setLoading(false);
    });
    const expire = () => setUser(null);
    window.addEventListener('user:unauthorized', expire);
    return () => {
      active = false;
      window.removeEventListener('user:unauthorized', expire);
    };
  }, [location.pathname]);
  useEffect(() => {
    document.title = 'Smart Coach · Learn by building';
  }, [location.pathname]);
  return <UserProvider value={{
    user,
    setUser,
    loading
  }}><UserLayout>
    <Routes>
      <Route path="/" element={<HomePage />} />
      <Route path="/how-it-works" element={<HowItWorksPage />} />
      <Route path="/login" element={user ? <Navigate to="/profile" replace /> : <LoginPage />} />
      <Route path="/register" element={user ? <Navigate to="/profile" replace /> : <RegisterPage />} />
      <Route path="/challenges" element={<ChallengesPage />} />
      <Route path="/challenges/create" element={<AuthPage><CreateChallengePage /></AuthPage>} />
      <Route path="/challenges/:id" element={<ChallengePage />} />
      <Route path="/profile" element={<AuthPage><ProfilePage /></AuthPage>} />
      <Route path="/progress" element={<AuthPage><ProgressPage /></AuthPage>} />
      <Route path="/gamification" element={<Navigate to="/progress" replace />} />
      <Route path="/shop" element={<AuthPage><ShopPage /></AuthPage>} />
      <Route path="/ai-evaluation" element={<CoachPage />} />
      <Route path="/ai-evaluation/:id" element={<AuthPage><EvaluationPage /></AuthPage>} />
      <Route path="/peer-evaluations" element={<AuthPage><PeerEvaluationsPage /></AuthPage>} />
      <Route path="*" element={<MissingPage />} />
    </Routes>
  </UserLayout></UserProvider>;
}
