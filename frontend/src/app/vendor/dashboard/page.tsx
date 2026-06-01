'use client';
import { useEffect, useState, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { toast } from 'sonner';
import api from '../../../lib/api';
import { Card, CardContent, CardHeader, CardTitle } from '../../../components/ui/card';
import { Badge } from '../../../components/ui/badge';

interface VendorStats {
  totalOrders: number;
  pendingOrders: number;
  revenue: number;
  totalProducts: number;
}

interface Order {
  id: string;
  status: string;
  total: number;
  createdAt: string;
  resident?: { email: string };
  items: { quantity: number; product: { name: string } }[];
}

function VendorDashboardPageInner() {
  const searchParams = useSearchParams();
  const estateId = searchParams.get('estateId') || '';
  const [orders, setOrders] = useState<Order[]>([]);
  const [products, setProducts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!estateId) return;
    Promise.all([
      api.get(`/marketplace/orders/vendor?estateId=${estateId}`),
      api.get(`/marketplace/products/mine?estateId=${estateId}`),
    ])
      .then(([ordersRes, productsRes]) => {
        setOrders(ordersRes.data);
        setProducts(productsRes.data);
      })
      .catch(() => toast.error('Failed to load dashboard'))
      .finally(() => setLoading(false));
  }, [estateId]);

  const todayStr = new Date().toDateString();
  const todayOrders = orders.filter((o) => new Date(o.createdAt).toDateString() === todayStr);
  const pendingOrders = orders.filter((o) => ['PENDING', 'CONFIRMED', 'PREPARING'].includes(o.status));
  const revenue = orders
    .filter((o) => o.status === 'DELIVERED')
    .reduce((sum, o) => sum + o.total, 0);

  const stats = [
    { label: 'Orders Today', value: todayOrders.length },
    { label: 'Pending Orders', value: pendingOrders.length },
    { label: 'Total Revenue', value: `₦${revenue.toLocaleString()}` },
    { label: 'Active Products', value: products.filter((p) => p.isActive).length },
  ];

  if (loading) return <p className="text-gray-400">Loading...</p>;

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Vendor Dashboard</h1>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {stats.map((s) => (
          <Card key={s.label}>
            <CardContent className="p-4">
              <p className="text-xs text-gray-500">{s.label}</p>
              <p className="text-2xl font-bold mt-1">{s.value}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      <div>
        <h2 className="text-base font-semibold mb-3">Recent Orders</h2>
        {orders.length === 0 ? (
          <Card>
            <CardContent className="py-8 text-center text-gray-400 text-sm">No orders yet.</CardContent>
          </Card>
        ) : (
          <div className="space-y-2">
            {orders.slice(0, 5).map((order) => (
              <Card key={order.id}>
                <CardContent className="p-3 flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium">
                      {order.items.map((i) => `${i.product.name} ×${i.quantity}`).join(', ')}
                    </p>
                    <p className="text-xs text-gray-400">{new Date(order.createdAt).toLocaleString()}</p>
                  </div>
                  <div className="text-right">
                    <Badge className="text-xs">{order.status}</Badge>
                    <p className="text-sm font-bold mt-1">₦{order.total.toLocaleString()}</p>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export default function VendorDashboardPage() {
  return (
    <Suspense fallback={<p className="text-gray-400 p-6">Loading...</p>}>
      <VendorDashboardPageInner />
    </Suspense>
  );
}
