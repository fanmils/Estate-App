'use client';
import { useEffect, useState, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { toast } from 'sonner';
import api from '../../../lib/api';
import { useCartStore } from '../../../store/cart.store';
import { Button } from '../../../components/ui/button';
import { Badge } from '../../../components/ui/badge';
import { Card, CardContent } from '../../../components/ui/card';

interface Product {
  id: string;
  name: string;
  description: string | null;
  price: number;
  imageUrl: string | null;
  stock: number;
  category: string | null;
  vendorId: string;
  vendor: { businessName: string };
}

const CATEGORIES = ['All', 'Food', 'Groceries', 'Electronics', 'Clothing', 'Services', 'Other'];

function MarketplacePageInner() {
  const searchParams = useSearchParams();
  const estateId = searchParams.get('estateId') || '';
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [category, setCategory] = useState('All');
  const [search, setSearch] = useState('');
  const { addItem, items } = useCartStore();

  const load = (cat?: string, q?: string) => {
    if (!estateId) return;
    const params = new URLSearchParams({ estateId });
    if (cat && cat !== 'All') params.set('category', cat);
    if (q) params.set('search', q);
    api.get(`/marketplace/products?${params}`)
      .then((res) => setProducts(res.data))
      .catch(() => toast.error('Failed to load products'))
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, [estateId]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    load(category, search);
  };

  const handleCategory = (cat: string) => {
    setCategory(cat);
    load(cat, search);
  };

  const cartCount = items.reduce((s, i) => s + i.quantity, 0);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Marketplace</h1>
        <Link href={`/dashboard/marketplace/cart?estateId=${estateId}`}>
          <Button variant="outline" size="sm">
            Cart {cartCount > 0 && <Badge className="ml-1 text-xs">{cartCount}</Badge>}
          </Button>
        </Link>
      </div>

      <form onSubmit={handleSearch} className="flex gap-2">
        <input
          className="border rounded p-2 text-sm flex-1"
          placeholder="Search products..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <Button type="submit" size="sm">Search</Button>
      </form>

      <div className="flex gap-2 flex-wrap">
        {CATEGORIES.map((cat) => (
          <button
            key={cat}
            onClick={() => handleCategory(cat)}
            className={`px-3 py-1 rounded-full text-xs border transition-colors ${
              category === cat
                ? 'bg-blue-600 text-white border-blue-600'
                : 'bg-white text-gray-600 border-gray-300 hover:border-blue-400'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {loading ? (
        <p className="text-gray-400">Loading...</p>
      ) : products.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center text-gray-400">
            No products available yet.
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
          {products.map((p) => (
            <Card key={p.id} className="overflow-hidden">
              {p.imageUrl ? (
                <img src={p.imageUrl} alt={p.name} className="w-full h-36 object-cover" />
              ) : (
                <div className="w-full h-36 bg-gray-100 flex items-center justify-center text-gray-300 text-3xl">
                  🛒
                </div>
              )}
              <CardContent className="p-3 space-y-2">
                <div>
                  <p className="font-semibold text-sm leading-tight">{p.name}</p>
                  <p className="text-xs text-gray-500">{p.vendor.businessName}</p>
                  {p.category && (
                    <Badge variant="secondary" className="text-xs mt-1">{p.category}</Badge>
                  )}
                </div>
                {p.description && (
                  <p className="text-xs text-gray-600 line-clamp-2">{p.description}</p>
                )}
                <div className="flex items-center justify-between">
                  <span className="font-bold text-sm">₦{p.price.toLocaleString()}</span>
                  <span className="text-xs text-gray-400">{p.stock} left</span>
                </div>
                <Button
                  size="sm"
                  className="w-full text-xs"
                  disabled={p.stock === 0}
                  onClick={() => {
                    addItem(
                      { productId: p.id, vendorId: p.vendorId, name: p.name, price: p.price, imageUrl: p.imageUrl },
                      estateId,
                    );
                    toast.success(`${p.name} added to cart`);
                  }}
                >
                  {p.stock === 0 ? 'Out of Stock' : 'Add to Cart'}
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <div className="pt-4 border-t">
        <p className="text-sm text-gray-500 mb-2">Are you a vendor?</p>
        <Link href={`/vendor/dashboard?estateId=${estateId}`}>
          <Button variant="outline" size="sm">Vendor Dashboard →</Button>
        </Link>
      </div>
    </div>
  );
}

export default function MarketplacePage() {
  return (
    <Suspense fallback={<p className="text-gray-400 p-6">Loading...</p>}>
      <MarketplacePageInner />
    </Suspense>
  );
}
