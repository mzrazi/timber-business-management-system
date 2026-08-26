'use client';

import React, { useState, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { Trees, Lock, User, AlertCircle, Eye, EyeOff } from 'lucide-react';

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const callbackUrl = searchParams.get('callbackUrl') || '/';

  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!username.trim() || !password) {
      setError('Please enter both username and password.');
      return;
    }

    setIsLoading(true);

    try {
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password }),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        setError(data.error || 'Invalid credentials. Please check and try again.');
        setIsLoading(false);
        return;
      }

      // Successful login
      router.push(callbackUrl);
      router.refresh();
    } catch (err: any) {
      console.error('Login network error:', err);
      setError('A network or server error occurred. Please try again.');
      setIsLoading(false);
    }
  };

  return (
    <Card className="border-stone-300 shadow-lg bg-white/95 backdrop-blur">
      <CardHeader className="space-y-1 pb-4">
        <CardTitle className="text-lg font-semibold text-stone-900">
          Business Login
        </CardTitle>
        <CardDescription className="text-xs text-stone-500">
          Enter your shared owner/partner credentials to access the business dashboard.
        </CardDescription>
      </CardHeader>

      <CardContent>
        {error && (
          <div className="mb-5 p-3.5 rounded-lg bg-red-50 border border-red-200 text-red-700 text-sm flex items-start gap-2.5">
            <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="relative">
            <Input
              label="Username"
              id="username"
              name="username"
              type="text"
              autoComplete="username"
              placeholder="e.g. admin"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              disabled={isLoading}
              required
            />
            <User className="w-4 h-4 text-stone-400 absolute right-3.5 top-[38px] pointer-events-none" />
          </div>

          <div className="relative">
            <Input
              label="Password"
              id="password"
              name="password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="current-password"
              placeholder="Enter business password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              disabled={isLoading}
              required
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="text-stone-400 hover:text-stone-600 absolute right-3.5 top-[38px] p-0.5 rounded cursor-pointer"
              tabIndex={-1}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
            >
              {showPassword ? (
                <EyeOff className="w-4 h-4" />
              ) : (
                <Eye className="w-4 h-4" />
              )}
            </button>
          </div>

          <Button
            type="submit"
            variant="default"
            isLoading={isLoading}
            className="w-full mt-2 h-11 text-base font-medium"
          >
            <Lock className="w-4 h-4 mr-2" />
            Sign In to Dashboard
          </Button>
        </form>

        <div className="mt-6 pt-4 border-t border-stone-100 text-center">
          <p className="text-xs text-stone-400">
            Single shared business account • Kerala, India
          </p>
        </div>
      </CardContent>
    </Card>
  );
}

export default function LoginPage() {
  return (
    <div className="min-h-screen w-full bg-stone-100 flex flex-col justify-center items-center px-4 py-12">
      <div className="w-full max-w-md">
        {/* Branding Header */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-emerald-800 text-amber-100 shadow-md mb-4">
            <Trees className="w-9 h-9" />
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-stone-900">
            Timber Business System
          </h1>
          <p className="text-sm text-stone-600 mt-1">
            Private Inventory, Sales & GST Billing Portal
          </p>
        </div>

        <Suspense fallback={
          <Card className="p-8 text-center text-stone-500 text-sm">
            Loading login form...
          </Card>
        }>
          <LoginForm />
        </Suspense>
      </div>
    </div>
  );
}
