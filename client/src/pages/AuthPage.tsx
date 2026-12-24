import { useState, type FormEvent } from 'react';
import { Link, Navigate, useLocation } from 'react-router-dom';
import { ArrowRight, Eye, EyeOff, CheckCircle2, Activity, ShieldCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { Brand, InlineError } from '../components/ui';
import { errorMessage } from '../services/api';

export function AuthPage({ mode }: { mode: 'login' | 'register' }) {
  const { user, signIn } = useAuth(),
    location = useLocation();
  const [busy, setBusy] = useState(false),
    [error, setError] = useState(''),
    [show, setShow] = useState(false);
  const register = mode === 'register';
  if (user) return <Navigate to={location.state?.from || '/'} replace />;
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError('');
    const form = new FormData(event.currentTarget);
    try {
      await signIn(mode, Object.fromEntries(form));
    } catch (error) {
      setError(errorMessage(error));
    } finally {
      setBusy(false);
    }
  }
  async function demo() {
    setBusy(true);
    setError('');
    try {
      await signIn('login', { email: 'demo@incidentiq.local', password: 'ExploreIncidentIQ!' });
    } catch (error) {
      setError(errorMessage(error));
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="auth-page">
      <section className="auth-story">
        <Brand />
        <div className="auth-story-main">
          <span className="eyebrow">FROM RESPONSE TO RESILIENCE</span>
          <h1>
            Every incident
            <br />
            is a chance to
            <br />
            <em>get better.</em>
          </h1>
          <p>One workspace to understand failures, track resolutions, and prevent recurrence.</p>
          <div className="story-timeline">
            <div>
              <span className="story-marker">
                <Activity size={18} />
              </span>
              <div>
                <strong>Understand what happened</strong>
                <small>Capture the timeline, without losing the context.</small>
              </div>
            </div>
            <div>
              <span className="story-marker">
                <CheckCircle2 size={18} />
              </span>
              <div>
                <strong>Turn insights into action</strong>
                <small>Close the loop with clear, accountable follow-ups.</small>
              </div>
            </div>
          </div>
        </div>
        <div className="auth-story-footer">
          <ShieldCheck size={16} />A focused workspace. Built for engineering teams.
        </div>
      </section>
      <section className="auth-form-side">
        <div className="auth-mobile-brand">
          <Brand />
        </div>
        <div className="auth-card">
          <span className="eyebrow">YOUR NEXT CHAPTER IN RELIABILITY</span>
          <h2>{register ? 'Create your workspace' : 'Welcome back'}</h2>
          <p>
            {register
              ? 'Start learning from every incident.'
              : 'Good to see you. Let’s pick up where you left off.'}
          </p>
          <InlineError message={error} />
          <form onSubmit={submit} key={mode}>
            {register && (
              <label>
                Full name
                <input
                  name="name"
                  required
                  minLength={2}
                  maxLength={80}
                  autoComplete="name"
                  placeholder="Alex Morgan"
                />
              </label>
            )}
            <label>
              Email address
              <input
                name="email"
                type="email"
                required
                maxLength={254}
                autoComplete="email"
                placeholder="you@company.com"
              />
            </label>
            <label>
              Password
              <span className="password-input">
                <input
                  name="password"
                  aria-label="Password"
                  type={show ? 'text' : 'password'}
                  required
                  minLength={register ? 12 : 1}
                  autoComplete={register ? 'new-password' : 'current-password'}
                  placeholder={register ? 'At least 12 characters' : 'Enter your password'}
                />
                <button
                  type="button"
                  aria-label={show ? 'Hide password' : 'Show password'}
                  onClick={() => setShow(!show)}
                >
                  {show ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </span>
              {register && <small>At least 12 characters; no more than 72 UTF-8 bytes.</small>}
            </label>
            <button className="button primary full-width" disabled={busy}>
              {busy ? 'Please wait…' : register ? 'Create account' : 'Sign in'}
              <ArrowRight size={17} />
            </button>
          </form>
          <p className="auth-switch">
            {register ? 'Already have an account?' : 'New to IncidentIQ?'}{' '}
            <Link to={register ? '/login' : '/register'}>
              {register ? 'Sign in' : 'Create an account'}
            </Link>
          </p>
          {import.meta.env.MODE === 'demo' && (
            <div className="demo-entry">
              <span>Explore with fictional incident data</span>
              <button className="button secondary full-width" disabled={busy} onClick={demo}>
                Explore demo workspace
                <ArrowRight size={16} />
              </button>
              <small>Disposable demo. Changes reset when the demo server restarts.</small>
            </div>
          )}
        </div>
        <p className="auth-bottom">Understand failures. Track resolutions. Prevent recurrence.</p>
      </section>
    </div>
  );
}
