'use client';
import { useEffect, useState, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { toast } from 'sonner';
import api from '../../../lib/api';
import { useAuthStore } from '../../../store/auth.store';
import { Button } from '../../../components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '../../../components/ui/card';

interface Event {
  id: string;
  title: string;
  description: string | null;
  location: string | null;
  startAt: string;
  endAt: string | null;
}

function formatDate(d: string) {
  return new Date(d).toLocaleDateString(undefined, {
    weekday: 'long', year: 'numeric', month: 'long', day: 'numeric',
    hour: '2-digit', minute: '2-digit',
  });
}

function EventsPageInner() {
  const searchParams = useSearchParams();
  const estateId = searchParams.get('estateId') || '';
  const { user } = useAuthStore();
  const [events, setEvents] = useState<Event[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [showUpcoming, setShowUpcoming] = useState(true);

  const isAdmin = user?.role === 'ESTATE_ADMIN' || user?.role === 'SUPER_ADMIN';

  const load = () => {
    if (!estateId) return;
    api.get(`/events?estateId=${estateId}&upcoming=${showUpcoming}&limit=50`)
      .then((res) => { setEvents(res.data.events); setTotal(res.data.total); })
      .catch(() => toast.error('Failed to load events'))
      .finally(() => setLoading(false));
  };

  useEffect(() => { setLoading(true); load(); }, [estateId, showUpcoming]);

  async function deleteEvent(id: string) {
    if (!confirm('Delete this event?')) return;
    try {
      await api.delete(`/events/${id}?estateId=${estateId}`);
      toast.success('Deleted');
      load();
    } catch { toast.error('Failed to delete'); }
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Events ({total})</h1>
        <div className="flex gap-2">
          <Button
            size="sm"
            variant={showUpcoming ? 'default' : 'outline'}
            onClick={() => setShowUpcoming(true)}
          >
            Upcoming
          </Button>
          <Button
            size="sm"
            variant={!showUpcoming ? 'default' : 'outline'}
            onClick={() => setShowUpcoming(false)}
          >
            All
          </Button>
        </div>
      </div>

      {loading ? (
        <p className="text-gray-400">Loading...</p>
      ) : events.length === 0 ? (
        <Card><CardContent className="py-12 text-center text-gray-400">No events found.</CardContent></Card>
      ) : (
        <div className="space-y-3">
          {events.map((ev) => (
            <Card key={ev.id}>
              <CardHeader className="pb-2">
                <div className="flex items-start justify-between">
                  <CardTitle className="text-base">{ev.title}</CardTitle>
                  {isAdmin && (
                    <Button size="sm" variant="destructive" onClick={() => deleteEvent(ev.id)}>Delete</Button>
                  )}
                </div>
              </CardHeader>
              <CardContent>
                {ev.description && <p className="text-sm text-gray-700 mb-2">{ev.description}</p>}
                <div className="text-xs text-gray-500 space-y-0.5">
                  <p>Start: {formatDate(ev.startAt)}</p>
                  {ev.endAt && <p>End: {formatDate(ev.endAt)}</p>}
                  {ev.location && <p>Location: {ev.location}</p>}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {isAdmin && (
        <div className="pt-4 border-t">
          <h2 className="font-semibold mb-3">Create Event</h2>
          <EventForm estateId={estateId} onCreated={load} />
        </div>
      )}
    </div>
  );
}

function EventForm({ estateId, onCreated }: { estateId: string; onCreated: () => void }) {
  const [form, setForm] = useState({ title: '', description: '', location: '', startAt: '', endAt: '' });
  const [loading, setLoading] = useState(false);

  function update(field: string) {
    return (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
      setForm((f) => ({ ...f, [field]: e.target.value }));
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    try {
      await api.post(`/events?estateId=${estateId}`, {
        ...form,
        endAt: form.endAt || undefined,
      });
      toast.success('Event created');
      setForm({ title: '', description: '', location: '', startAt: '', endAt: '' });
      onCreated();
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Failed to create event');
    } finally { setLoading(false); }
  }

  return (
    <form onSubmit={submit} className="grid grid-cols-1 md:grid-cols-2 gap-3 max-w-xl">
      <input className="col-span-2 border rounded p-2 text-sm" placeholder="Title*" value={form.title} onChange={update('title')} required />
      <textarea className="col-span-2 border rounded p-2 text-sm h-20 resize-none" placeholder="Description" value={form.description} onChange={update('description')} />
      <input className="border rounded p-2 text-sm" placeholder="Location" value={form.location} onChange={update('location')} />
      <input className="border rounded p-2 text-sm" type="datetime-local" value={form.startAt} onChange={update('startAt')} required title="Start date/time" />
      <input className="border rounded p-2 text-sm" type="datetime-local" value={form.endAt} onChange={update('endAt')} title="End date/time (optional)" />
      <div className="col-span-2">
        <Button type="submit" disabled={loading}>{loading ? 'Creating...' : 'Create Event'}</Button>
      </div>
    </form>
  );
}

export default function EventsPage() {
  return (
    <Suspense fallback={<p className="text-gray-400 p-6">Loading...</p>}>
      <EventsPageInner />
    </Suspense>
  );
}
