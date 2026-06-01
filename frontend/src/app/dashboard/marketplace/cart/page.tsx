'use client';
import { useSearchParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { useState, Suspense } from 'react';
import { toast } from 'sonner';
import api from '../../../../lib/api';
import { useCartStore } from '../../../../store/cart.store';
import { Button } from '../../../../components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '../../../../components/ui/card';

function CartPageInner() {
  const searchParams = useSearchParams();
  const estateId = searchParams.get('estateId') || '';
  const router = useRouter();
  const { items, updateQty, removeItem, clearCart, total } = useCartStore();
  const [placing, setPlacing] = useState(false);
  const [deliveryAddress, setDeliveryAddress] = useState('');

  const groupedByVendor = items.reduce<Record<string, typeof items>>((acc, item) => {
    if (!acc[item.vendorId]) acc[item.vendorId] = [];
    acc[item.vendorId].push(item);
    return acc;
  }, {});

  async function placeOrder() {
    if (items.length === 0) return;

    const vendorIds = [...new Set(items.map((i) => i.vendorId))];
    if (vendorIds.length > 1) {
      toast.error('Cart contains items from multiple vendors. Please order from one vendor at a time.');
      return;
    }

    setPlacing(true);
    try {
      await api.post(`/marketplace/orders?estateId=${estateId}`, {
        vendorId: vendorIds[0],
        deliveryAddress: deliveryAddress || undefined,
        items: items.map((i) => ({ productId: i.productId, quantity: i.quantity })),
      });
      clearCart();
      toast.success('Order placed successfully!');
      router.push(`/dashboard/marketplace/orders?estateId=${estateId}`);
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Failed to place order');
    } finally {
      setPlacing(false);
    }
  }

  if (items.length === 0) {
    return (
      <div className="space-y-4">
        <h1 className="text-2xl font-bold">Your Cart</h1>
        <Card>
          <CardContent className="py-16 text-center text-gray-400">
            <p className="text-4xl mb-3">🛒</p>
            <p>Your cart is empty.</p>
            <Link href={`/dashboard/marketplace?estateId=${estateId}`}>
              <Button className="mt-4" size="sm">Browse Products</Button>
            </Link>
          </CardContent>
        </Card>
      </div>
    );
  }

  const vendorIds = [...new Set(items.map((i) => i.vendorId))];
  const multipleVendors = vendorIds.length > 1;

  return (
    <div className="space-y-4 max-w-2xl">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Your Cart</h1>
        <Link href={`/dashboard/marketplace?estateId=${estateId}`}>
          <Button variant="outline" size="sm">← Continue Shopping</Button>
        </Link>
      </div>

      {multipleVendors && (
        <div className="bg-yellow-50 border border-yellow-200 rounded p-3 text-sm text-yellow-800">
          ⚠️ Cart has items from multiple vendors. You can only place one vendor's order at a time.
        </div>
      )}

      <div className="space-y-3">
        {items.map((item) => (
          <Card key={item.productId}>
            <CardContent className="p-4 flex items-center gap-4">
              {item.imageUrl ? (
                <img src={item.imageUrl} alt={item.name} className="w-16 h-16 object-cover rounded" />
              ) : (
                <div className="w-16 h-16 bg-gray-100 rounded flex items-center justify-center text-2xl">🛒</div>
              )}
              <div className="flex-1">
                <p className="font-medium text-sm">{item.name}</p>
                <p className="text-sm text-gray-500">₦{item.price.toLocaleString()} each</p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  className="w-7 h-7 rounded border flex items-center justify-center text-sm hover:bg-gray-50"
                  onClick={() => updateQty(item.productId, item.quantity - 1)}
                >−</button>
                <span className="text-sm font-medium w-6 text-center">{item.quantity}</span>
                <button
                  className="w-7 h-7 rounded border flex items-center justify-center text-sm hover:bg-gray-50"
                  onClick={() => updateQty(item.productId, item.quantity + 1)}
                >+</button>
              </div>
              <div className="text-right min-w-[80px]">
                <p className="font-bold text-sm">₦{(item.price * item.quantity).toLocaleString()}</p>
                <button
                  className="text-xs text-red-500 hover:underline mt-1"
                  onClick={() => removeItem(item.productId)}
                >Remove</button>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <Card>
        <CardHeader><CardTitle className="text-base">Order Summary</CardTitle></CardHeader>
        <CardContent className="space-y-3">
          <input
            className="border rounded p-2 text-sm w-full"
            placeholder="Delivery address (optional)"
            value={deliveryAddress}
            onChange={(e) => setDeliveryAddress(e.target.value)}
          />
          <div className="flex items-center justify-between border-t pt-3">
            <span className="font-semibold">Total</span>
            <span className="font-bold text-lg">₦{total().toLocaleString()}</span>
          </div>
          <Button
            className="w-full"
            onClick={placeOrder}
            disabled={placing || multipleVendors}
          >
            {placing ? 'Placing Order...' : 'Place Order'}
          </Button>
          <button
            className="w-full text-xs text-gray-400 hover:text-red-500"
            onClick={() => { clearCart(); toast.success('Cart cleared'); }}
          >
            Clear cart
          </button>
        </CardContent>
      </Card>
    </div>
  );
}

export default function CartPage() {
  return (
    <Suspense fallback={<p className="text-gray-400 p-6">Loading...</p>}>
      <CartPageInner />
    </Suspense>
  );
}
