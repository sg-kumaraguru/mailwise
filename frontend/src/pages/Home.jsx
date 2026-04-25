import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { Mail, Sparkles, Shield } from "lucide-react";

export default function Home() {
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  const API_URL = import.meta.env.VITE_API_URL || "http://localhost:8000";

  useEffect(() => {
    if (user && !loading) {
      navigate("/dashboard");
    }
  }, [user, loading, navigate]);

  const handleGoogleLogin = () => {
    window.location.href = `${API_URL}/gmail/google`;
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-white">
        <div className="w-6 h-6 border-2 border-gray-300 border-t-gray-900 rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col items-center justify-center p-6 bg-[radial-gradient(#e5e7eb_1px,transparent_1px)] [background-size:16px_16px]">
      <div className="max-w-md w-full text-center space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-1000">
        <div className="flex justify-center">
          <div className="bg-white p-4 rounded-3xl shadow-sm ring-1 ring-gray-200">
            <Mail className="w-10 h-10 text-gray-900" />
          </div>
        </div>

        <div className="space-y-3">
          <h1 className="text-4xl font-bold tracking-tight text-gray-900">
            AI Workspace
          </h1>
        </div>

        <div className="flex flex-col gap-3">
          <button
            onClick={handleGoogleLogin}
            className="w-full bg-gray-900 text-white h-14 rounded-xl font-semibold text-lg flex items-center justify-center gap-3 hover:bg-gray-800 transition-all active:scale-[0.98] shadow-sm"
          >
            <svg className="w-5 h-5 bg-white rounded-full p-0.5" viewBox="0 0 24 24">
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
                d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
              />
              <path
                fill="#EA4335"
                d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
              />
            </svg>
            Continue with Google
          </button>
        </div>

        <div className="grid grid-cols-2 gap-4 text-left mt-8">
          <div className="p-4 bg-white/80 backdrop-blur-sm rounded-xl border border-gray-200 shadow-sm">
            <Sparkles className="w-5 h-5 text-gray-900 mb-2" />
            <div className="text-sm font-semibold text-gray-900">AI‑Driven</div>
            <div className="text-xs text-gray-500">Summaries & tasks</div>
          </div>
          <div className="p-4 bg-white/80 backdrop-blur-sm rounded-xl border border-gray-200 shadow-sm">
            <Shield className="w-5 h-5 text-gray-900 mb-2" />
            <div className="text-sm font-semibold text-gray-900">Secure</div>
            <div className="text-xs text-gray-500">Private sessions</div>
          </div>
        </div>
      </div>
    </div>
  );
}
