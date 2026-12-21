import React, { useState } from 'react';
import { BookOpen, Eye, EyeOff, Lock, Mail, User, Phone, MapPin, ArrowRight, ShieldCheck } from 'lucide-react';
import { useLibrary } from '../context/LibraryContext';
import { IMAGE_ASSETS } from '../data/seedData';
import type { RoleName } from '../types/library';

export const LoginPage: React.FC = () => {
  const { login, loginAsRole, loginWithGoogleAccount, registerAccount, db } = useLibrary();
  const [googleBusy, setGoogleBusy] = useState(false);
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState('admin@rosewoodlibrary.org');
  const [password, setPassword] = useState('RosewoodAdmin#2026');
  const [rememberMe, setRememberMe] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Registration fields
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (mode === 'login') {
      const res = login(email, password);
      if (!res.ok) setError(res.error ?? 'Sign in failed.');
    } else {
      const res = registerAccount(fullName, email, password, phone, address);
      if (!res.ok) setError(res.error ?? 'Registration failed.');
    }
  };

  const handleQuickRole = (role: RoleName) => {
    setError(null);
    loginAsRole(role);
  };

  return (
    <div className="min-h-screen bg-[#FFF9FB] flex items-center justify-center p-4 md:p-8">
      <div className="w-full max-w-5xl bg-white rounded-3xl border border-[#F0DCE5] shadow-[0_24px_60px_-24px_rgba(143,77,87,0.18)] overflow-hidden grid grid-cols-1 lg:grid-cols-12 items-stretch">
        {/* Left Editorial Hero Column */}
        <div className="relative lg:col-span-6 min-h-[300px] lg:min-h-[640px] flex flex-col justify-between p-8 md:p-10 text-white overflow-hidden">
          <img
            src={IMAGE_ASSETS.heroLibrary}
            alt="Sunlit interior of Libra Management System with blush velvet armchairs and walnut bookshelves"
            referrerPolicy="no-referrer"
            className="absolute inset-0 w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#24181E]/90 via-[#24181E]/45 to-[#24181E]/30" />

          <div className="relative z-10 flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-white/15 backdrop-blur-md border border-white/25 flex items-center justify-center">
              <BookOpen className="w-5 h-5 text-[#F4C6D7]" />
            </div>
            <span className="font-display text-2xl font-semibold tracking-tight whitespace-nowrap">
              Libra Management System
            </span>
          </div>

          <div className="relative z-10 space-y-5 max-w-md mt-12">
            <h1 className="font-display text-3xl md:text-4xl font-semibold leading-tight text-white">
              Graceful stewardship for every volume and reader.
            </h1>
            <p className="text-sm leading-relaxed text-white/85">
              A complete library management workspace uniting catalog curation, physical copy barcodes, circulation workflows, reservation queues, and Pakistani Rupee fine ledgers.
            </p>
            <div className="pt-4 border-t border-white/20 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-white/85 tabular-nums">
              <span>{db.books.length} curated books</span>
              <span aria-hidden="true">·</span>
              <span>{db.copies.length} physical copies</span>
              <span aria-hidden="true">·</span>
              <span>{db.members.length} registered members</span>
            </div>
          </div>
        </div>

        {/* Right Authentication Form Column */}
        <div className="lg:col-span-6 p-7 sm:p-10 md:p-12 flex flex-col justify-between bg-white">
          <div>
            {/* Mode Switcher */}
            <div className="inline-flex p-1 rounded-xl bg-[#FCEAF1] mb-7">
              <button
                type="button"
                onClick={() => { setMode('login'); setError(null); }}
                className={`px-5 py-2 text-xs font-semibold rounded-lg transition-all whitespace-nowrap cursor-pointer ${
                  mode === 'login' ? 'bg-white text-[#8F4D57] shadow-sm' : 'text-[#6F6976] hover:text-[#34313A]'
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('register');
                  setError(null);
                  setEmail('');
                  setPassword('');
                }}
                className={`px-5 py-2 text-xs font-semibold rounded-lg transition-all whitespace-nowrap cursor-pointer ${
                  mode === 'register' ? 'bg-white text-[#8F4D57] shadow-sm' : 'text-[#6F6976] hover:text-[#34313A]'
                }`}
              >
                Create Account
              </button>
            </div>

            <h2 className="font-display text-2xl md:text-3xl font-semibold text-[#34313A] mb-1.5">
              {mode === 'login' ? 'Welcome back' : 'Join Libra Management System'}
            </h2>
            <p className="text-sm text-[#6F6976] mb-6">
              {mode === 'login'
                ? 'Enter your credentials to open the management console.'
                : 'Register for a Regular membership to browse and reserve titles.'}
            </p>

            {error && (
              <div
                role="alert"
                className="mb-5 px-4 py-3 rounded-xl bg-[#FDF2F4] border border-[#EAB8C4] text-sm text-[#9E2A42]"
              >
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              {mode === 'register' && (
                <div>
                  <label htmlFor="auth-fullname" className="block text-xs font-semibold text-[#34313A] mb-1.5">
                    Full Name
                  </label>
                  <div className="relative">
                    <User className="w-4 h-4 text-[#85808A] absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      id="auth-fullname"
                      type="text"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="e.g. Ayesha Siddiqui"
                      required
                      className="w-full pl-10 pr-4 py-2.5 text-sm rounded-xl border border-[#F0DCE5] bg-[#FFF9FB] focus:bg-white focus:border-[#D98EAA] focus:outline-none transition-colors"
                    />
                  </div>
                </div>
              )}

              <div>
                <label htmlFor="auth-email" className="block text-xs font-semibold text-[#34313A] mb-1.5">
                  Email Address
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-[#85808A] absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    id="auth-email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@rosewoodlibrary.org"
                    required
                    className="w-full pl-10 pr-4 py-2.5 text-sm rounded-xl border border-[#F0DCE5] bg-[#FFF9FB] focus:bg-white focus:border-[#D98EAA] focus:outline-none transition-colors"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="auth-password" className="block text-xs font-semibold text-[#34313A] mb-1.5">
                  Password
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-[#85808A] absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    id="auth-password"
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={mode === 'login' ? 'Enter your password' : 'Minimum 8 characters'}
                    required
                    className="w-full pl-10 pr-11 py-2.5 text-sm rounded-xl border border-[#F0DCE5] bg-[#FFF9FB] focus:bg-white focus:border-[#D98EAA] focus:outline-none transition-colors"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-[#85808A] hover:text-[#34313A] p-1 cursor-pointer"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {mode === 'register' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="auth-phone" className="block text-xs font-semibold text-[#34313A] mb-1.5">
                      Phone Number
                    </label>
                    <div className="relative">
                      <Phone className="w-4 h-4 text-[#85808A] absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        id="auth-phone"
                        type="tel"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="+92 300 5550100"
                        className="w-full pl-9 pr-3 py-2.5 text-sm rounded-xl border border-[#F0DCE5] bg-[#FFF9FB] focus:bg-white focus:border-[#D98EAA] focus:outline-none"
                      />
                    </div>
                  </div>
                  <div>
                    <label htmlFor="auth-address" className="block text-xs font-semibold text-[#34313A] mb-1.5">
                      City / Address
                    </label>
                    <div className="relative">
                      <MapPin className="w-4 h-4 text-[#85808A] absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        id="auth-address"
                        type="text"
                        value={address}
                        onChange={(e) => setAddress(e.target.value)}
                        placeholder="Islamabad"
                        className="w-full pl-9 pr-3 py-2.5 text-sm rounded-xl border border-[#F0DCE5] bg-[#FFF9FB] focus:bg-white focus:border-[#D98EAA] focus:outline-none"
                      />
                    </div>
                  </div>
                </div>
              )}

              {mode === 'login' && (
                <div className="flex items-center justify-between pt-1">
                  <label className="inline-flex items-center gap-2 text-xs text-[#6F6976] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={rememberMe}
                      onChange={(e) => setRememberMe(e.target.checked)}
                      className="rounded border-[#D98EAA] accent-[#B76E79]"
                    />
                    Keep me signed in
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      setEmail('admin@rosewoodlibrary.org');
                      setPassword('RosewoodAdmin#2026');
                    }}
                    className="text-xs font-medium text-[#8F4D57] hover:underline cursor-pointer"
                  >
                    Fill admin demo
                  </button>
                </div>
              )}

              <button
                type="submit"
                className="w-full rose-gradient-btn py-3 px-5 rounded-xl text-sm font-semibold flex items-center justify-center gap-2 shadow-sm transition-transform active:scale-[0.99] cursor-pointer mt-2"
              >
                <span>{mode === 'login' ? 'Sign In to Libra Management System' : 'Create Member Account'}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>
          </div>

          {/* Google Sign-In & Demo Role Access */}
          <div className="mt-7 pt-5 border-t border-[#F0DCE5] space-y-4">
            <button
              type="button"
              disabled={googleBusy}
              onClick={async () => {
                setError(null);
                setGoogleBusy(true);
                const res = await loginWithGoogleAccount();
                setGoogleBusy(false);
                if (!res.ok) setError(res.error ?? 'Google sign-in failed.');
              }}
              className="w-full py-2.5 px-4 rounded-xl border border-[#F0DCE5] bg-white hover:bg-[#FFF5F9] text-xs font-semibold text-[#34313A] flex items-center justify-center gap-2.5 transition-colors disabled:opacity-50 cursor-pointer"
            >
              <svg className="w-4 h-4" viewBox="0 0 24 24" aria-hidden="true">
                <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
                <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
              </svg>
              <span>{googleBusy ? 'Signing in with Google…' : 'Continue with Google'}</span>
            </button>

            <div>
              <div className="flex items-center gap-2 text-xs font-medium text-[#6F6976] mb-2.5">
                <ShieldCheck className="w-3.5 h-3.5 text-[#B76E79]" />
                <span>Quick workspace preview by role</span>
              </div>
              <div className="grid grid-cols-3 gap-2.5">
                {(['Admin', 'Librarian', 'Member'] as RoleName[]).map((role) => (
                  <button
                    key={role}
                    type="button"
                    onClick={() => handleQuickRole(role)}
                    className="py-2.5 px-3 rounded-xl border border-[#F0DCE5] bg-[#FFF9FB] hover:bg-[#FCEAF1] hover:border-[#D98EAA] text-xs font-semibold text-[#34313A] transition-colors cursor-pointer"
                  >
                    {role}
                  </button>
                ))}
              </div>
            </div>
            <p className="text-[11px] text-[#6F6976] leading-relaxed">
              Sign in with Google to sync records with Cloud Firestore, or explore immediately with demo role buttons. The Flask-SQLAlchemy PostgreSQL backend lives in <span className="font-mono text-[#8F4D57]">rosewood_library/</span>.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
