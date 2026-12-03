'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { loginAdmin } from '@/app/actions';

export default function AdminLoginForm() {
  const router = useRouter();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [authorized, setAuthorized] = useState<boolean | null>(null);

  useEffect(() => {
    const allowed = sessionStorage.getItem('allow_admin_access');
    if (allowed === 'true') {
      setAuthorized(true);
    } else {
      router.replace('/');
    }
  }, [router]);

  if (authorized === null) {
    return <div className="min-h-[calc(100vh-160px)]" />;
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const result = await loginAdmin(username, password);
      if (result.success) {
        sessionStorage.removeItem('allow_admin_access');
        window.location.reload();
      } else {
        setError(result.error || 'Failed to authenticate.');
      }
    } catch (err: any) {
      console.error(err);
      setError('An error occurred during authentication.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex items-center justify-center min-h-[calc(100vh-180px)] px-4">
      <div className="w-full max-w-md bg-[#101014] border border-white/[0.16] rounded-[4px] shadow-2xl p-8">
        <div className="mb-7 border-b border-white/[0.12] pb-6">
          <div className="inline-flex items-center gap-2 text-[11.5px] font-bold uppercase tracking-[0.12em] text-[#ff7a45] mb-2.5">
            <span className="w-2 h-2 rounded-full bg-[#ff7a45]" />
            RESTRICTED CONSOLE ACCESS
          </div>
          <h2
            className="text-[26px] font-extrabold text-white tracking-tight"
            style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}
          >
            Control Room Login
          </h2>
          <p className="text-[13.5px] text-zinc-300 mt-1.5">
            Authenticate to manage EcomStacks Directory
          </p>
        </div>

        {error && (
          <div className="flex items-start gap-2 bg-rose-500/15 border border-rose-500/40 text-rose-200 rounded-[3px] p-3 mb-5 text-[13px] font-medium">
            <span className="material-symbols-outlined text-[18px] shrink-0 mt-0.5 text-rose-300">error</span>
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="flex flex-col gap-5">
          <div className="flex flex-col gap-2">
            <label htmlFor="username" className="text-[12.5px] font-semibold tracking-wide text-zinc-200">
              Admin Username
            </label>
            <div className="relative flex items-center">
              <span className="material-symbols-outlined absolute left-3.5 text-[19px] text-zinc-400">person</span>
              <input
                id="username"
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="Enter username"
                required
                disabled={loading}
                className="w-full pl-11 pr-3.5 py-2.5 bg-[#09090c] border border-white/[0.18] rounded-[3px] text-white text-[14px] placeholder:text-zinc-400 focus:border-[#ff7a45] focus:outline-none transition-colors"
              />
            </div>
          </div>

          <div className="flex flex-col gap-2">
            <label htmlFor="password" className="text-[12.5px] font-semibold tracking-wide text-zinc-200">
              Password
            </label>
            <div className="relative flex items-center">
              <span className="material-symbols-outlined absolute left-3.5 text-[19px] text-zinc-400">lock</span>
              <input
                id="password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter password"
                required
                disabled={loading}
                className="w-full pl-11 pr-3.5 py-2.5 bg-[#09090c] border border-white/[0.18] rounded-[3px] text-white text-[14px] placeholder:text-zinc-400 focus:border-[#ff7a45] focus:outline-none transition-colors"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-white text-black hover:bg-zinc-200 py-3 rounded-[3px] text-[13.5px] font-bold uppercase tracking-[0.08em] transition-all active:scale-[0.99] flex items-center justify-center gap-2 disabled:opacity-60 disabled:cursor-not-allowed mt-2 cursor-pointer"
          >
            {loading ? (
              <>
                <svg className="animate-spin h-4 w-4 text-black" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                </svg>
                <span>Verifying...</span>
              </>
            ) : (
              <>
                <span>Access Control Room</span>
                <span className="material-symbols-outlined text-[18px]">arrow_forward</span>
              </>
            )}
          </button>
        </form>
      </div>
    </div>
  );
}
