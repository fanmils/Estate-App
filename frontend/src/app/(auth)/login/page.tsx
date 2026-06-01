'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { toast } from 'sonner';
import { useAuthStore } from '../../../store/auth.store';
import { Button } from '../../../components/ui/button';
import { Input } from '../../../components/ui/input';
import { Label } from '../../../components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../../../components/ui/card';

export default function LoginPage() {
  const router = useRouter();
  const { login, user } = useAuthStore();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    try {
      await login(email, password);
      const user = useAuthStore.getState().user;
      if (user?.mustChangePassword) router.replace('/change-password');
      else if (user?.role === 'SUPER_ADMIN') router.replace('/admin');
      else router.replace('/dashboard');
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Login failed');
    } finally {
      setLoading(false);
    }
  }

  return (
    <Card className="border-0 shadow-2xl bg-white/40 dark:bg-black/40 backdrop-blur-xl ring-1 ring-white/20 dark:ring-white/10 overflow-hidden relative">
      <div className="absolute inset-0 bg-gradient-to-b from-white/20 to-transparent pointer-events-none" />
      <CardHeader className="text-center pb-8 pt-8 relative z-10">
        <CardTitle className="text-3xl font-bold tracking-tight bg-gradient-to-br from-foreground to-foreground/60 bg-clip-text text-transparent">Sign In</CardTitle>
        <CardDescription className="text-muted-foreground mt-2">Enter your credentials to access your account</CardDescription>
      </CardHeader>
      <CardContent className="relative z-10 px-8 pb-8">
        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="space-y-2 group">
            <Label htmlFor="email" className="text-sm font-medium group-focus-within:text-primary transition-colors">Email</Label>
            <Input
              id="email"
              type="email"
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              className="bg-white/50 dark:bg-black/50 border-white/20 dark:border-white/10 focus-visible:ring-primary/50 transition-all shadow-sm"
            />
          </div>
          <div className="space-y-2 group">
            <Label htmlFor="password" className="text-sm font-medium group-focus-within:text-primary transition-colors">Password</Label>
            <Input
              id="password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              className="bg-white/50 dark:bg-black/50 border-white/20 dark:border-white/10 focus-visible:ring-primary/50 transition-all shadow-sm"
            />
          </div>
          <Button type="submit" className="w-full mt-6 shadow-lg shadow-primary/25 hover:shadow-primary/40 hover:-translate-y-0.5 transition-all duration-300 group" disabled={loading}>
            {loading ? (
              <span className="flex items-center justify-center gap-2">
                <div className="w-4 h-4 rounded-full border-2 border-primary-foreground/30 border-t-primary-foreground animate-spin" />
                Signing in...
              </span>
            ) : (
              <span className="flex items-center justify-center gap-2 group-hover:gap-3 transition-all">
                Sign In
                <svg className="w-4 h-4 opacity-70 group-hover:opacity-100 transition-opacity" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14 5l7 7m0 0l-7 7m7-7H3" /></svg>
              </span>
            )}
          </Button>
        </form>
        <div className="mt-6 pt-6 border-t border-border/40 text-center text-sm text-muted-foreground space-y-3">
          <p>
            <Link href="/forgot-password" className="text-primary hover:text-primary/80 transition-colors hover:underline decoration-primary/30 underline-offset-4">
              Forgot password?
            </Link>
          </p>
          <p>
            Don&apos;t have an account?{' '}
            <Link href="/register" className="text-primary hover:text-primary/80 transition-colors hover:underline decoration-primary/30 underline-offset-4 font-medium">
              Register
            </Link>
          </p>
        </div>
      </CardContent>
    </Card>
  );
}
