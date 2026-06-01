'use client';
import { useEffect, useState, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { toast } from 'sonner';
import api from '../../../lib/api';
import { Badge } from '../../../components/ui/badge';
import { Card, CardContent } from '../../../components/ui/card';

interface OrderItem {
  id: string;
  quantity: number;
  priceAtOrder: number;
  product: { name: string };
}

interface Order {
  id: string;
  status: string;
  total: number;
  deliveryAddress: string | null;
  createdAt: string;
  items: OrderItem[];
}

const STATUS_FLOW = ['PENDING', 'CONFIRMED', 'PREPARING', 'OUT_FOR_DELIVERY', 'DELIVERED'];
const STATUS_LABEL: Record<string, string> = {
  PENDING: 'Pending',
  CONFIRMED: 'Confirmed',
  PREPARING: 'Preparing',
  OUT_FOR_DELIVERY: 'Out for Delivery',
  DELIVERED: 'Delivered',
  CANCELLED: 'Cancelled',
};

function VendorOrdersPageInner() {
  const searchParams = useSearchParams();
  const estateId = searchParams.get('estateId') || '';
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState<string | null>(null);

  const load = () => {
    if (!estateId) return;
    api.get(`/marketplace/orders/vendor?estateId=${estateId}`)
      .then((res) => setOrders(res.data))
      .catch(() => toast.error('Failed to load orders'))
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, [estateId]);

  async function updateStatus(orderId: string, status: string) {
    setUpdating(orderId);
    try {
      await api.put(`/marketplace/orders/${orderId}/status?estateId=${estateId}`, { status });
      toast.success(`Order marked as ${STATUS_LABEL[status]}`);
      load();
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Failed to update status');
    } finally {
      setUpdating(null);
    }
  }

  function getNextStatus(current: string): string | null {
    const idx = STATUS_FLOW.indexOf(current);
    if (idx === -1 || idx === STATUS_FLOW.length - 1) return null;
    return STATUS_FLOW[idx + 1];
  }

  if (loading) return <p className="text-gray-400">Loading...</p>;

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Orders ({orders.length})</h1>

      {orders.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center text-gray-400">No orders yet.</CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {orders.map((order) => {
            const nextStatus = getNextStatus(order.status);
            return (
              <Card key={order.id}>
                <CardContent className="p-4 space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-xs text-gray-400">{new Date(order.createdAt).toLocaleString()}</p>
                      {order.deliveryAddress && (
                        <p className="text-xs text-gray-500 mt-0.5">📍 {order.deliveryAddress}</p>
                      )}
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge
                        className="text-xs"
                        variant={order.status === 'CANCELLED' ? 'destructive' : 'default'}
                      >
                        {STATUS_LABEL[order.status] || order.status}
                      </Badge>
                      <span className="font-bold text-sm">₦{order.total.toLocaleString()}</span>
                    </div>
                  </div>

                  <div className="space-y-1">
                    {order.items.map((item) => (
                      <div key={item.id} className="flex justify-between text-sm">
                        <span>{item.product.name} × {item.quantity}</span>
                        <span className="text-gray-500">₦{(item.priceAtOrder * item.quantity).toLocaleString()}</span>
                      </div>
                    ))}
                  </div>

                  {nextStatus && order.status !== 'CANCELLED' && (
                    <div className="flex gap-2 pt-1 border-t">
                      <button
                        className="text-xs px-3 py-1.5 bg-blue-600 text-white rounded hover:bg-blue-700 disabled:opacity-50"
                        disabled={updating === order.id}
                        onClick={() => updateStatus(order.id, nextStatus)}
                      >
                        {updating === order.id ? 'Updating...' : `Mark as ${STATUS_LABEL[nextStatus]}`}
                      </button>
                      {order.status === 'PENDING' && (
                        <button
                          className="text-xs px-3 py-1.5 border border-red-300 text-red-600 rounded hover:bg-red-50 disabled:opacity-50"
                          disabled={updating === order.id}
                          onClick={() => updateStatus(order.id, 'CANCELLED')}
                        >
                          Cancel
                        </button>
                      )}
                    </div>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default function VendorOrdersPage() {
  return (
    <Suspense fallback={<p className="text-gray-400 p-6">Loading...</p>}>
      <VendorOrdersPageInner />
    </Suspense>
  );
}
