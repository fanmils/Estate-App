'use client';
import { useEffect, useState, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { toast } from 'sonner';
import api from '../../../lib/api';
import { useAuthStore } from '../../../store/auth.store';
import { Button } from '../../../components/ui/button';
import { Badge } from '../../../components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '../../../components/ui/card';

interface Request {
  id: string;
  title: string;
  description: string;
  status: string;
  createdAt: string;
  assignedTo: string | null;
}

const STATUS_COLORS: Record<string, string> = {
  SUBMITTED: 'secondary',
  IN_PROGRESS: 'default',
  COMPLETED: 'default',
  CANCELLED: 'destructive',
};

function MaintenancePageInner() {
  const searchParams = useSearchParams();
  const estateId = searchParams.get('estateId') || '';
  const { user } = useAuthStore();
  const [requests, setRequests] = useState<Request[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ title: '', description: '' });
  const [submitting, setSubmitting] = useState(false);

  const isAdmin = user?.role === 'ESTATE_ADMIN' || user?.role === 'SUPER_ADMIN';

  const load = () => {
    if (!estateId) return;
    api.get(`/maintenance?estateId=${estateId}&limit=50`)
      .then((res) => { setRequests(res.data.requests); setTotal(res.data.total); })
      .catch(() => toast.error('Failed to load requests'))
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, [estateId]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    try {
      await api.post(`/maintenance?estateId=${estateId}`, form);
      toast.success('Maintenance request submitted');
      setForm({ title: '', description: '' });
      setShowForm(false);
      load();
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Failed to submit');
    } finally { setSubmitting(false); }
  }

  async function updateStatus(id: string, status: string) {
    try {
      await api.put(`/maintenance/${id}/status?estateId=${estateId}`, { status });
      toast.success('Status updated');
      load();
    } catch { toast.error('Failed to update status'); }
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Maintenance ({total})</h1>
        <Button size="sm" onClick={() => setShowForm(!showForm)}>
          {showForm ? 'Cancel' : '+ New Request'}
        </Button>
      </div>

      {showForm && (
        <Card>
          <CardHeader><CardTitle>Submit Maintenance Request</CardTitle></CardHeader>
          <CardContent>
            <form onSubmit={submit} className="space-y-3">
              <input
                className="border rounded p-2 text-sm w-full"
                placeholder="Title (e.g. Broken pipe in bathroom)"
                value={form.title}
                onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
                required
              />
              <textarea
                className="border rounded p-2 text-sm w-full h-24 resize-none"
                placeholder="Describe the issue in detail..."
                value={form.description}
                onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
                required
              />
              <Button type="submit" disabled={submitting}>{submitting ? 'Submitting...' : 'Submit Request'}</Button>
            </form>
          </CardContent>
        </Card>
      )}

      {loading ? (
        <p className="text-gray-400">Loading...</p>
      ) : requests.length === 0 ? (
        <Card><CardContent className="py-12 text-center text-gray-400">No maintenance requests yet.</CardContent></Card>
      ) : (
        <div className="space-y-3">
          {requests.map((req) => (
            <Card key={req.id}>
              <CardHeader className="pb-2">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <CardTitle className="text-sm">{req.title}</CardTitle>
                    <Badge variant={STATUS_COLORS[req.status] as any} className="text-xs">
                      {req.status.replace('_', ' ')}
                    </Badge>
                  </div>
                  {isAdmin && req.status !== 'COMPLETED' && req.status !== 'CANCELLED' && (
                    <div className="flex gap-1">
                      {req.status === 'SUBMITTED' && (
                        <Button size="sm" variant="outline" onClick={() => updateStatus(req.id, 'IN_PROGRESS')}>
                          Start
                        </Button>
                      )}
                      {req.status === 'IN_PROGRESS' && (
                        <Button size="sm" variant="outline" onClick={() => updateStatus(req.id, 'COMPLETED')}>
                          Complete
                        </Button>
                      )}
                      <Button size="sm" variant="destructive" onClick={() => updateStatus(req.id, 'CANCELLED')}>
                        Cancel
                      </Button>
                    </div>
                  )}
                </div>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-gray-600">{req.description}</p>
                <p className="text-xs text-gray-400 mt-1">{new Date(req.createdAt).toLocaleDateString()}</p>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

export default function MaintenancePage() {
  return (
    <Suspense fallback={<p className="text-gray-400 p-6">Loading...</p>}>
      <MaintenancePageInner />
    </Suspense>
  );
}
