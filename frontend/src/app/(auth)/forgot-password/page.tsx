'use client';
import { useState } from 'react';
import Link from 'next/link';
import { toast } from 'sonner';
import api from '../../../lib/api';
import { Button } from '../../../components/ui/button';
import { Input } from '../../../components/ui/input';
import { Label } from '../../../components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../../../components/ui/card';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    try {
      await api.post('/auth/forgot-password', { email });
      setSent(true);
    } catch {
      toast.error('Something went wrong. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <Card className="border-0 shadow-2xl bg-white/40 dark:bg-black/40 backdrop-blur-xl ring-1 ring-white/20 dark:ring-white/10 overflow-hidden relative">
      <div className="absolute inset-0 bg-gradient-to-b from-white/20 to-transparent pointer-events-none" />
      <CardHeader className="text-center pb-8 pt-8 relative z-10">
        <CardTitle className="text-3xl font-bold tracking-tight bg-gradient-to-br from-foreground to-foreground/60 bg-clip-text text-transparent">Reset Password</CardTitle>
        <CardDescription className="text-muted-foreground mt-2">
          {sent ? "If that email exists, we've sent a reset link." : 'Enter your email to receive a password reset link.'}
        </CardDescription>
      </CardHeader>
      {!sent && (
        <CardContent className="relative z-10 px-8 pb-8">
          <form onSubmit={handleSubmit} className="space-y-5">
            <div className="space-y-2 group">
              <Label htmlFor="email" className="text-sm font-medium group-focus-within:text-primary transition-colors">Email</Label>
              <Input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                className="bg-white/50 dark:bg-black/50 border-white/20 dark:border-white/10 focus-visible:ring-primary/50 transition-all shadow-sm"
              />
            </div>
            <Button type="submit" className="w-full mt-6 shadow-lg shadow-primary/25 hover:shadow-primary/40 hover:-translate-y-0.5 transition-all duration-300" disabled={loading}>
              {loading ? (
              <span className="flex items-center justify-center gap-2">
                <div className="w-4 h-4 rounded-full border-2 border-primary-foreground/30 border-t-primary-foreground animate-spin" />
                Sending...
              </span>
              ) : 'Send Reset Link'}
            </Button>
          </form>
          <div className="mt-6 pt-6 border-t border-border/40 text-center text-sm text-muted-foreground">
            <p>
              <Link href="/login" className="text-primary hover:text-primary/80 transition-colors hover:underline decoration-primary/30 underline-offset-4">Back to login</Link>
            </p>
          </div>
        </CardContent>
      )}
    </Card>
  );
}
