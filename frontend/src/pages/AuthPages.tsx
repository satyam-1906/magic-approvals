import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Eye, EyeSlash } from '@phosphor-icons/react';
import { BrandMark } from '../components/ui/BrandMark';
import { InlineError } from '../components/ui/ErrorState';
import { useAppState } from '../context/AppStateContext';
import { api, ApiError } from '../lib/api';

export function LoginPage() {
  const navigate = useNavigate();
  const { setSession } = useAppState();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !email.includes('@')) {
      setError('Please enter a valid institutional email address.');
      return;
    }
    if (!password) {
      setError('Please enter your password.');
      return;
    }
    setLoading(true);
    setError('');
    try {
      const res = await api.auth.login({ email: email.trim(), password });
      setSession(res.access_token, res.refresh_token, res.user);
      navigate('/org');
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : 'Unable to sign in. Please check your connection and try again.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="ambient-canvas flex min-h-[100dvh] flex-col items-center justify-center px-4 py-10">
      <div className="w-full max-w-md space-y-6">
        <div className="flex justify-center">
          <Link to="/" aria-label="Magic Approvals home">
            <BrandMark />
          </Link>
        </div>

        <div className="liquid-glass-strong rounded-2xl p-6 sm:p-8">
          <h1 className="text-xl font-semibold tracking-tight text-[var(--ink)]">
            Sign in to Magic Approvals
          </h1>
          <p className="mt-1 text-xs text-[var(--ink-secondary)]">
            Enter your institutional credentials to access your approval workspaces.
          </p>

          {error && (
            <div className="mt-4">
              <InlineError message={error} />
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            <div>
              <label
                htmlFor="login-email"
                className="block text-xs font-medium text-[var(--ink-secondary)] mb-1.5"
              >
                Institutional Email
              </label>
              <input
                id="login-email"
                type="email"
                required
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (error) setError('');
                }}
                placeholder="name@institute.edu.in"
                className="h-10 w-full rounded-xl border border-[var(--line-strong)] bg-[var(--surface)] px-3.5 text-sm text-[var(--ink)] focus:border-[var(--brand)] focus:outline-none"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label
                  htmlFor="login-password"
                  className="block text-xs font-medium text-[var(--ink-secondary)]"
                >
                  Password
                </label>
                <Link
                  to="/forgot-password"
                  className="text-xs font-medium text-[var(--brand)] hover:underline"
                >
                  Forgot password?
                </Link>
              </div>
              <div className="relative">
                <input
                  id="login-password"
                  type={showPw ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (error) setError('');
                  }}
                  placeholder="Enter your password"
                  className="h-10 w-full rounded-xl border border-[var(--line-strong)] bg-[var(--surface)] pl-3.5 pr-10 text-sm text-[var(--ink)] focus:border-[var(--brand)] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPw((v) => !v)}
                  aria-label={showPw ? 'Hide password' : 'Show password'}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[var(--ink-muted)] hover:text-[var(--ink)]"
                >
                  {showPw ? <EyeSlash size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="h-10 w-full rounded-xl bg-[var(--brand)] text-sm font-medium text-white hover:bg-[var(--brand-strong)] disabled:opacity-60 active:scale-[0.98] transition"
            >
              {loading ? 'Signing in...' : 'Sign In'}
            </button>
          </form>

          <p className="mt-5 text-center text-xs text-[var(--ink-secondary)]">
            New to Magic Approvals?{' '}
            <Link
              to="/register"
              className="font-medium text-[var(--brand)] hover:underline"
            >
              Create an account
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}

export function RegisterPage() {
  const navigate = useNavigate();
  const { setSession } = useAppState();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [department, setDepartment] = useState('');
  const [password, setPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (name.trim().length < 2) {
      setError('Full name must be at least 2 characters.');
      return;
    }
    if (!email.trim() || !email.includes('@')) {
      setError('Please enter a valid institutional email.');
      return;
    }
    if (password.length < 8) {
      setError('Password must be at least 8 characters.');
      return;
    }
    setLoading(true);
    setError('');
    try {
      const res = await api.auth.register({
        full_name: name.trim(),
        email: email.trim(),
        password,
        department: department.trim() || 'General',
      });
      setSession(res.access_token, res.refresh_token, res.user);
      navigate('/org');
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : 'Registration failed. Please verify your connection and try again.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="ambient-canvas flex min-h-[100dvh] flex-col items-center justify-center px-4 py-10">
      <div className="w-full max-w-md space-y-6">
        <div className="flex justify-center">
          <Link to="/" aria-label="Magic Approvals home">
            <BrandMark />
          </Link>
        </div>

        <div className="liquid-glass-strong rounded-2xl p-6 sm:p-8">
          <h1 className="text-xl font-semibold tracking-tight text-[var(--ink)]">
            Create your account
          </h1>
          <p className="mt-1 text-xs text-[var(--ink-secondary)]">
            Register with your institutional email to start managing approvals.
          </p>

          {error && (
            <div className="mt-4">
              <InlineError message={error} />
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-5 space-y-3.5">
            <div>
              <label
                htmlFor="reg-name"
                className="block text-xs font-medium text-[var(--ink-secondary)] mb-1"
              >
                Full Name
              </label>
              <input
                id="reg-name"
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Your full name"
                className="h-10 w-full rounded-xl border border-[var(--line-strong)] bg-[var(--surface)] px-3.5 text-sm text-[var(--ink)] focus:border-[var(--brand)] focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="reg-email"
                className="block text-xs font-medium text-[var(--ink-secondary)] mb-1"
              >
                Institutional Email
              </label>
              <input
                id="reg-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@institute.edu.in"
                className="h-10 w-full rounded-xl border border-[var(--line-strong)] bg-[var(--surface)] px-3.5 text-sm text-[var(--ink)] focus:border-[var(--brand)] focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="reg-dept"
                className="block text-xs font-medium text-[var(--ink-secondary)] mb-1"
              >
                Department or Club
              </label>
              <input
                id="reg-dept"
                type="text"
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
                placeholder="e.g., Computer Science & Engineering"
                className="h-10 w-full rounded-xl border border-[var(--line-strong)] bg-[var(--surface)] px-3.5 text-sm text-[var(--ink)] focus:border-[var(--brand)] focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="reg-password"
                className="block text-xs font-medium text-[var(--ink-secondary)] mb-1"
              >
                Password
              </label>
              <div className="relative">
                <input
                  id="reg-password"
                  type={showPw ? 'text' : 'password'}
                  required
                  minLength={8}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimum 8 characters"
                  className="h-10 w-full rounded-xl border border-[var(--line-strong)] bg-[var(--surface)] pl-3.5 pr-10 text-sm text-[var(--ink)] focus:border-[var(--brand)] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPw((v) => !v)}
                  aria-label={showPw ? 'Hide password' : 'Show password'}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[var(--ink-muted)]"
                >
                  {showPw ? <EyeSlash size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="mt-1 h-10 w-full rounded-xl bg-[var(--brand)] text-sm font-medium text-white hover:bg-[var(--brand-strong)] disabled:opacity-60 active:scale-[0.98] transition"
            >
              {loading ? 'Creating account...' : 'Create Account'}
            </button>
          </form>

          <p className="mt-4 text-center text-xs text-[var(--ink-secondary)]">
            Already have an account?{' '}
            <Link
              to="/login"
              className="font-medium text-[var(--brand)] hover:underline"
            >
              Sign In
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}

export function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setMessage('');
    try {
      const res = await api.auth.forgotPassword(email);
      setMessage(res.message);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to send reset request.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="ambient-canvas flex min-h-[100dvh] flex-col items-center justify-center px-4 py-10">
      <div className="w-full max-w-md space-y-6">
        <div className="flex justify-center">
          <Link to="/" aria-label="Magic Approvals home">
            <BrandMark />
          </Link>
        </div>
        <div className="liquid-glass-strong rounded-2xl p-6 sm:p-8">
          <h1 className="text-xl font-semibold text-[var(--ink)]">
            Reset your password
          </h1>
          <p className="mt-1 text-xs text-[var(--ink-secondary)]">
            Enter your institutional email to receive a password reset link.
          </p>
          {message && (
            <div className="mt-4 rounded-xl bg-[var(--success-soft)] px-3.5 py-2.5 text-xs text-[var(--success)]">
              {message}
            </div>
          )}
          {error && (
            <div className="mt-4">
              <InlineError message={error} />
            </div>
          )}
          <form onSubmit={handleSubmit} className="mt-4 space-y-4">
            <div>
              <label
                htmlFor="forgot-email"
                className="block text-xs font-medium text-[var(--ink-secondary)] mb-1"
              >
                Institutional Email
              </label>
              <input
                id="forgot-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="h-10 w-full rounded-xl border border-[var(--line-strong)] bg-[var(--surface)] px-3.5 text-sm text-[var(--ink)]"
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="h-10 w-full rounded-xl bg-[var(--brand)] text-sm font-medium text-white disabled:opacity-60"
            >
              {loading ? 'Sending...' : 'Send Reset Link'}
            </button>
          </form>
          <p className="mt-4 text-center text-xs">
            <Link to="/login" className="text-[var(--brand)] hover:underline">
              Back to Sign In
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}

export function ResetPasswordPage() {
  const [params] = useSearchParams();
  const token = params.get('token') || '';
  const [password, setPassword] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) {
      setError('Missing password reset token in URL.');
      return;
    }
    setLoading(true);
    setError('');
    try {
      const res = await api.auth.resetPassword(token, password);
      setMessage(res.message);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Password reset failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="ambient-canvas flex min-h-[100dvh] flex-col items-center justify-center px-4 py-10">
      <div className="w-full max-w-md space-y-6">
        <div className="flex justify-center">
          <Link to="/" aria-label="Magic Approvals home">
            <BrandMark />
          </Link>
        </div>
        <div className="liquid-glass-strong rounded-2xl p-6 sm:p-8">
          <h1 className="text-xl font-semibold text-[var(--ink)]">
            Set a new password
          </h1>
          {message && (
            <div className="mt-4 rounded-xl bg-[var(--success-soft)] px-3.5 py-2.5 text-xs text-[var(--success)]">
              {message}{' '}
              <Link to="/login" className="font-semibold underline">
                Sign in now
              </Link>
            </div>
          )}
          {error && (
            <div className="mt-4">
              <InlineError message={error} />
            </div>
          )}
          <form onSubmit={handleSubmit} className="mt-4 space-y-4">
            <div>
              <label
                htmlFor="reset-pw"
                className="block text-xs font-medium text-[var(--ink-secondary)] mb-1"
              >
                New Password (min 8 chars)
              </label>
              <input
                id="reset-pw"
                type="password"
                minLength={8}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="h-10 w-full rounded-xl border border-[var(--line-strong)] bg-[var(--surface)] px-3.5 text-sm text-[var(--ink)]"
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="h-10 w-full rounded-xl bg-[var(--brand)] text-sm font-medium text-white disabled:opacity-60"
            >
              {loading ? 'Updating...' : 'Update Password'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
