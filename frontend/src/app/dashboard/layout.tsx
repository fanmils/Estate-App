'use client';
import { useEffect, useState } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import Link from 'next/link';
import { useAuthStore } from '../../store/auth.store';
import { Button } from '../../components/ui/button';
import api from '../../lib/api';
import { 
  Home, Megaphone, Calendar, Wrench, Users, Car, ShoppingBag, 
  CarFront, MessageSquare, CreditCard, User, Shield, 
  Building, CheckSquare, BarChart3, LogOut, ChevronDown, MapPin
} from 'lucide-react';

interface Estate {
  id: string;
  name: string;
  role: string;
}

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const { user, isAuthenticated, logout } = useAuthStore();
  const [estates, setEstates] = useState<Estate[]>([]);
  const [activeEstate, setActiveEstate] = useState<Estate | null>(null);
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
      return;
    }
    if (user?.role === 'SUPER_ADMIN') {
      router.replace('/admin');
      return;
    }
    api.get('/residents/me').then((res) => {
      const estateList: Estate[] = res.data.estates;
      setEstates(estateList);
      if (estateList.length > 0 && !activeEstate) {
        const saved = localStorage.getItem('activeEstateId');
        const found = estateList.find((e) => e.id === saved) || estateList[0];
        setActiveEstate(found);
        localStorage.setItem('activeEstateId', found.id);
      }
    }).catch(() => {});
  }, [hydrated, isAuthenticated, user, router]);

  if (!hydrated || !user) return null;

  const isAdmin = activeEstate?.role === 'ESTATE_ADMIN' || user.role === 'SUPER_ADMIN';
  const estateId = activeEstate?.id;

  const navLinks = [
    { href: '/dashboard', label: 'Home', icon: Home },
    { href: '/dashboard/announcements', label: 'Announcements', icon: Megaphone },
    { href: '/dashboard/events', label: 'Events', icon: Calendar },
    { href: '/dashboard/maintenance', label: 'Maintenance', icon: Wrench },
    { href: '/dashboard/visitors', label: 'Visitors', icon: Users },
    { href: '/dashboard/vehicles', label: 'Vehicles', icon: Car },
    { href: '/dashboard/marketplace', label: 'Marketplace', icon: ShoppingBag },
    { href: '/dashboard/rides', label: 'Rides', icon: CarFront },
    { href: '/dashboard/chat', label: 'Chat', icon: MessageSquare },
    { href: '/dashboard/billing', label: 'Billing', icon: CreditCard },
    { href: '/dashboard/profile', label: 'Profile', icon: User },
  ];

  const adminLinks = isAdmin ? [
    { href: '/dashboard/admin', label: 'Overview', icon: Shield },
    { href: '/dashboard/admin/residents', label: 'Residents', icon: Users },
    { href: '/dashboard/admin/houses', label: 'Houses', icon: Building },
    { href: '/dashboard/admin/announcements', label: 'Announce', icon: Megaphone },
    { href: '/dashboard/admin/marketplace', label: 'Approvals', icon: CheckSquare },
    { href: '/dashboard/admin/billing', label: 'Billing', icon: CreditCard },
    { href: '/dashboard/admin/analytics', label: 'Analytics', icon: BarChart3 },
  ] : [];

  return (
    <div className="min-h-screen bg-background flex overflow-hidden">
      {/* Decorative background blobs */}
      <div className="fixed top-[-10%] left-[-10%] w-[40%] h-[40%] rounded-full bg-primary/10 blur-[120px] pointer-events-none z-0" />
      <div className="fixed bottom-[-10%] right-[-10%] w-[30%] h-[30%] rounded-full bg-violet-500/10 blur-[100px] pointer-events-none z-0" />

      {/* Sidebar */}
      <aside className="relative z-10 w-64 bg-card/60 backdrop-blur-2xl border-r border-border/40 flex-shrink-0 flex flex-col shadow-2xl shadow-primary/5">
        <div className="p-6 border-b border-border/40 flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary to-violet-600 flex items-center justify-center shadow-lg shadow-primary/20">
            <Building className="text-primary-foreground w-5 h-5" />
          </div>
          <div>
            <h1 className="font-bold text-lg tracking-tight bg-gradient-to-br from-foreground to-foreground/70 bg-clip-text text-transparent">EstateManager</h1>
            {activeEstate && (
              <p className="text-xs text-muted-foreground mt-0.5 truncate max-w-[140px] flex items-center gap-1">
                <MapPin className="w-3 h-3" />
                {activeEstate.name}
              </p>
            )}
          </div>
        </div>

        {estates.length > 1 && (
          <div className="px-4 pt-4">
            <div className="relative group">
              <select
                className="w-full text-sm bg-background/50 border border-border/50 rounded-lg pl-3 pr-8 py-2 appearance-none focus:outline-none focus:ring-2 focus:ring-primary/50 transition-all cursor-pointer"
                value={activeEstate?.id || ''}
                onChange={(e) => {
                  const found = estates.find((es) => es.id === e.target.value);
                  if (found) {
                    setActiveEstate(found);
                    localStorage.setItem('activeEstateId', found.id);
                  }
                }}
              >
                {estates.map((es) => (
                  <option key={es.id} value={es.id}>{es.name}</option>
                ))}
              </select>
              <ChevronDown className="absolute right-2.5 top-2.5 w-4 h-4 text-muted-foreground pointer-events-none group-hover:text-foreground transition-colors" />
            </div>
          </div>
        )}

        <nav className="flex-1 p-4 space-y-1.5 overflow-y-auto custom-scrollbar">
          {navLinks.map((link) => {
            const Icon = link.icon;
            const isActive = pathname === link.href;
            return (
              <Link
                key={link.href}
                href={estateId ? `${link.href}?estateId=${estateId}` : link.href}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-200 group ${
                  isActive
                    ? 'bg-primary/10 text-primary shadow-sm'
                    : 'text-muted-foreground hover:bg-muted/50 hover:text-foreground'
                }`}
              >
                <Icon className={`w-5 h-5 transition-colors ${isActive ? 'text-primary' : 'text-muted-foreground group-hover:text-foreground'}`} />
                {link.label}
              </Link>
            );
          })}

          {adminLinks.length > 0 && (
            <div className="mt-6">
              <div className="pt-2 pb-2 px-3 text-[10px] font-bold text-muted-foreground/70 uppercase tracking-widest flex items-center gap-2">
                <Shield className="w-3 h-3" />
                Admin Console
              </div>
              <div className="space-y-1.5 mt-1">
                {adminLinks.map((link) => {
                  const Icon = link.icon;
                  const isActive = pathname === link.href;
                  return (
                    <Link
                      key={link.href}
                      href={estateId ? `${link.href}?estateId=${estateId}` : link.href}
                      className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-200 group ${
                        isActive
                          ? 'bg-primary/10 text-primary shadow-sm'
                          : 'text-muted-foreground hover:bg-muted/50 hover:text-foreground'
                      }`}
                    >
                      <Icon className={`w-4 h-4 transition-colors ${isActive ? 'text-primary' : 'text-muted-foreground group-hover:text-foreground'}`} />
                      {link.label}
                    </Link>
                  );
                })}
              </div>
            </div>
          )}
        </nav>

        <div className="p-4 border-t border-border/40 bg-muted/20">
          <div className="flex items-center gap-3 px-2 mb-4">
            <div className="w-8 h-8 rounded-full bg-primary/20 flex items-center justify-center">
              <User className="w-4 h-4 text-primary" />
            </div>
            <div className="overflow-hidden">
              <p className="text-sm font-medium text-foreground truncate">{user.email}</p>
              <p className="text-xs text-muted-foreground truncate capitalize">{user.role.replace('_', ' ').toLowerCase()}</p>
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
            {pathname.split('/').pop()?.replace('-', ' ') || 'Dashboard'}
          </h2>
        </header>
        
        <div className="flex-1 overflow-auto p-8 custom-scrollbar">
          {estates.length === 0 && !pathname.includes('/profile') ? (
            <div className="max-w-md mx-auto mt-20 text-center animate-in fade-in slide-in-from-bottom-4 duration-500">
              <div className="w-20 h-20 bg-primary/10 rounded-full flex items-center justify-center mx-auto mb-6">
                <Building className="w-10 h-10 text-primary" />
              </div>
              <h2 className="text-2xl font-bold tracking-tight mb-3 text-foreground">Not part of any estate yet</h2>
              <p className="text-muted-foreground mb-8">Join an estate to access all features, connect with residents, and manage your property.</p>
              <Link href="/dashboard/profile">
                <Button className="shadow-lg shadow-primary/20 hover:-translate-y-0.5 transition-all">
                  Join an Estate
                  <svg className="w-4 h-4 ml-2" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14 5l7 7m0 0l-7 7m7-7H3" /></svg>
                </Button>
              </Link>
            </div>
          ) : (
            <div className="animate-in fade-in duration-500 h-full">
              {children}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
