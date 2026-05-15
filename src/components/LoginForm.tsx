import React, { useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { LogIn, AlertCircle } from 'lucide-react';

const LoginForm: React.FC = () => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      const success = await login(username, password);
      if (!success) {
        setError('Invalid credentials or account is inactive');
      }
    } catch {
      setError('Login failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="min-h-screen flex items-center justify-center bg-no-repeat bg-center bg-cover relative"
      style={{
        backgroundImage:
          "url('https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&w=1500&q=80')",
      }}
    >
      <div className="absolute inset-0 bg-black/40 backdrop-blur-[2px]"></div>
      <div className="relative z-10 w-full max-w-md">
        <div className="rounded-2xl p-8 border border-white/30 bg-white/70 shadow-2xl backdrop-blur-lg">
          <div className="text-center mb-8">
            <div className="bg-white/80 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4 shadow-lg backdrop-blur">
              <LogIn className="w-8 h-8 text-indigo-600" />
            </div>
            <h2 className="text-3xl font-bold text-indigo-900 mb-2 drop-shadow">Welcome Back</h2>
            <p className="text-indigo-700">Sign in to your account</p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-7">
            <div className="relative">
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="peer w-full px-4 pt-6 pb-2 bg-transparent border-b-2 border-indigo-300 text-indigo-900 placeholder-transparent focus:outline-none focus:border-indigo-500 transition"
                placeholder="Username"
                required
                autoComplete="username"
              />
              <label className="absolute left-4 top-1.5 text-indigo-700 text-base pointer-events-none transition-all duration-200 peer-placeholder-shown:top-5 peer-placeholder-shown:text-base peer-focus:top-1.5 peer-focus:text-sm">
                Username
              </label>
            </div>
            <div className="relative">
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="peer w-full px-4 pt-6 pb-2 bg-transparent border-b-2 border-indigo-300 text-indigo-900 placeholder-transparent focus:outline-none focus:border-indigo-500 transition"
                placeholder="Password"
                required
                autoComplete="current-password"
              />
              <label className="absolute left-4 top-1.5 text-indigo-700 text-base pointer-events-none transition-all duration-200 peer-placeholder-shown:top-5 peer-placeholder-shown:text-base peer-focus:top-1.5 peer-focus:text-sm">
                Password
              </label>
            </div>

            {error && (
              <div className="flex items-center space-x-2 text-red-700 bg-red-100 p-3 rounded-lg">
                <AlertCircle className="w-5 h-5" />
                <span className="text-sm">{error}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-indigo-600 text-white font-bold py-3 px-4 rounded-lg shadow hover:bg-indigo-700 focus:ring-2 focus:ring-indigo-400 focus:ring-offset-2 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? 'Signing in...' : 'Sign In'}
            </button>
          </form>

          
          </div>
        </div>
      </div>
   
  );
};

export default LoginForm;