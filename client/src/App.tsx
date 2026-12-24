import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { useAuth } from './context/AuthContext';
import { AppLayout } from './layouts/AppLayout';
import { Loading, Empty } from './components/ui';
import { AuthPage } from './pages/AuthPage';
import { lazy } from 'react';
const Dashboard = lazy(() =>
  import('./pages/Dashboard').then((module) => ({ default: module.Dashboard })),
);
import { IncidentList } from './pages/IncidentList';
import { IncidentForm } from './pages/IncidentForm';
import { IncidentDetail } from './pages/IncidentDetail';
import { Postmortem } from './pages/Postmortem';
import { Actions } from './pages/Actions';
import { Guide } from './pages/Guide';
import { Link } from 'react-router-dom';

function Protected() {
  const { user, loading } = useAuth(),
    location = useLocation();
  if (loading) return <Loading />;
  return user ? (
    <AppLayout />
  ) : (
    <Navigate to="/login" state={{ from: location.pathname + location.search }} replace />
  );
}
export default function App() {
  return (
    <>
      <a className="skip-link" href="#main-content">
        Skip to content
      </a>
      <Routes>
        <Route path="/login" element={<AuthPage key="login" mode="login" />} />
        <Route path="/register" element={<AuthPage key="register" mode="register" />} />
        <Route element={<Protected />}>
          <Route path="/" element={<Dashboard />} />
          <Route path="/incidents" element={<IncidentList />} />
          <Route path="/incidents/new" element={<IncidentForm />} />
          <Route path="/incidents/:id" element={<IncidentDetail />} />
          <Route path="/incidents/:id/edit" element={<IncidentForm />} />
          <Route path="/incidents/:id/postmortem" element={<Postmortem />} />
          <Route path="/postmortems" element={<IncidentList postmortems />} />
          <Route path="/actions" element={<Actions />} />
          <Route path="/guide" element={<Guide />} />
          <Route
            path="*"
            element={
              <Empty
                title="This page isn’t here"
                description="The link may have changed. Your workspace is still right where you left it."
              >
                <Link className="button primary" to="/">
                  Back to overview
                </Link>
              </Empty>
            }
          />
        </Route>
      </Routes>
    </>
  );
}
