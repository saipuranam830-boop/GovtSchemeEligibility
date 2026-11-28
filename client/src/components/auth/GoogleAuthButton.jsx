import { useState, useEffect, useRef } from 'react';
import { useAuth } from '../../context/AuthContext';

export const GoogleAuthButton = ({ mode = 'signup', onSuccess, onError }) => {
  const { googleLogin } = useAuth();
  const [loading, setLoading] = useState(false);
  const [showConfigModal, setShowConfigModal] = useState(false);
  const [testEmail, setTestEmail] = useState('');
  const [testName, setTestName] = useState('');
  const googleBtnRef = useRef(null);

  const clientId = import.meta.env.VITE_GOOGLE_CLIENT_ID;

  useEffect(() => {
    // If Client ID exists, load Google Identity Services
    if (clientId && clientId.trim() !== '') {
      const scriptId = 'google-gsi-script';
      if (!document.getElementById(scriptId)) {
        const script = document.createElement('script');
        script.id = scriptId;
        script.src = 'https://accounts.google.com/gsi/client';
        script.async = true;
        script.defer = true;
        script.onload = initializeGoogleGSI;
        document.body.appendChild(script);
      } else if (window.google?.accounts?.id) {
        initializeGoogleGSI();
      }
    }
  }, [clientId]);

  const initializeGoogleGSI = () => {
    if (!window.google?.accounts?.id || !clientId) return;

    try {
      window.google.accounts.id.initialize({
        client_id: clientId,
        callback: handleGoogleCredentialResponse,
        auto_select: false,
        cancel_on_tap_outside: true,
      });

      if (googleBtnRef.current) {
        window.google.accounts.id.renderButton(googleBtnRef.current, {
          theme: 'outline',
          size: 'large',
          width: '100%',
          text: mode === 'signup' ? 'signup_with' : 'signin_with',
          shape: 'rectangular',
          logo_alignment: 'left',
        });
      }
    } catch (e) {
      console.warn('Google GSI initialization error:', e);
    }
  };

  const handleGoogleCredentialResponse = async (response) => {
    if (!response.credential) return;
    setLoading(true);
    try {
      await googleLogin({ credential: response.credential });
      onSuccess?.();
    } catch (err) {
      console.error('Google Sign-in failed:', err);
      onError?.(err.message || 'Google authentication failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleClick = () => {
    if (clientId && clientId.trim() !== '') {
      // Trigger Google Identity Services One-Tap prompt
      try {
        window.google?.accounts?.id?.prompt();
      } catch (e) {
        console.warn('Google prompt error:', e);
      }
    } else {
      // Informative modal to configure or quickly test Google Sign-Up
      setShowConfigModal(true);
    }
  };

  const handleTestGoogleSignup = async (e) => {
    e.preventDefault();
    if (!testEmail || !testEmail.includes('@')) {
      alert('Please enter a valid Google email address.');
      return;
    }

    setLoading(true);
    try {
      await googleLogin({
        userInfo: {
          email: testEmail.trim().toLowerCase(),
          name: testName.trim() || testEmail.split('@')[0],
          picture: 'https://lh3.googleusercontent.com/a/default-user=s96-c',
        },
      });
      setShowConfigModal(false);
      onSuccess?.();
    } catch (err) {
      onError?.(err.message || 'Google Signup failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="w-full">
      {/* Container for Official Google Rendered Button if Client ID is configured */}
      {clientId && <div ref={googleBtnRef} className="w-full flex justify-center mb-1" />}

      {/* Styled Interactive Google Button */}
      {(!clientId || !window.google?.accounts?.id) && (
        <button
          type="button"
          onClick={handleClick}
          disabled={loading}
          className="w-full flex items-center justify-center gap-3 py-2.5 px-4 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 active:bg-slate-100 text-slate-700 font-semibold text-sm transition-all shadow-sm cursor-pointer disabled:opacity-50"
        >
          <svg className="w-5 h-5 shrink-0" viewBox="0 0 24 24">
            <path
              fill="#4285F4"
              d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
            />
            <path
              fill="#34A853"
              d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
            />
            <path
              fill="#FBBC05"
              d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
            />
            <path
              fill="#EA4335"
              d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
            />
          </svg>
          <span>
            {loading
              ? 'Connecting to Google...'
              : mode === 'signup'
              ? 'Sign up with Google'
              : 'Continue with Google'}
          </span>
        </button>
      )}

      {/* Google OAuth Configuration & Quick Test Modal */}
      {showConfigModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-fade-in">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-full bg-blue-50 flex items-center justify-center shrink-0">
                <svg className="w-6 h-6" viewBox="0 0 24 24">
                  <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                  <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                  <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" />
                  <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" />
                </svg>
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-900">Google Citizen Sign-Up</h3>
                <p className="text-xs text-slate-500">Fast 1-click citizen onboarding via Google</p>
              </div>
            </div>

            <p className="text-xs text-slate-600 mb-4 leading-relaxed">
              To connect official Google OAuth, set your <code className="bg-slate-100 px-1 py-0.5 rounded text-blue-900 font-mono text-[11px]">VITE_GOOGLE_CLIENT_ID</code> in <code className="bg-slate-100 px-1 py-0.5 rounded text-slate-800 font-mono text-[11px]">client/.env</code>.
              Or test instant Google account creation below:
            </p>

            <form onSubmit={handleTestGoogleSignup} className="space-y-3">
              <div>
                <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">
                  Google Account Email *
                </label>
                <input
                  type="email"
                  value={testEmail}
                  onChange={(e) => setTestEmail(e.target.value)}
                  placeholder="e.g. yourname@gmail.com"
                  className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 focus:ring-2 focus:ring-blue-600 focus:outline-none"
                  required
                  autoFocus
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">
                  Citizen Name (Optional)
                </label>
                <input
                  type="text"
                  value={testName}
                  onChange={(e) => setTestName(e.target.value)}
                  placeholder="e.g. Ramesh Kumar"
                  className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 focus:ring-2 focus:ring-blue-600 focus:outline-none"
                />
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowConfigModal(false)}
                  className="flex-1 py-2 px-3 rounded-lg border border-slate-300 text-slate-700 text-xs font-semibold hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="flex-1 py-2 px-3 rounded-lg bg-blue-900 hover:bg-blue-950 text-white text-xs font-bold shadow transition-all"
                >
                  {loading ? 'Creating...' : 'Continue with Google'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
