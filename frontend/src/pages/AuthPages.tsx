import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { Eye, EyeSlash } from '@phosphor-icons/react';
import { BrandMark } from '../components/ui/BrandMark';
import { CustomDatePicker } from '../components/ui/CustomDatePicker';
import { InlineError } from '../components/ui/ErrorState';
import { useAppState } from '../context/AppStateContext';
import { api, ApiError } from '../lib/api';
import { calculateAgeFromDateKey, parseEventDateKeys } from '../utils/calendarDate';

function GoogleOAuthButton() {
  return (
    <div className="mt-4">
      <div className="relative flex items-center justify-center my-3">
        <div className="h-px w-full bg-[var(--line)]" />
        <span className="bg-[var(--surface)] px-2.5 text-[11px] font-medium text-[var(--ink-muted)] uppercase">
          or
        </span>
        <div className="h-px w-full bg-[var(--line)]" />
      </div>
      <a
        href={api.auth.googleLoginUrl()}
        className="flex h-10 w-full items-center justify-center gap-2.5 rounded-xl border border-[var(--line-strong)] bg-[var(--surface)] px-4 text-sm font-medium text-[var(--ink)] hover:bg-[var(--surface-subtle)] active:scale-[0.98] transition"
      >
        <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true">
          <path
            fill="#4285F4"
            d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
          />
          <path
            fill="#34A853"
            d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
          />
          <path
            fill="#FBBC05"
            d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
          />
          <path
            fill="#EA4335"
            d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
          />
        </svg>
        <span>Continue with Google</span>
      </a>
    </div>
  );
}

export function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const { setSession } = useAppState();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(
    () => (location.state as { notice?: string } | null)?.notice ?? ''
  );

  useEffect(() => {
    const oauthErr = searchParams.get('oauth_error');
    if (oauthErr) {
      setError(oauthErr);
      return;
    }
    const code = searchParams.get('oauth_code');
    if (!code) return;
    setLoading(true);
    setError('');
    api.auth
      .exchangeGoogleCode(code)
      .then((res) => {
        setSession(res.access_token, res.refresh_token, res.user);
        navigate('/org', { replace: true });
      })
      .catch((err) => {
        setError(err instanceof ApiError ? err.message : 'Google sign-in failed.');
      })
      .finally(() => setLoading(false));
  }, [searchParams, setSession, navigate]);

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

          <GoogleOAuthButton />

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
  const [dob, setDob] = useState('');
  const [acceptedTerms, setAcceptedTerms] = useState(false);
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
    const dobKeys = parseEventDateKeys(dob);
    const dobIso = dobKeys[0];
    if (!dobIso) {
      setError('Please select your Date of Birth.');
      return;
    }
    const age = calculateAgeFromDateKey(dobIso);
    if (age === null || age < 18) {
      setError('You must be 18 or older to consent.');
      return;
    }
    if (!acceptedTerms) {
      setError('You must confirm you are 18+ and agree to the Terms of Service and Privacy Policy.');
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
        date_of_birth: dobIso,
        accepted_terms: acceptedTerms,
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
              <label className="block text-xs font-medium text-[var(--ink-secondary)] mb-1">
                Date of Birth
              </label>
              <CustomDatePicker
                value={dob}
                onChange={setDob}
                placeholder="Select your date of birth"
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

            <label className="flex items-start gap-2.5 pt-1 text-xs text-[var(--ink-secondary)] cursor-pointer select-none">
              <input
                type="checkbox"
                checked={acceptedTerms}
                onChange={(e) => setAcceptedTerms(e.target.checked)}
                className="mt-0.5 h-4 w-4 rounded border-[var(--line-strong)] accent-[var(--brand)]"
              />
              <span>
                I am 18+ and I agree to the{' '}
                <Link
                  to="/terms-of-service"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-medium text-[var(--brand)] hover:underline"
                >
                  Terms of Service
                </Link>{' '}
                and{' '}
                <Link
                  to="/privacy-policy"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-medium text-[var(--brand)] hover:underline"
                >
                  Privacy Policy
                </Link>
                .
              </span>
            </label>

            <button
              type="submit"
              disabled={loading}
              className="mt-1 h-10 w-full rounded-xl bg-[var(--brand)] text-sm font-medium text-white hover:bg-[var(--brand-strong)] disabled:opacity-60 active:scale-[0.98] transition"
            >
              {loading ? 'Creating account...' : 'Create Account'}
            </button>
          </form>

          <GoogleOAuthButton />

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
