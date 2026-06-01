'use client';
import { useState } from 'react';
import Link from 'next/link';
import { toast } from 'sonner';
import api from '../../../lib/api';
import { Button } from '../../../components/ui/button';
import { Input } from '../../../components/ui/input';
import { Label } from '../../../components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../../../components/ui/card';

export default function RegisterPage() {
  const [form, setForm] = useState({ email: '', password: '', phone: '' });
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);

  function update(field: string) {
    return (e: React.ChangeEvent<HTMLInputElement>) =>
      setForm((f) => ({ ...f, [field]: e.target.value }));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    try {
      await api.post('/auth/register', form);
      setDone(true);
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Registration failed');
    } finally {
      setLoading(false);
    }
  }

  if (done) {
    return (
      <Card className="border-0 shadow-2xl bg-white/40 dark:bg-black/40 backdrop-blur-xl ring-1 ring-white/20 dark:ring-white/10">
        <CardHeader className="text-center pt-8 pb-8">
          <CardTitle className="text-2xl font-bold text-primary">Check your email</CardTitle>
          <CardDescription className="mt-2 text-base">
            We sent a verification link to <strong className="text-foreground">{form.email}</strong>.<br/>Click it to activate your account.
          </CardDescription>
        </CardHeader>
      </Card>
    );
  }

  return (
    <Card className="border-0 shadow-2xl bg-white/40 dark:bg-black/40 backdrop-blur-xl ring-1 ring-white/20 dark:ring-white/10 overflow-hidden relative">
      <div className="absolute inset-0 bg-gradient-to-b from-white/20 to-transparent pointer-events-none" />
      <CardHeader className="text-center pb-8 pt-8 relative z-10">
        <CardTitle className="text-3xl font-bold tracking-tight bg-gradient-to-br from-foreground to-foreground/60 bg-clip-text text-transparent">Create Account</CardTitle>
        <CardDescription className="text-muted-foreground mt-2">Join your estate management platform</CardDescription>
      </CardHeader>
      <CardContent className="relative z-10 px-8 pb-8">
        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="space-y-2 group">
            <Label htmlFor="email" className="text-sm font-medium group-focus-within:text-primary transition-colors">Email</Label>
            <Input id="email" type="email" value={form.email} onChange={update('email')} required className="bg-white/50 dark:bg-black/50 border-white/20 dark:border-white/10 focus-visible:ring-primary/50 transition-all shadow-sm" />
          </div>
          <div className="space-y-2 group">
            <Label htmlFor="password" className="text-sm font-medium group-focus-within:text-primary transition-colors">Password</Label>
            <Input id="password" type="password" value={form.password} onChange={update('password')} required className="bg-white/50 dark:bg-black/50 border-white/20 dark:border-white/10 focus-visible:ring-primary/50 transition-all shadow-sm" />
            <p className="text-xs text-muted-foreground">Min 8 chars, must include uppercase, lowercase, number & special character</p>
          </div>
          <div className="space-y-2 group">
            <Label htmlFor="phone" className="text-sm font-medium group-focus-within:text-primary transition-colors">Phone (optional)</Label>
            <Input id="phone" type="tel" value={form.phone} onChange={update('phone')} className="bg-white/50 dark:bg-black/50 border-white/20 dark:border-white/10 focus-visible:ring-primary/50 transition-all shadow-sm" />
          </div>
          <Button type="submit" className="w-full mt-6 shadow-lg shadow-primary/25 hover:shadow-primary/40 hover:-translate-y-0.5 transition-all duration-300 group" disabled={loading}>
            {loading ? (
              <span className="flex items-center justify-center gap-2">
                <div className="w-4 h-4 rounded-full border-2 border-primary-foreground/30 border-t-primary-foreground animate-spin" />
                Creating account...
              </span>
            ) : 'Create Account'}
          </Button>
        </form>
        <div className="mt-6 pt-6 border-t border-border/40 text-center text-sm text-muted-foreground">
          <p>
            Already have an account?{' '}
            <Link href="/login" className="text-primary hover:text-primary/80 transition-colors hover:underline decoration-primary/30 underline-offset-4 font-medium">Sign in</Link>
          </p>
        </div>
      </CardContent>
    </Card>
  );
}
