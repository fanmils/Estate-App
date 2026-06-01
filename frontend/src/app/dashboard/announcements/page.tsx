'use client';
import { useEffect, useState, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { toast } from 'sonner';
import api from '../../../lib/api';
import { useAuthStore } from '../../../store/auth.store';
import { Button } from '../../../components/ui/button';
import { Badge } from '../../../components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '../../../components/ui/card';

interface Announcement {
  id: string;
  title: string;
  body: string;
  isPinned: boolean;
  createdAt: string;
}

function AnnouncementsPageInner() {
  const searchParams = useSearchParams();
  const estateId = searchParams.get('estateId') || '';
  const { user } = useAuthStore();
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);

  const isAdmin = user?.role === 'ESTATE_ADMIN' || user?.role === 'SUPER_ADMIN';

  const load = () => {
    if (!estateId) return;
    api.get(`/announcements?estateId=${estateId}&limit=50`)
      .then((res) => { setAnnouncements(res.data.announcements); setTotal(res.data.total); })
      .catch(() => toast.error('Failed to load announcements'))
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, [estateId]);

  async function deleteAnn(id: string) {
    if (!confirm('Delete this announcement?')) return;
    try {
      await api.delete(`/announcements/${id}?estateId=${estateId}`);
      toast.success('Deleted');
      load();
    } catch { toast.error('Failed to delete'); }
  }

  async function togglePin(ann: Announcement) {
    try {
      await api.put(`/announcements/${ann.id}?estateId=${estateId}`, { isPinned: !ann.isPinned });
      toast.success(ann.isPinned ? 'Unpinned' : 'Pinned');
      load();
    } catch { toast.error('Failed to update'); }
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Announcements ({total})</h1>
        {isAdmin && (
          <a href={`/dashboard/admin/announcements?estateId=${estateId}`}>
            <Button size="sm">+ Post</Button>
          </a>
        )}
      </div>

      {loading ? (
        <p className="text-gray-400">Loading...</p>
      ) : announcements.length === 0 ? (
        <Card><CardContent className="py-12 text-center text-gray-400">No announcements yet.</CardContent></Card>
      ) : (
        <div className="space-y-3">
          {announcements.map((ann) => (
            <Card key={ann.id} className={ann.isPinned ? 'border-blue-200 bg-blue-50/30' : ''}>
              <CardHeader className="pb-2">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2 flex-wrap">
                    <CardTitle className="text-base">{ann.title}</CardTitle>
                    {ann.isPinned && <Badge variant="secondary">Pinned</Badge>}
                  </div>
                  {isAdmin && (
                    <div className="flex gap-1 flex-shrink-0">
                      <Button size="sm" variant="outline" onClick={() => togglePin(ann)}>
                        {ann.isPinned ? 'Unpin' : 'Pin'}
                      </Button>
                      <Button size="sm" variant="destructive" onClick={() => deleteAnn(ann.id)}>Delete</Button>
                    </div>
                  )}
                </div>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-gray-700 whitespace-pre-wrap">{ann.body}</p>
                <p className="text-xs text-gray-400 mt-2">{new Date(ann.createdAt).toLocaleString()}</p>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

export default function AnnouncementsPage() {
  return (
    <Suspense fallback={<p className="text-gray-400 p-6">Loading...</p>}>
      <AnnouncementsPageInner />
    </Suspense>
  );
}
