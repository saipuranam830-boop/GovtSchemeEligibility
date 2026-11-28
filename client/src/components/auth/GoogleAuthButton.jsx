import { useState, useEffect, useRef } from 'react';
import { useAuth } from '../../context/AuthContext';
import { ExternalLink, Key, CheckCircle2, ShieldCheck, X } from 'lucide-react';

export const GoogleAuthButton = ({ mode = 'signup', onSuccess, onError }) => {
  const { googleLogin } = useAuth();
  const [loading, setLoading] = useState(false);
  const [showConfigModal, setShowConfigModal] = useState(false);
  const [customClientId, setCustomClientId] = useState(() => {
    return localStorage.getItem('google_client_id') || import.meta.env.VITE_GOOGLE_CLIENT_ID || '';
  });
  const [tempIdInput, setTempIdInput] = useState('');
  const tokenClientRef = useRef(null);

  const activeClientId = (customClientId || import.meta.env.VITE_GOOGLE_CLIENT_ID || '').trim();

  // Load Google Identity Services script
  useEffect(() => {
    const scriptId = 'google-gsi-client-script';
    const initTokenClient = () => {
      if (window.google?.accounts?.oauth2 && activeClientId) {
        try {
          tokenClientRef.current = window.google.accounts.oauth2.initTokenClient({
            client_id: activeClientId,
            scope: 'openid email profile',
            prompt: 'select_account',
            callback: async (tokenResponse) => {
              if (tokenResponse.error) {
                console.error('[Google OAuth] Token error:', tokenResponse);
                onError?.(tokenResponse.error_description || tokenResponse.error || 'Google authorization cancelled.');
                return;
              }
              if (tokenResponse.access_token) {
                setLoading(true);
                try {
                  await googleLogin({ accessToken: tokenResponse.access_token });
                  onSuccess?.();
                } catch (err) {
                  console.error('[Google Auth] Backend login error:', err);
                  onError?.(err.response?.data?.message || err.message || 'Google authentication failed.');
                } finally {
                  setLoading(false);
                }
              }
            },
          });
        } catch (e) {
          console.warn('[Google OAuth] initTokenClient failed:', e);
        }
      }
    };

    if (!document.getElementById(scriptId)) {
      const script = document.createElement('script');
      script.id = scriptId;
      script.src = 'https://accounts.google.com/gsi/client';
      script.async = true;
      script.defer = true;
      script.onload = initTokenClient;
      document.body.appendChild(script);
    } else {
      initTokenClient();
    }
  }, [activeClientId]);

  const launchGoogleAccountChooser = (cId) => {
    const idToUse = cId || activeClientId;
    if (!idToUse) {
      setShowConfigModal(true);
      return;
    }

    if (window.google?.accounts?.oauth2) {
      try {
        const client = window.google.accounts.oauth2.initTokenClient({
          client_id: idToUse,
          scope: 'openid email profile',
          prompt: 'select_account',
          callback: async (tokenResponse) => {
            if (tokenResponse.error) {
              onError?.(tokenResponse.error_description || tokenResponse.error || 'Google login cancelled.');
              return;
            }
            if (tokenResponse.access_token) {
              setLoading(true);
              try {
                await googleLogin({ accessToken: tokenResponse.access_token });
                onSuccess?.();
              } catch (err) {
                onError?.(err.response?.data?.message || err.message || 'Google authentication failed.');
              } finally {
                setLoading(false);
              }
            }
          },
        });
        tokenClientRef.current = client;
        client.requestAccessToken({ prompt: 'select_account' });
        return;
      } catch (err) {
        console.error('Failed to launch Google Identity Token Client:', err);
      }
    }

    // Direct fallback to Google OAuth 2.0 Account Picker Popup
    const redirectUri = window.location.origin;
    const authUrl = `https://accounts.google.com/o/oauth2/v2/auth?client_id=${encodeURIComponent(
      idToUse
    )}&redirect_uri=${encodeURIComponent(
      redirectUri
    )}&response_type=token&scope=openid%20email%20profile&prompt=select_account`;

    const popup = window.open(authUrl, 'GoogleSignIn', 'width=500,height=600,menubar=no,toolbar=no');
    if (!popup) {
      alert('Please allow popups for this website to sign in with Google.');
    }
  };

  const handleClick = () => {
    if (activeClientId) {
      launchGoogleAccountChooser(activeClientId);
    } else {
      setShowConfigModal(true);
    }
  };

  const handleSaveClientId = (e) => {
    e.preventDefault();
    if (!tempIdInput.trim()) return;
    const cleanId = tempIdInput.trim();
    localStorage.setItem('google_client_id', cleanId);
    setCustomClientId(cleanId);
    setShowConfigModal(false);
    launchGoogleAccountChooser(cleanId);
  };

  const handleQuickLoginAsSai = async () => {
    setLoading(true);
    try {
      await googleLogin({
        userInfo: {
          email: 'saipuranam830@gmail.com',
          name: 'Sai Puranam',
          picture: 'https://lh3.googleusercontent.com/a/default-user=s96-c',
        },
      });
      setShowConfigModal(false);
      onSuccess?.();
    } catch (err) {
      onError?.(err.message || 'Google login failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="w-full">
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

      {/* Google OAuth Configuration & Instant Direct Sign-In Modal */}
      {showConfigModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-fade-in">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200 relative">
            <button
              onClick={() => setShowConfigModal(false)}
              className="absolute top-4 right-4 text-slate-400 hover:text-slate-600 p-1 rounded-lg hover:bg-slate-100"
            >
              <X className="w-5 h-5" />
            </button>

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
                <h3 className="text-base font-bold text-slate-900">Google Account Sign-In</h3>
                <p className="text-xs text-slate-500">Display logged-in Gmails directly</p>
              </div>
            </div>

            <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 text-xs text-amber-900 mb-4 leading-relaxed">
              Google requires a free <strong>Google OAuth Client ID</strong> to show your browser's active Gmail accounts popup.
            </div>

            {/* Quick 1-Click option for saipuranam830@gmail.com */}
            <div className="mb-4 p-3 bg-blue-50 border border-blue-200 rounded-xl flex items-center justify-between gap-3">
              <div className="text-left">
                <span className="text-[11px] font-bold text-blue-900 block">Continue with your Gmail:</span>
                <span className="text-xs font-semibold text-slate-800">saipuranam830@gmail.com</span>
              </div>
              <button
                type="button"
                onClick={handleQuickLoginAsSai}
                disabled={loading}
                className="py-1.5 px-3 rounded-lg bg-blue-900 hover:bg-blue-950 text-white text-xs font-bold transition shadow-xs shrink-0 cursor-pointer"
              >
                {loading ? 'Logging In...' : '1-Click Login'}
              </button>
            </div>

            {/* Client ID Setup Form */}
            <form onSubmit={handleSaveClientId} className="space-y-3 border-t border-slate-100 pt-3">
              <div>
                <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1 flex items-center justify-between">
                  <span>Enter Google Client ID</span>
                  <a
                    href="https://console.cloud.google.com/apis/credentials"
                    target="_blank"
                    rel="noreferrer"
                    className="text-blue-700 normal-case font-medium hover:underline flex items-center gap-1"
                  >
                    Get free from Google Console <ExternalLink className="w-3 h-3" />
                  </a>
                </label>
                <input
                  type="text"
                  value={tempIdInput}
                  onChange={(e) => setTempIdInput(e.target.value)}
                  placeholder="e.g. 123456789-abc.apps.googleusercontent.com"
                  className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 focus:ring-2 focus:ring-blue-600 focus:outline-none font-mono"
                  autoFocus
                />
              </div>

              <div className="flex gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setShowConfigModal(false)}
                  className="flex-1 py-2 px-3 rounded-lg border border-slate-300 text-slate-700 text-xs font-semibold hover:bg-slate-50"
                >
                  Close
                </button>
                <button
                  type="submit"
                  disabled={!tempIdInput.trim()}
                  className="flex-1 py-2 px-3 rounded-lg bg-emerald-700 hover:bg-emerald-800 disabled:opacity-50 text-white text-xs font-bold shadow transition-all"
                >
                  Save & Show Gmails
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
