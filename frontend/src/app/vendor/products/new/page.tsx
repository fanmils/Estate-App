'use client';
import { useState, Suspense } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { toast } from 'sonner';
import api from '../../../../lib/api';
import { Button } from '../../../../components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '../../../../components/ui/card';

const CATEGORIES = ['Food', 'Groceries', 'Electronics', 'Clothing', 'Services', 'Other'];

function NewProductPageInner() {
  const searchParams = useSearchParams();
  const estateId = searchParams.get('estateId') || '';
  const router = useRouter();
  const [form, setForm] = useState({
    name: '',
    description: '',
    price: '',
    stock: '',
    category: '',
  });
  const [submitting, setSubmitting] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!form.name || !form.price || !form.stock) {
      toast.error('Please fill in name, price, and stock');
      return;
    }
    setSubmitting(true);
    try {
      await api.post(`/marketplace/products?estateId=${estateId}`, {
        name: form.name,
        description: form.description || undefined,
        price: parseFloat(form.price),
        stock: parseInt(form.stock),
        category: form.category || undefined,
      });
      toast.success('Product added!');
      router.push(`/vendor/products?estateId=${estateId}`);
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Failed to add product');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-4 max-w-lg">
      <div className="flex items-center gap-3">
        <Link href={`/vendor/products?estateId=${estateId}`}>
          <Button variant="outline" size="sm">← Back</Button>
        </Link>
        <h1 className="text-2xl font-bold">Add Product</h1>
      </div>

      <Card>
        <CardHeader><CardTitle>Product Details</CardTitle></CardHeader>
        <CardContent>
          <form onSubmit={submit} className="space-y-4">
            <div>
              <label className="text-xs text-gray-600 mb-1 block">Product Name *</label>
              <input
                className="border rounded p-2 text-sm w-full"
                placeholder="e.g. Jollof Rice (large portion)"
                value={form.name}
                onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                required
              />
            </div>

            <div>
              <label className="text-xs text-gray-600 mb-1 block">Description</label>
              <textarea
                className="border rounded p-2 text-sm w-full h-20 resize-none"
                placeholder="Describe your product..."
                value={form.description}
                onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
              />
            </div>

            <div className="flex gap-3">
              <div className="flex-1">
                <label className="text-xs text-gray-600 mb-1 block">Price (₦) *</label>
                <input
                  className="border rounded p-2 text-sm w-full"
                  type="number"
                  min="0"
                  step="0.01"
                  placeholder="0.00"
                  value={form.price}
                  onChange={(e) => setForm((f) => ({ ...f, price: e.target.value }))}
                  required
                />
              </div>
              <div className="w-28">
                <label className="text-xs text-gray-600 mb-1 block">Stock *</label>
                <input
                  className="border rounded p-2 text-sm w-full"
                  type="number"
                  min="0"
                  placeholder="0"
                  value={form.stock}
                  onChange={(e) => setForm((f) => ({ ...f, stock: e.target.value }))}
                  required
                />
              </div>
            </div>

            <div>
              <label className="text-xs text-gray-600 mb-1 block">Category</label>
              <select
                className="border rounded p-2 text-sm w-full"
                value={form.category}
                onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))}
              >
                <option value="">Select category...</option>
                {CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>{cat}</option>
                ))}
              </select>
            </div>

            <div className="flex gap-3 pt-2">
              <Button type="submit" disabled={submitting}>
                {submitting ? 'Adding...' : 'Add Product'}
              </Button>
              <Link href={`/vendor/products?estateId=${estateId}`}>
                <Button type="button" variant="outline">Cancel</Button>
              </Link>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}

export default function NewProductPage() {
  return (
    <Suspense fallback={<p className="text-gray-400 p-6">Loading...</p>}>
      <NewProductPageInner />
    </Suspense>
  );
}
