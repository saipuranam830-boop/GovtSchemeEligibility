import { useEffect, useState } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { RefreshCw, CheckCircle2, AlertTriangle } from 'lucide-react';

export const DigiLockerCallbackPage = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const [status, setStatus] = useState('processing');
  const [message, setMessage] = useState('Completing official DigiLocker verification...');

  useEffect(() => {
    const code = searchParams.get('code');
    const state = searchParams.get('state');
    const error = searchParams.get('error') || searchParams.get('error_description');

    if (error) {
      setStatus('error');
      setMessage(decodeURIComponent(error));
      setTimeout(() => navigate('/dashboard?digilocker_error=' + encodeURIComponent(error)), 3000);
      return;
    }

    if (code && state) {
      // Forward to backend API callback
      window.location.href = `/api/digilocker/callback?code=${encodeURIComponent(code)}&state=${encodeURIComponent(state)}`;
      return;
    }

    // If redirected here after backend completion
    if (searchParams.get('digilocker') === 'success') {
      setStatus('success');
      setMessage('DigiLocker verification completed successfully! Updating welfare scheme eligibility...');
      setTimeout(() => navigate('/dashboard'), 2000);
    } else {
      navigate('/dashboard');
    }
  }, [searchParams, navigate]);

  return (
    <div className="min-h-[60vh] flex items-center justify-center p-4">
      <div className="max-w-md w-full p-8 rounded-2xl bg-white border border-slate-200 shadow-lg text-center space-y-4">
        {status === 'processing' && (
          <>
            <RefreshCw className="w-10 h-10 text-blue-900 animate-spin mx-auto" />
            <h2 className="text-base font-bold text-slate-900">Connecting to DigiLocker...</h2>
            <p className="text-xs text-slate-500">{message}</p>
          </>
        )}

        {status === 'success' && (
          <>
            <CheckCircle2 className="w-10 h-10 text-emerald-600 mx-auto" />
            <h2 className="text-base font-bold text-slate-900">Verification Successful</h2>
            <p className="text-xs text-emerald-700 font-medium">{message}</p>
          </>
        )}

        {status === 'error' && (
          <>
            <AlertTriangle className="w-10 h-10 text-red-600 mx-auto" />
            <h2 className="text-base font-bold text-slate-900">Verification Failed</h2>
            <p className="text-xs text-red-600 font-medium">{message}</p>
          </>
        )}
      </div>
    </div>
  );
};

export default DigiLockerCallbackPage;

