'use client';
import { useEffect, useState, Suspense } from 'react';
import { useRouter, usePathname, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { useAuthStore } from '../../store/auth.store';
import { Button } from '../../components/ui/button';
import api from '../../lib/api';

function VendorLayoutInner({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const estateId = searchParams.get('estateId') || '';
  const { user, isAuthenticated, logout } = useAuthStore();
  const [vendorStatus, setVendorStatus] = useState<'none' | 'pending' | 'active'>('none');
  const [loading, setLoading] = useState(true);
  const [registering, setRegistering] = useState(false);
  const [form, setForm] = useState({ businessName: '', description: '' });

  useEffect(() => {
    if (!isAuthenticated()) {
      router.replace('/login');
      return;
    }
    if (!estateId) { setLoading(false); return; }

    api.get(`/marketplace/vendors?estateId=${estateId}`)
      .then((res) => {
        const myVendor = res.data.find((v: any) => v.userId === user?.id);
        if (!myVendor) setVendorStatus('none');
        else if (myVendor.isActive) setVendorStatus('active');
        else setVendorStatus('pending');
      })
      .catch(() => setVendorStatus('none'))
      .finally(() => setLoading(false));
  }, [estateId, user]);

  async function register(e: React.FormEvent) {
    e.preventDefault();
    setRegistering(true);
    try {
      await api.post(`/marketplace/vendors/register?estateId=${estateId}`, form);
      setVendorStatus('pending');
    } catch (err: any) {
      alert(err.response?.data?.message || 'Registration failed');
    } finally {
      setRegistering(false);
    }
  }

  if (!user) return null;

  if (loading) return <div className="p-8 text-gray-400">Loading vendor info...</div>;

  const qs = estateId ? `?estateId=${estateId}` : '';

  if (vendorStatus === 'none') {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-white rounded-lg border p-6 space-y-4">
          <h1 className="text-xl font-bold">Become a Vendor</h1>
          <p className="text-sm text-gray-500">Register your business to start selling in your estate marketplace.</p>
          <form onSubmit={register} className="space-y-3">
            <input
              className="border rounded p-2 text-sm w-full"
              placeholder="Business name"
              value={form.businessName}
              onChange={(e) => setForm((f) => ({ ...f, businessName: e.target.value }))}
              required
            />
            <textarea
              className="border rounded p-2 text-sm w-full h-20 resize-none"
              placeholder="Short description (optional)"
              value={form.description}
              onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
            />
            <Button type="submit" disabled={registering} className="w-full">
              {registering ? 'Registering...' : 'Register as Vendor'}
            </Button>
          </form>
          <Link href={`/dashboard/marketplace${qs}`} className="text-sm text-blue-600 hover:underline block text-center">
            ← Back to Marketplace
          </Link>
        </div>
      </div>
    );
  }

  if (vendorStatus === 'pending') {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-white rounded-lg border p-6 text-center space-y-3">
          <p className="text-4xl">⏳</p>
          <h2 className="font-bold text-lg">Awaiting Approval</h2>
          <p className="text-sm text-gray-500">Your vendor application is under review by the estate admin. You'll receive a notification once approved.</p>
          <Link href={`/dashboard${qs}`} className="text-sm text-blue-600 hover:underline block">
            ← Back to Dashboard
          </Link>
        </div>
      </div>
    );
  }

  const navLinks = [
    { href: `/vendor/dashboard${qs}`, label: 'Dashboard' },
    { href: `/vendor/products${qs}`, label: 'Products' },
    { href: `/vendor/orders${qs}`, label: 'Orders' },
  ];

  return (
    <div className="min-h-screen bg-gray-50 flex">
      <aside className="w-52 bg-white border-r flex-shrink-0 flex flex-col">
        <div className="p-4 border-b">
          <span className="font-bold text-sm text-blue-600">Vendor Portal</span>
        </div>
        <nav className="flex-1 p-3 space-y-0.5">
          {navLinks.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className={`block px-3 py-2 rounded text-sm transition-colors ${
                pathname === link.href.split('?')[0]
                  ? 'bg-blue-50 text-blue-700 font-medium'
                  : 'text-gray-600 hover:bg-gray-100'
              }`}
            >
              {link.label}
            </Link>
          ))}
        </nav>
        <div className="p-3 border-t space-y-2">
          <Link href={`/dashboard/marketplace${qs}`} className="block text-xs text-gray-500 hover:underline">
            ← Back to Marketplace
          </Link>
          <p className="text-xs text-gray-400 truncate">{user.email}</p>
          <Button variant="outline" size="sm" className="w-full text-xs" onClick={logout}>
            Logout
          </Button>
        </div>
      </aside>
      <main className="flex-1 p-6 overflow-auto">{children}</main>
    </div>
  );
}

export default function VendorLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={<p className="text-gray-400 p-6">Loading...</p>}>
      <VendorLayoutInner>{children}</VendorLayoutInner>
    </Suspense>
  );
}
