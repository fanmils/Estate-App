'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import api from '../../../../lib/api';
import { Button } from '../../../../components/ui/button';
import { Input } from '../../../../components/ui/input';
import { Label } from '../../../../components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '../../../../components/ui/card';

export default function NewEstatePage() {
  const router = useRouter();
  const [form, setForm] = useState({ name: '', primaryColor: '#2563eb', secondaryColor: '#64748b' });
  const [loading, setLoading] = useState(false);

  function update(field: string) {
    return (e: React.ChangeEvent<HTMLInputElement>) =>
      setForm((f) => ({ ...f, [field]: e.target.value }));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await api.post('/super-admin/estates', form);
      toast.success(`Estate "${res.data.name}" created with subdomain "${res.data.subdomain}"`);
      router.push('/admin/estates');
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Failed to create estate');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="max-w-lg">
      <h1 className="text-2xl font-bold mb-6">Create New Estate</h1>
      <Card>
        <CardHeader>
          <CardTitle>Estate Details</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="name">Estate Name</Label>
              <Input
                id="name"
                value={form.name}
                onChange={update('name')}
                placeholder="Green Ville Estate"
                required
              />
              <p className="text-xs text-gray-400">
                Subdomain will be auto-generated from the name
              </p>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="primary">Primary Color</Label>
                <div className="flex gap-2 items-center">
                  <input type="color" value={form.primaryColor} onChange={update('primaryColor')} className="w-10 h-9 cursor-pointer rounded border" />
                  <Input value={form.primaryColor} onChange={update('primaryColor')} className="font-mono text-sm" />
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="secondary">Secondary Color</Label>
                <div className="flex gap-2 items-center">
                  <input type="color" value={form.secondaryColor} onChange={update('secondaryColor')} className="w-10 h-9 cursor-pointer rounded border" />
                  <Input value={form.secondaryColor} onChange={update('secondaryColor')} className="font-mono text-sm" />
                </div>
              </div>
            </div>
            <div className="flex gap-3 pt-2">
              <Button type="submit" disabled={loading}>
                {loading ? 'Creating...' : 'Create Estate'}
              </Button>
              <Button type="button" variant="outline" onClick={() => router.back()}>Cancel</Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
