'use client';
import { useEffect, useState, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { toast } from 'sonner';
import api from '../../../../lib/api';
import { Button } from '../../../../components/ui/button';
import { Badge } from '../../../../components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '../../../../components/ui/card';

interface Vendor {
  id: string;
  businessName: string;
  description: string | null;
  isActive: boolean;
  createdAt: string;
  userId: string;
  _count?: { products: number };
  user?: { email: string };
}

function AdminMarketplacePageInner() {
  const searchParams = useSearchParams();
  const estateId = searchParams.get('estateId') || '';
  const [vendors, setVendors] = useState<Vendor[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<'all' | 'pending' | 'active'>('all');
  const [acting, setActing] = useState<string | null>(null);

  const load = () => {
    if (!estateId) return;
    api.get(`/estate-admin/vendors?estateId=${estateId}`)
      .then((res) => setVendors(res.data))
      .catch(() => toast.error('Failed to load vendors'))
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, [estateId]);

  async function setStatus(vendorId: string, approve: boolean) {
    setActing(vendorId);
    try {
      const action = approve ? 'approve' : 'suspend';
      await api.put(`/estate-admin/vendors/${vendorId}/${action}?estateId=${estateId}`);
      toast.success(`Vendor ${approve ? 'approved' : 'suspended'}`);
      load();
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Action failed');
    } finally {
      setActing(null);
    }
  }

  const filtered = vendors.filter((v) => {
    if (filter === 'pending') return !v.isActive;
    if (filter === 'active') return v.isActive;
    return true;
  });

  const pendingCount = vendors.filter((v) => !v.isActive).length;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">
          Vendor Management
          {pendingCount > 0 && (
            <Badge variant="destructive" className="ml-2 text-xs">{pendingCount} pending</Badge>
          )}
        </h1>
      </div>

      <div className="flex gap-2">
        {(['all', 'pending', 'active'] as const).map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`px-3 py-1 rounded text-sm border ${
              filter === f ? 'bg-blue-600 text-white border-blue-600' : 'bg-white text-gray-600 hover:border-blue-400'
            }`}
          >
            {f.charAt(0).toUpperCase() + f.slice(1)}
          </button>
        ))}
      </div>

      {loading ? (
        <p className="text-gray-400">Loading...</p>
      ) : filtered.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center text-gray-400">
            {filter === 'pending' ? 'No pending vendor applications.' : 'No vendors found.'}
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {filtered.map((vendor) => (
            <Card key={vendor.id}>
              <CardContent className="p-4">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-sm">{vendor.businessName}</span>
                      <Badge
                        variant={vendor.isActive ? 'default' : 'secondary'}
                        className="text-xs"
                      >
                        {vendor.isActive ? 'Active' : 'Pending'}
                      </Badge>
                    </div>
                    {vendor.description && (
                      <p className="text-xs text-gray-500 mt-0.5">{vendor.description}</p>
                    )}
                    <p className="text-xs text-gray-400 mt-1">
                      Joined {new Date(vendor.createdAt).toLocaleDateString()}
                      {vendor._count !== undefined && ` · ${vendor._count.products} product(s)`}
                    </p>
                  </div>
                  <div className="flex gap-2">
                    {!vendor.isActive ? (
                      <Button
                        size="sm"
                        disabled={acting === vendor.id}
                        onClick={() => setStatus(vendor.id, true)}
                      >
                        {acting === vendor.id ? '...' : 'Approve'}
                      </Button>
                    ) : (
                      <Button
                        size="sm"
                        variant="destructive"
                        disabled={acting === vendor.id}
                        onClick={() => setStatus(vendor.id, false)}
                      >
                        {acting === vendor.id ? '...' : 'Suspend'}
                      </Button>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

export default function AdminMarketplacePage() {
  return (
    <Suspense fallback={<p className="text-gray-400 p-6">Loading...</p>}>
      <AdminMarketplacePageInner />
    </Suspense>
  );
}
