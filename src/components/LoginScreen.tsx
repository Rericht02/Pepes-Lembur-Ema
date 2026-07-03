import React from 'react';
import { googleSignIn } from '../firebase-auth';
import { Leaf, FileSpreadsheet, Lock } from 'lucide-react';

interface LoginScreenProps {
  onLoginSuccess: (user: any, token: string) => void;
  isLoggingIn: boolean;
  setIsLoggingIn: (val: boolean) => void;
  error: string | null;
  setError: (err: string | null) => void;
}

export default function LoginScreen({
  onLoginSuccess,
  isLoggingIn,
  setIsLoggingIn,
  error,
  setError
}: LoginScreenProps) {
  const handleLogin = async () => {
    setIsLoggingIn(true);
    setError(null);
    try {
      const result = await googleSignIn();
      if (result) {
        onLoginSuccess(result.user, result.accessToken);
      }
    } catch (err: any) {
      console.error('Google Sign-in failed:', err);
      setError('Gagal masuk dengan Google. Pastikan Anda menyetujui izin Google Sheets.');
    } finally {
      setIsLoggingIn(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F4F5F7] flex flex-col justify-center py-12 sm:px-6 lg:px-8">
      <div className="sm:mx-auto sm:w-full sm:max-w-md text-center">
        {/* Leaf brand icon */}
        <div className="mx-auto h-16 w-16 bg-orange-500 rounded-2xl flex items-center justify-center shadow-md shadow-orange-100">
          <Leaf className="h-9 w-9 text-white animate-pulse" />
        </div>
        <h2 className="mt-6 text-3xl font-extrabold text-slate-800 font-sans tracking-tight">
          PepesKU Finance
        </h2>
        <p className="mt-2 text-sm text-slate-500 max-w-sm mx-auto">
          Aplikasi Manajemen Keuangan & Stok UMKM Pepes Online Terintegrasi Google Sheets
        </p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md">
        <div className="bg-white py-8 px-4 shadow-sm border border-slate-100 rounded-2xl sm:px-10">
          <div className="space-y-6">
            <div className="bg-orange-50/55 rounded-xl p-4 border border-orange-100">
              <h3 className="text-sm font-semibold text-orange-950 flex items-center">
                <FileSpreadsheet className="h-4 w-4 mr-1.5 text-orange-600" />
                Sinkronisasi Spreadsheet
              </h3>
              <p className="text-xs text-orange-850 mt-1 leading-relaxed">
                Semua data penjualan, pengeluaran iklan, dan stok akan langsung terinput dan disinkronkan ke Google Sheets Anda secara real-time.
              </p>
            </div>

            {error && (
              <div className="bg-red-50 text-red-700 text-xs p-3 rounded-lg border border-red-100 leading-relaxed">
                {error}
              </div>
            )}

            <div className="flex justify-center">
              <button
                id="google-signin-btn"
                onClick={handleLogin}
                disabled={isLoggingIn}
                className="gsi-material-button w-full flex justify-center items-center py-2 px-4 border border-slate-200 rounded-xl shadow-sm bg-white text-sm font-medium text-slate-700 hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-orange-500 transition-all duration-200 disabled:opacity-50 cursor-pointer"
                style={{ height: '46px' }}
              >
                {isLoggingIn ? (
                  <div className="flex items-center space-x-2">
                    <svg className="animate-spin h-5 w-5 text-orange-500" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                    </svg>
                    <span className="text-slate-600">Menghubungkan...</span>
                  </div>
                ) : (
                  <div className="gsi-material-button-content-wrapper flex items-center justify-center space-x-3">
                    <div className="gsi-material-button-icon flex items-center">
                      <svg version="1.1" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" className="h-5 w-5" style={{ display: 'block' }}>
                        <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"></path>
                        <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"></path>
                        <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"></path>
                        <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"></path>
                        <path fill="none" d="M0 0h48v48H0z"></path>
                      </svg>
                    </div>
                    <span className="gsi-material-button-contents font-semibold text-slate-700 text-sm">Masuk dengan Google</span>
                  </div>
                )}
              </button>
            </div>
          </div>

          <div className="mt-8 pt-6 border-t border-slate-100 flex items-center justify-center text-xs text-slate-400">
            <Lock className="h-3.5 w-3.5 mr-1" />
            <span>Koneksi aman langsung ke Google Sheets API</span>
          </div>
        </div>
      </div>
    </div>
  );
}
