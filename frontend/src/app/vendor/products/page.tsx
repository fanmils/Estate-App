'use client';
import { useEffect, useState, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { toast } from 'sonner';
import api from '../../../lib/api';
import { Button } from '../../../components/ui/button';
import { Badge } from '../../../components/ui/badge';
import { Card, CardContent } from '../../../components/ui/card';

interface Product {
  id: string;
  name: string;
  description: string | null;
  price: number;
  stock: number;
  category: string | null;
  isActive: boolean;
  imageUrl: string | null;
}

function VendorProductsPageInner() {
  const searchParams = useSearchParams();
  const estateId = searchParams.get('estateId') || '';
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState<Partial<Product>>({});

  const load = () => {
    if (!estateId) return;
    api.get(`/marketplace/products/mine?estateId=${estateId}`)
      .then((res) => setProducts(res.data))
      .catch(() => toast.error('Failed to load products'))
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, [estateId]);

  async function saveEdit(id: string) {
    try {
      await api.put(`/marketplace/products/${id}?estateId=${estateId}`, editForm);
      toast.success('Product updated');
      setEditingId(null);
      load();
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Failed to update');
    }
  }

  async function deleteProduct(id: string) {
    if (!confirm('Deactivate this product?')) return;
    try {
      await api.delete(`/marketplace/products/${id}?estateId=${estateId}`);
      toast.success('Product deactivated');
      load();
    } catch {
      toast.error('Failed to deactivate');
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">My Products ({products.length})</h1>
        <Link href={`/vendor/products/new?estateId=${estateId}`}>
          <Button size="sm">+ Add Product</Button>
        </Link>
      </div>

      {loading ? (
        <p className="text-gray-400">Loading...</p>
      ) : products.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center text-gray-400">
            No products yet.{' '}
            <Link href={`/vendor/products/new?estateId=${estateId}`} className="text-blue-600 hover:underline">
              Add your first product.
            </Link>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {products.map((p) => (
            <Card key={p.id}>
              <CardContent className="p-4">
                {editingId === p.id ? (
                  <div className="space-y-2">
                    <input
                      className="border rounded p-2 text-sm w-full"
                      value={editForm.name ?? p.name}
                      onChange={(e) => setEditForm((f) => ({ ...f, name: e.target.value }))}
                      placeholder="Product name"
                    />
                    <div className="flex gap-2">
                      <input
                        className="border rounded p-2 text-sm flex-1"
                        type="number"
                        value={editForm.price ?? p.price}
                        onChange={(e) => setEditForm((f) => ({ ...f, price: parseFloat(e.target.value) }))}
                        placeholder="Price"
                      />
                      <input
                        className="border rounded p-2 text-sm w-24"
                        type="number"
                        value={editForm.stock ?? p.stock}
                        onChange={(e) => setEditForm((f) => ({ ...f, stock: parseInt(e.target.value) }))}
                        placeholder="Stock"
                      />
                    </div>
                    <textarea
                      className="border rounded p-2 text-sm w-full h-16 resize-none"
                      value={editForm.description ?? p.description ?? ''}
                      onChange={(e) => setEditForm((f) => ({ ...f, description: e.target.value }))}
                      placeholder="Description"
                    />
                    <div className="flex gap-2">
                      <Button size="sm" onClick={() => saveEdit(p.id)}>Save</Button>
                      <Button size="sm" variant="outline" onClick={() => setEditingId(null)}>Cancel</Button>
                    </div>
                  </div>
                ) : (
                  <div className="flex items-center gap-4">
                    {p.imageUrl ? (
                      <img src={p.imageUrl} alt={p.name} className="w-14 h-14 object-cover rounded" />
                    ) : (
                      <div className="w-14 h-14 bg-gray-100 rounded flex items-center justify-center text-xl">🛒</div>
                    )}
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <span className="font-medium text-sm">{p.name}</span>
                        {!p.isActive && <Badge variant="destructive" className="text-xs">Inactive</Badge>}
                        {p.category && <Badge variant="secondary" className="text-xs">{p.category}</Badge>}
                      </div>
                      <p className="text-xs text-gray-500 mt-0.5">{p.description}</p>
                      <p className="text-sm font-bold mt-1">₦{p.price.toLocaleString()} · {p.stock} in stock</p>
                    </div>
                    <div className="flex gap-2">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => { setEditingId(p.id); setEditForm({}); }}
                      >
                        Edit
                      </Button>
                      {p.isActive && (
                        <Button size="sm" variant="destructive" onClick={() => deleteProduct(p.id)}>
                          Remove
                        </Button>
                      )}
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

export default function VendorProductsPage() {
  return (
    <Suspense fallback={<p className="text-gray-400 p-6">Loading...</p>}>
      <VendorProductsPageInner />
    </Suspense>
  );
}
