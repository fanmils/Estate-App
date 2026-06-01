'use client';
import { useEffect, useState, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { toast } from 'sonner';
import api from '../../../lib/api';
import { useAuthStore } from '../../../store/auth.store';
import { Button } from '../../../components/ui/button';
import { Badge } from '../../../components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '../../../components/ui/card';

interface Visitor {
  id: string;
  name: string;
  phone: string | null;
  purpose: string | null;
  vehiclePlate: string | null;
  expectedAt: string | null;
  arrivedAt: string | null;
  departedAt: string | null;
  createdAt: string;
}

function VisitorsPageInner() {
  const searchParams = useSearchParams();
  const estateId = searchParams.get('estateId') || '';
  const { user } = useAuthStore();
  const [visitors, setVisitors] = useState<Visitor[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({
    name: '', phone: '', purpose: '', vehiclePlate: '', expectedAt: '',
  });
  const [submitting, setSubmitting] = useState(false);

  const isAdmin = user?.role === 'ESTATE_ADMIN' || user?.role === 'SUPER_ADMIN' || user?.role === 'SECURITY';

  const load = () => {
    if (!estateId) return;
    api.get(`/visitors?estateId=${estateId}&limit=50`)
      .then((res) => { setVisitors(res.data.visitors); setTotal(res.data.total); })
      .catch(() => toast.error('Failed to load visitors'))
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, [estateId]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    try {
      await api.post(`/visitors?estateId=${estateId}`, {
        ...form,
        expectedAt: form.expectedAt || undefined,
        phone: form.phone || undefined,
        purpose: form.purpose || undefined,
        vehiclePlate: form.vehiclePlate || undefined,
      });
      toast.success('Visitor pre-registered');
      setForm({ name: '', phone: '', purpose: '', vehiclePlate: '', expectedAt: '' });
      setShowForm(false);
      load();
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Failed to register visitor');
    } finally { setSubmitting(false); }
  }

  async function logArrival(id: string) {
    try {
      await api.put(`/visitors/${id}/arrive?estateId=${estateId}`);
      toast.success('Arrival logged');
      load();
    } catch { toast.error('Failed to log arrival'); }
  }

  async function logDeparture(id: string) {
    try {
      await api.put(`/visitors/${id}/depart?estateId=${estateId}`);
      toast.success('Departure logged');
      load();
    } catch { toast.error('Failed to log departure'); }
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Visitors ({total})</h1>
        <Button size="sm" onClick={() => setShowForm(!showForm)}>
          {showForm ? 'Cancel' : '+ Pre-register Visitor'}
        </Button>
      </div>

      {showForm && (
        <Card>
          <CardHeader><CardTitle>Pre-register a Visitor</CardTitle></CardHeader>
          <CardContent>
            <form onSubmit={submit} className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <input
                className="border rounded p-2 text-sm col-span-2 md:col-span-1"
                placeholder="Visitor name *"
                value={form.name}
                onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                required
              />
              <input
                className="border rounded p-2 text-sm"
                placeholder="Phone number"
                value={form.phone}
                onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))}
              />
              <input
                className="border rounded p-2 text-sm"
                placeholder="Purpose of visit"
                value={form.purpose}
                onChange={(e) => setForm((f) => ({ ...f, purpose: e.target.value }))}
              />
              <input
                className="border rounded p-2 text-sm"
                placeholder="Vehicle plate (optional)"
                value={form.vehiclePlate}
                onChange={(e) => setForm((f) => ({ ...f, vehiclePlate: e.target.value }))}
              />
              <input
                type="datetime-local"
                className="border rounded p-2 text-sm"
                value={form.expectedAt}
                onChange={(e) => setForm((f) => ({ ...f, expectedAt: e.target.value }))}
                title="Expected arrival time"
              />
              <div className="col-span-2">
                <Button type="submit" disabled={submitting}>{submitting ? 'Registering...' : 'Pre-register'}</Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      {loading ? (
        <p className="text-gray-400">Loading...</p>
      ) : visitors.length === 0 ? (
        <Card><CardContent className="py-12 text-center text-gray-400">No visitors registered yet.</CardContent></Card>
      ) : (
        <div className="space-y-3">
          {visitors.map((v) => (
            <Card key={v.id}>
              <CardHeader className="pb-2">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <CardTitle className="text-sm">{v.name}</CardTitle>
                    {v.departedAt ? (
                      <Badge variant="secondary" className="text-xs">Departed</Badge>
                    ) : v.arrivedAt ? (
                      <Badge className="text-xs bg-green-100 text-green-700">Inside</Badge>
                    ) : (
                      <Badge variant="secondary" className="text-xs">Expected</Badge>
                    )}
                  </div>
                  {isAdmin && !v.arrivedAt && (
                    <Button size="sm" variant="outline" onClick={() => logArrival(v.id)}>Log Arrival</Button>
                  )}
                  {isAdmin && v.arrivedAt && !v.departedAt && (
                    <Button size="sm" variant="outline" onClick={() => logDeparture(v.id)}>Log Departure</Button>
                  )}
                </div>
              </CardHeader>
              <CardContent>
                <div className="text-xs text-gray-500 space-y-0.5">
                  {v.phone && <p>Phone: {v.phone}</p>}
                  {v.purpose && <p>Purpose: {v.purpose}</p>}
                  {v.vehiclePlate && <p>Vehicle: {v.vehiclePlate}</p>}
                  {v.expectedAt && <p>Expected: {new Date(v.expectedAt).toLocaleString()}</p>}
                  {v.arrivedAt && <p>Arrived: {new Date(v.arrivedAt).toLocaleString()}</p>}
                  {v.departedAt && <p>Departed: {new Date(v.departedAt).toLocaleString()}</p>}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

export default function VisitorsPage() {
  return (
    <Suspense fallback={<p className="text-gray-400 p-6">Loading...</p>}>
      <VisitorsPageInner />
    </Suspense>
  );
}
