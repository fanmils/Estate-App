'use client';
import { useEffect, useState, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { toast } from 'sonner';
import api from '../../../lib/api';
import { Button } from '../../../components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '../../../components/ui/card';

interface Vehicle {
  id: string;
  plate: string;
  make: string | null;
  model: string | null;
  color: string | null;
  createdAt: string;
}

function VehiclesPageInner() {
  const searchParams = useSearchParams();
  const estateId = searchParams.get('estateId') || '';
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ plate: '', make: '', model: '', color: '' });
  const [submitting, setSubmitting] = useState(false);

  const load = () => {
    if (!estateId) return;
    api.get(`/vehicles?estateId=${estateId}`)
      .then((res) => setVehicles(res.data))
      .catch(() => toast.error('Failed to load vehicles'))
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, [estateId]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    try {
      await api.post(`/vehicles?estateId=${estateId}`, {
        plate: form.plate,
        make: form.make || undefined,
        model: form.model || undefined,
        color: form.color || undefined,
      });
      toast.success('Vehicle registered');
      setForm({ plate: '', make: '', model: '', color: '' });
      setShowForm(false);
      load();
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Failed to register vehicle');
    } finally { setSubmitting(false); }
  }

  async function removeVehicle(id: string) {
    if (!confirm('Remove this vehicle?')) return;
    try {
      await api.delete(`/vehicles/${id}?estateId=${estateId}`);
      toast.success('Vehicle removed');
      load();
    } catch { toast.error('Failed to remove vehicle'); }
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Vehicles ({vehicles.length})</h1>
        <Button size="sm" onClick={() => setShowForm(!showForm)}>
          {showForm ? 'Cancel' : '+ Register Vehicle'}
        </Button>
      </div>

      {showForm && (
        <Card>
          <CardHeader><CardTitle>Register a Vehicle</CardTitle></CardHeader>
          <CardContent>
            <form onSubmit={submit} className="grid grid-cols-2 gap-3">
              <input
                className="col-span-2 border rounded p-2 text-sm"
                placeholder="License Plate *"
                value={form.plate}
                onChange={(e) => setForm((f) => ({ ...f, plate: e.target.value }))}
                required
              />
              <input
                className="border rounded p-2 text-sm"
                placeholder="Make (e.g. Toyota)"
                value={form.make}
                onChange={(e) => setForm((f) => ({ ...f, make: e.target.value }))}
              />
              <input
                className="border rounded p-2 text-sm"
                placeholder="Model (e.g. Camry)"
                value={form.model}
                onChange={(e) => setForm((f) => ({ ...f, model: e.target.value }))}
              />
              <input
                className="col-span-2 md:col-span-1 border rounded p-2 text-sm"
                placeholder="Color"
                value={form.color}
                onChange={(e) => setForm((f) => ({ ...f, color: e.target.value }))}
              />
              <div className="col-span-2">
                <Button type="submit" disabled={submitting}>{submitting ? 'Registering...' : 'Register'}</Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      {loading ? (
        <p className="text-gray-400">Loading...</p>
      ) : vehicles.length === 0 ? (
        <Card><CardContent className="py-12 text-center text-gray-400">No vehicles registered yet.</CardContent></Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {vehicles.map((v) => (
            <Card key={v.id}>
              <CardHeader className="pb-1">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-base font-mono">{v.plate}</CardTitle>
                  <Button size="sm" variant="destructive" onClick={() => removeVehicle(v.id)}>Remove</Button>
                </div>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-gray-600">
                  {[v.make, v.model, v.color].filter(Boolean).join(' · ') || 'No details'}
                </p>
                <p className="text-xs text-gray-400 mt-1">Added {new Date(v.createdAt).toLocaleDateString()}</p>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

export default function VehiclesPage() {
  return (
    <Suspense fallback={<p className="text-gray-400 p-6">Loading...</p>}>
      <VehiclesPageInner />
    </Suspense>
  );
}
