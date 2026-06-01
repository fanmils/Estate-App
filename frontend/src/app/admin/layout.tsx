'use client';
import { useEffect, useState } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import Link from 'next/link';
import { useAuthStore } from '../../store/auth.store';
import { Button } from '../../components/ui/button';
import { LayoutDashboard, Building2, ClipboardList, Shield, LogOut, User } from 'lucide-react';

const navLinks = [
  { href: '/admin', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/admin/estates', label: 'Estates', icon: Building2 },
  { href: '/admin/audit-logs', label: 'Audit Logs', icon: ClipboardList },
];

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const { user, isAuthenticated, logout } = useAuthStore();
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    if (useAuthStore.persist.hasHydrated()) {
      setHydrated(true);
    } else {
      return useAuthStore.persist.onFinishHydration(() => setHydrated(true));
    }
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    if (!isAuthenticated()) {
      router.replace('/login');
    } else if (user?.role !== 'SUPER_ADMIN') {
      router.replace('/dashboard');
    }
  }, [hydrated, isAuthenticated, user, router]);

  if (!hydrated || !user || user.role !== 'SUPER_ADMIN') return null;

  return (
    <div className="min-h-screen bg-background flex overflow-hidden">
      {/* Decorative background blobs */}
      <div className="fixed top-[-10%] left-[-10%] w-[40%] h-[40%] rounded-full bg-primary/10 blur-[120px] pointer-events-none z-0" />
      <div className="fixed bottom-[-10%] right-[-10%] w-[30%] h-[30%] rounded-full bg-blue-500/10 blur-[100px] pointer-events-none z-0" />

      {/* Sidebar */}
      <aside className="relative z-10 w-64 bg-card/60 backdrop-blur-2xl border-r border-border/40 flex-shrink-0 flex flex-col shadow-2xl shadow-primary/5">
        <div className="p-6 border-b border-border/40 flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center shadow-lg shadow-blue-500/20">
            <Shield className="text-white w-5 h-5" />
          </div>
          <div>
            <h1 className="font-bold text-lg tracking-tight bg-gradient-to-br from-foreground to-foreground/70 bg-clip-text text-transparent">EstateManager</h1>
            <p className="text-xs text-muted-foreground mt-0.5 font-medium tracking-wide">SUPER ADMIN</p>
          </div>
        </div>

        <nav className="flex-1 p-4 space-y-1.5 overflow-y-auto custom-scrollbar mt-2">
          {navLinks.map((link) => {
            const Icon = link.icon;
            const isActive = pathname === link.href;
            return (
              <Link
                key={link.href}
                href={link.href}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-200 group ${
                  isActive
                    ? 'bg-blue-500/10 text-blue-600 dark:text-blue-400 shadow-sm'
                    : 'text-muted-foreground hover:bg-muted/50 hover:text-foreground'
                }`}
              >
                <Icon className={`w-5 h-5 transition-colors ${isActive ? 'text-blue-600 dark:text-blue-400' : 'text-muted-foreground group-hover:text-foreground'}`} />
                {link.label}
              </Link>
            );
          })}
        </nav>

        <div className="p-4 border-t border-border/40 bg-muted/20">
          <div className="flex items-center gap-3 px-2 mb-4">
            <div className="w-8 h-8 rounded-full bg-blue-500/20 flex items-center justify-center">
              <User className="w-4 h-4 text-blue-600 dark:text-blue-400" />
            </div>
            <div className="overflow-hidden">
              <p className="text-sm font-medium text-foreground truncate">{user.email}</p>
              <p className="text-xs text-muted-foreground truncate capitalize">System Administrator</p>
            </div>
          </div>
          <Button variant="outline" className="w-full bg-background/50 border-border/50 hover:bg-destructive/10 hover:text-destructive hover:border-destructive/30 transition-all group" onClick={logout}>
            <LogOut className="w-4 h-4 mr-2 opacity-70 group-hover:opacity-100 transition-opacity" />
            Sign out
          </Button>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="relative z-10 flex-1 flex flex-col h-screen overflow-hidden">
        <header className="h-16 flex-shrink-0 flex items-center px-8 border-b border-border/40 bg-card/40 backdrop-blur-md">
          <h2 className="text-lg font-semibold tracking-tight text-foreground capitalize">
            {pathname === '/admin' ? 'Dashboard' : pathname.split('/').pop()?.replace('-', ' ')}
          </h2>
        </header>
        
        <div className="flex-1 overflow-auto p-8 custom-scrollbar">
          <div className="animate-in fade-in duration-500 h-full">
            {children}
          </div>
        </div>
      </main>
    </div>
  );
}
