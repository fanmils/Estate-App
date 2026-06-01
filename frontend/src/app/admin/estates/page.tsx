'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { toast } from 'sonner';
import api from '../../../lib/api';
import { Button } from '../../../components/ui/button';
import { Badge } from '../../../components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '../../../components/ui/card';

interface Estate {
  id: string;
  name: string;
  subdomain: string;
  isActive: boolean;
  primaryColor: string;
  logoUrl: string | null;
  createdAt: string;
  _count: { estateUsers: number };
}

export default function EstatesPage() {
  const [estates, setEstates] = useState<Estate[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);

  const load = () => {
    api.get('/super-admin/estates').then((res) => {
      setEstates(res.data.estates);
      setTotal(res.data.total);
    }).catch(() => toast.error('Failed to load estates')).finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, []);

  async function toggleStatus(id: string, current: boolean) {
    try {
      await api.put(`/super-admin/estates/${id}/status`, { isActive: !current });
      toast.success(`Estate ${!current ? 'activated' : 'deactivated'}`);
      load();
    } catch {
      toast.error('Failed to update status');
    }
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold">Estates ({total})</h1>
        <Link href="/admin/estates/new">
          <Button>+ New Estate</Button>
        </Link>
      </div>

      {loading ? (
        <p className="text-gray-500">Loading...</p>
      ) : estates.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center text-gray-500">
            No estates yet.{' '}
            <Link href="/admin/estates/new" className="text-blue-600 hover:underline">Create the first one.</Link>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4">
          {estates.map((estate) => (
            <Card key={estate.id}>
              <CardHeader className="pb-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-4 h-4 rounded-full" style={{ background: estate.primaryColor }} />
                    <CardTitle className="text-base">{estate.name}</CardTitle>
                    <Badge variant={estate.isActive ? 'default' : 'secondary'}>
                      {estate.isActive ? 'Active' : 'Inactive'}
                    </Badge>
                  </div>
                  <div className="flex gap-2">
                    <Link href={`/admin/estates/${estate.id}`}>
                      <Button size="sm" variant="outline">Manage</Button>
                    </Link>
                    <Button
                      size="sm"
                      variant={estate.isActive ? 'destructive' : 'default'}
                      onClick={() => toggleStatus(estate.id, estate.isActive)}
                    >
                      {estate.isActive ? 'Deactivate' : 'Activate'}
                    </Button>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-gray-500">
                  Subdomain: <code className="bg-gray-100 px-1 rounded">{estate.subdomain}</code>
                  {' · '}{estate._count.estateUsers} residents
                  {' · '}Created {new Date(estate.createdAt).toLocaleDateString()}
                </p>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
