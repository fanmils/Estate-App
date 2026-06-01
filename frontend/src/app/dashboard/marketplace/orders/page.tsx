'use client';
import { useEffect, useState, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { toast } from 'sonner';
import api from '../../../../lib/api';
import { Badge } from '../../../../components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '../../../../components/ui/card';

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
  vendor: { businessName: string };
  items: OrderItem[];
}

const STATUS_COLOR: Record<string, string> = {
  PENDING: 'secondary',
  CONFIRMED: 'default',
  PREPARING: 'default',
  OUT_FOR_DELIVERY: 'default',
  DELIVERED: 'default',
  CANCELLED: 'destructive',
};

const STATUS_LABEL: Record<string, string> = {
  PENDING: 'Pending',
  CONFIRMED: 'Confirmed',
  PREPARING: 'Preparing',
  OUT_FOR_DELIVERY: 'Out for Delivery',
  DELIVERED: 'Delivered',
  CANCELLED: 'Cancelled',
};

function MyOrdersPageInner() {
  const searchParams = useSearchParams();
  const estateId = searchParams.get('estateId') || '';
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [expanded, setExpanded] = useState<string | null>(null);

  useEffect(() => {
    if (!estateId) return;
    api.get(`/marketplace/orders/mine?estateId=${estateId}`)
      .then((res) => setOrders(res.data))
      .catch(() => toast.error('Failed to load orders'))
      .finally(() => setLoading(false));
  }, [estateId]);

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">My Orders</h1>

      {loading ? (
        <p className="text-gray-400">Loading...</p>
      ) : orders.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center text-gray-400">
            No orders yet.
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {orders.map((order) => (
            <Card key={order.id}>
              <CardHeader className="pb-2">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <CardTitle className="text-sm">{order.vendor.businessName}</CardTitle>
                    <p className="text-xs text-gray-400 mt-0.5">
                      {new Date(order.createdAt).toLocaleDateString()}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant={STATUS_COLOR[order.status] as any} className="text-xs">
                      {STATUS_LABEL[order.status] || order.status}
                    </Badge>
                    <span className="font-bold text-sm">₦{order.total.toLocaleString()}</span>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <button
                  className="text-xs text-blue-600 hover:underline"
                  onClick={() => setExpanded(expanded === order.id ? null : order.id)}
                >
                  {expanded === order.id ? 'Hide details ▲' : 'View details ▼'}
                </button>
                {expanded === order.id && (
                  <div className="mt-3 space-y-2">
                    {order.items.map((item) => (
                      <div key={item.id} className="flex justify-between text-sm">
                        <span className="text-gray-700">{item.product.name} × {item.quantity}</span>
                        <span className="text-gray-600">₦{(item.priceAtOrder * item.quantity).toLocaleString()}</span>
                      </div>
                    ))}
                    {order.deliveryAddress && (
                      <p className="text-xs text-gray-500 pt-1 border-t">
                        Delivery: {order.deliveryAddress}
                      </p>
                    )}
                    <div className="flex justify-between font-semibold text-sm border-t pt-2">
                      <span>Total</span>
                      <span>₦{order.total.toLocaleString()}</span>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

export default function MyOrdersPage() {
  return (
    <Suspense fallback={<p className="text-gray-400 p-6">Loading...</p>}>
      <MyOrdersPageInner />
    </Suspense>
  );
}
