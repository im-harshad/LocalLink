import React, { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { INITIAL_MAHARASHTRA_LOCATIONS } from '@locallink/shared';
import { apiRequest } from '../../lib/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { Navbar } from '../../components/layout/Navbar';
import { Button } from '../../components/ui/Button';
import { Input, Select, Textarea } from '../../components/ui/Input';

export function LoginPage() {
  const { login } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const user = await login(email, password);
      showToast(`Welcome back, ${user.fullName}!`, 'success');
      if (user.role === 'ADMIN') navigate('/admin');
      else if (user.role === 'PROVIDER') navigate('/provider');
      else navigate('/customer');
    } catch (err) {
      showToast((err as Error).message, 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[var(--ll-bg)]">
      <Navbar />
      <div className="flex-1 flex items-center justify-center px-4 py-12">
        <div className="w-full max-w-md rounded-2xl border border-[var(--ll-border)] bg-white p-6 sm:p-8 shadow-sm">
          <h1 className="text-2xl font-bold text-[var(--ll-primary)]">Sign in to LocalLink</h1>
          <p className="mt-1 text-sm text-[var(--ll-text-muted)]">
            Access your customer, provider, or administrator dashboard.
          </p>

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <Input
              type="email"
              label="Email Address"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              placeholder="you@example.com"
            />
            <Input
              type="password"
              label="Password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              placeholder="••••••••"
            />
            <div className="flex justify-end">
              <Link to="/forgot-password" className="text-xs font-medium text-[var(--ll-secondary)] hover:underline">
                Forgot password?
              </Link>
            </div>
            <Button type="submit" className="w-full" loading={loading}>
              Sign In
            </Button>
          </form>

          <div className="mt-6 pt-5 border-t border-slate-100 text-center text-sm text-[var(--ll-text-muted)] space-y-2">
            <p>
              New customer?{' '}
              <Link to="/register/customer" className="font-semibold text-[var(--ll-secondary)] hover:underline">
                Create customer account
              </Link>
            </p>
            <p>
              Service professional?{' '}
              <Link to="/register/provider" className="font-semibold text-[var(--ll-secondary)] hover:underline">
                Register as a provider
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

export function RegisterCustomerPage() {
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [form, setForm] = useState({
    fullName: '',
    email: '',
    phone: '',
    password: '',
    city: 'Dombivli',
    locality: 'Dombivli East',
    pincode: '421201',
  });
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await apiRequest('/auth/register/customer', {
        method: 'POST',
        body: JSON.stringify(form),
      });
      showToast('Account created! Please sign in.', 'success');
      navigate('/login');
    } catch (err) {
      showToast((err as Error).message, 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[var(--ll-bg)]">
      <Navbar />
      <div className="flex-1 flex items-center justify-center px-4 py-12">
        <div className="w-full max-w-lg rounded-2xl border border-[var(--ll-border)] bg-white p-6 sm:p-8 shadow-sm">
          <h1 className="text-2xl font-bold text-[var(--ll-primary)]">Customer Registration</h1>
          <p className="mt-1 text-sm text-[var(--ll-text-muted)]">
            Book verified local professionals in minutes.
          </p>

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <Input
              label="Full Name"
              value={form.fullName}
              onChange={(e) => setForm({ ...form, fullName: e.target.value })}
              required
            />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Input
                type="email"
                label="Email Address"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                required
              />
              <Input
                label="Mobile Number (10 digits)"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                required
                placeholder="9876543210"
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <Select
                label="City"
                value={form.city}
                onChange={(e) => setForm({ ...form, city: e.target.value })}
              >
                {INITIAL_MAHARASHTRA_LOCATIONS.map((l) => (
                  <option key={l.city} value={l.city}>
                    {l.city}
                  </option>
                ))}
              </Select>
              <Input
                label="Locality"
                value={form.locality}
                onChange={(e) => setForm({ ...form, locality: e.target.value })}
              />
              <Input
                label="Pincode"
                value={form.pincode}
                onChange={(e) => setForm({ ...form, pincode: e.target.value })}
              />
            </div>
            <Input
              type="password"
              label="Password"
              hint="Min 8 chars with uppercase, lowercase, and number"
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              required
            />
            <Button type="submit" className="w-full" loading={loading}>
              Create Customer Account
            </Button>
          </form>
        </div>
      </div>
    </div>
  );
}

export function RegisterProviderPage() {
  const { showToast } = useToast();
  const navigate = useNavigate();
  const { data: catsRes } = useQuery({
    queryKey: ['categories'],
    queryFn: () => apiRequest<{ success: true; data: Array<{ id: string; name: string }> }>('/categories'),
  });

  const [form, setForm] = useState({
    fullName: '',
    email: '',
    phone: '',
    password: '',
    businessName: '',
    tagline: '',
    bio: '',
    experienceYears: '3',
    city: 'Dombivli',
    locality: 'Dombivli East',
    pincode: '421201',
    primaryCategoryId: '',
  });
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await apiRequest('/auth/register/provider', {
        method: 'POST',
        body: JSON.stringify({
          ...form,
          experienceYears: Number(form.experienceYears),
          primaryCategoryId: form.primaryCategoryId || catsRes?.data[0]?.id,
        }),
      });
      showToast('Provider account created! Sign in to submit verification documents.', 'success');
      navigate('/login');
    } catch (err) {
      showToast((err as Error).message, 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[var(--ll-bg)]">
      <Navbar />
      <div className="flex-1 flex items-center justify-center px-4 py-10">
        <div className="w-full max-w-2xl rounded-2xl border border-[var(--ll-border)] bg-white p-6 sm:p-8 shadow-sm">
          <h1 className="text-2xl font-bold text-[var(--ll-primary)]">Service Provider Registration</h1>
          <p className="mt-1 text-sm text-[var(--ll-text-muted)]">
            Create your professional storefront on LocalLink. Free plan included on signup.
          </p>

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Input
                label="Owner Full Name"
                value={form.fullName}
                onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                required
              />
              <Input
                label="Business Name"
                value={form.businessName}
                onChange={(e) => setForm({ ...form, businessName: e.target.value })}
                required
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Input
                type="email"
                label="Business Email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                required
              />
              <Input
                label="Mobile Number"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                required
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Select
                label="Primary Category"
                value={form.primaryCategoryId || catsRes?.data[0]?.id || ''}
                onChange={(e) => setForm({ ...form, primaryCategoryId: e.target.value })}
                required
              >
                {(catsRes?.data ?? []).map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </Select>
              <Input
                type="number"
                label="Years of Experience"
                min={0}
                max={60}
                value={form.experienceYears}
                onChange={(e) => setForm({ ...form, experienceYears: e.target.value })}
                required
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <Select
                label="City"
                value={form.city}
                onChange={(e) => setForm({ ...form, city: e.target.value })}
              >
                {INITIAL_MAHARASHTRA_LOCATIONS.map((l) => (
                  <option key={l.city} value={l.city}>
                    {l.city}
                  </option>
                ))}
              </Select>
              <Input
                label="Locality"
                value={form.locality}
                onChange={(e) => setForm({ ...form, locality: e.target.value })}
                required
              />
              <Input
                label="Pincode"
                value={form.pincode}
                onChange={(e) => setForm({ ...form, pincode: e.target.value })}
                required
              />
            </div>

            <Input
              label="Short Tagline"
              value={form.tagline}
              onChange={(e) => setForm({ ...form, tagline: e.target.value })}
              placeholder="e.g. Fast, reliable AC & appliance servicing"
            />
            <Textarea
              label="Business Bio (min 20 characters)"
              rows={3}
              value={form.bio}
              onChange={(e) => setForm({ ...form, bio: e.target.value })}
              required
            />
            <Input
              type="password"
              label="Password"
              hint="Min 8 chars with uppercase, lowercase, and number"
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              required
            />
            <Button type="submit" className="w-full" loading={loading}>
              Register Service Provider
            </Button>
          </form>
        </div>
      </div>
    </div>
  );
}

export function ForgotPasswordPage() {
  const { showToast } = useToast();
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiRequest('/auth/forgot-password', {
        method: 'POST',
        body: JSON.stringify({ email }),
      });
      setSent(true);
      showToast('If an account exists, a reset link has been sent.', 'success');
    } catch (err) {
      showToast((err as Error).message, 'error');
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[var(--ll-bg)]">
      <Navbar />
      <div className="flex-1 flex items-center justify-center px-4 py-12">
        <div className="w-full max-w-md rounded-2xl border border-[var(--ll-border)] bg-white p-6 shadow-sm">
          <h1 className="text-xl font-bold text-[var(--ll-primary)]">Password Recovery</h1>
          {sent ? (
            <p className="mt-3 text-sm text-slate-600">
              Check your email inbox (or development console logs) for your password reset link.
            </p>
          ) : (
            <form onSubmit={handleSubmit} className="mt-4 space-y-4">
              <Input
                type="email"
                label="Account Email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
              <Button type="submit" className="w-full">
                Send Reset Link
              </Button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}

export function ResetPasswordPage() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const { showToast } = useToast();
  const [password, setPassword] = useState('');
  const token = params.get('token') ?? '';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiRequest('/auth/reset-password', {
        method: 'POST',
        body: JSON.stringify({ token, password }),
      });
      showToast('Password updated! Please sign in.', 'success');
      navigate('/login');
    } catch (err) {
      showToast((err as Error).message, 'error');
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[var(--ll-bg)]">
      <Navbar />
      <div className="flex-1 flex items-center justify-center px-4 py-12">
        <div className="w-full max-w-md rounded-2xl border border-[var(--ll-border)] bg-white p-6 shadow-sm">
          <h1 className="text-xl font-bold text-[var(--ll-primary)]">Set New Password</h1>
          <form onSubmit={handleSubmit} className="mt-4 space-y-4">
            <Input
              type="password"
              label="New Password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
            <Button type="submit" className="w-full">
              Reset Password
            </Button>
          </form>
        </div>
      </div>
    </div>
  );
}

export function VerifyEmailPage() {
  const [params] = useSearchParams();
  const token = params.get('token') ?? '';
  const [status, setStatus] = useState<'idle' | 'done' | 'error'>('idle');

  const verifyNow = async () => {
    try {
      await apiRequest('/auth/verify-email', {
        method: 'POST',
        body: JSON.stringify({ token }),
      });
      setStatus('done');
    } catch {
      setStatus('error');
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[var(--ll-bg)]">
      <Navbar />
      <div className="flex-1 flex items-center justify-center px-4 py-12">
        <div className="w-full max-w-md rounded-2xl border border-[var(--ll-border)] bg-white p-6 shadow-sm text-center space-y-4">
          <h1 className="text-xl font-bold text-[var(--ll-primary)]">Email Verification</h1>
          {status === 'done' ? (
            <>
              <p className="text-sm text-emerald-700">Your email is verified!</p>
              <Link to="/login">
                <Button>Continue to Sign In</Button>
              </Link>
            </>
          ) : status === 'error' ? (
            <p className="text-sm text-red-600">Verification token is invalid or expired.</p>
          ) : (
            <Button onClick={verifyNow} disabled={!token}>
              Confirm Email Verification
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
