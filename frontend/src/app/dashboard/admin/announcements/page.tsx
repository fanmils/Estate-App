'use client';
import { useState, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import api from '../../../../lib/api';
import { Button } from '../../../../components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '../../../../components/ui/card';

function PostAnnouncementPageInner() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const estateId = searchParams.get('estateId') || '';
  const [form, setForm] = useState({ title: '', body: '', isPinned: false });
  const [loading, setLoading] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    try {
      await api.post(`/announcements?estateId=${estateId}`, form);
      toast.success('Announcement posted');
      router.push(`/dashboard/announcements?estateId=${estateId}`);
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Failed to post announcement');
    } finally { setLoading(false); }
  }

  return (
    <div className="max-w-xl space-y-4">
      <h1 className="text-2xl font-bold">Post Announcement</h1>
      <Card>
        <CardHeader><CardTitle>New Announcement</CardTitle></CardHeader>
        <CardContent>
          <form onSubmit={submit} className="space-y-3">
            <input
              className="border rounded p-2 text-sm w-full"
              placeholder="Title *"
              value={form.title}
              onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
              required
            />
            <textarea
              className="border rounded p-2 text-sm w-full h-32 resize-none"
              placeholder="Write your announcement..."
              value={form.body}
              onChange={(e) => setForm((f) => ({ ...f, body: e.target.value }))}
              required
            />
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={form.isPinned}
                onChange={(e) => setForm((f) => ({ ...f, isPinned: e.target.checked }))}
              />
              Pin this announcement
            </label>
            <div className="flex gap-2">
              <Button type="submit" disabled={loading}>{loading ? 'Posting...' : 'Post Announcement'}</Button>
              <Button type="button" variant="outline" onClick={() => router.back()}>Cancel</Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}

export default function PostAnnouncementPage() {
  return (
    <Suspense fallback={<p className="text-gray-400 p-6">Loading...</p>}>
      <PostAnnouncementPageInner />
    </Suspense>
  );
}
