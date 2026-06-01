'use client';
import { useEffect, useState, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import api from '../../lib/api';
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/card';
import { Badge } from '../../components/ui/badge';

interface Announcement {
  id: string;
  title: string;
  body: string;
  isPinned: boolean;
  createdAt: string;
}

interface Event {
  id: string;
  title: string;
  location: string | null;
  startAt: string;
}

function DashboardHomeInner() {
  const searchParams = useSearchParams();
  const estateId = searchParams.get('estateId');
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [events, setEvents] = useState<Event[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!estateId) { setLoading(false); return; }
    Promise.all([
      api.get(`/announcements?estateId=${estateId}&limit=5`),
      api.get(`/events?estateId=${estateId}&upcoming=true&limit=5`),
    ]).then(([ann, ev]) => {
      setAnnouncements(ann.data.announcements);
      setEvents(ev.data.events);
    }).catch(() => {}).finally(() => setLoading(false));
  }, [estateId]);

  if (!estateId) return null;

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Dashboard</h1>

      {loading ? (
        <p className="text-gray-400">Loading...</p>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div>
            <div className="flex items-center justify-between mb-3">
              <h2 className="font-semibold text-lg">Recent Announcements</h2>
              <Link href={`/dashboard/announcements?estateId=${estateId}`} className="text-sm text-blue-600 hover:underline">
                View all
              </Link>
            </div>
            {announcements.length === 0 ? (
              <Card><CardContent className="py-8 text-center text-gray-400">No announcements yet</CardContent></Card>
            ) : (
              <div className="space-y-3">
                {announcements.map((ann) => (
                  <Card key={ann.id}>
                    <CardHeader className="pb-1">
                      <div className="flex items-center gap-2">
                        <CardTitle className="text-sm font-semibold">{ann.title}</CardTitle>
                        {ann.isPinned && <Badge variant="secondary" className="text-xs">Pinned</Badge>}
                      </div>
                    </CardHeader>
                    <CardContent>
                      <p className="text-sm text-gray-600 line-clamp-2">{ann.body}</p>
                      <p className="text-xs text-gray-400 mt-1">{new Date(ann.createdAt).toLocaleDateString()}</p>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </div>

          <div>
            <div className="flex items-center justify-between mb-3">
              <h2 className="font-semibold text-lg">Upcoming Events</h2>
              <Link href={`/dashboard/events?estateId=${estateId}`} className="text-sm text-blue-600 hover:underline">
                View all
              </Link>
            </div>
            {events.length === 0 ? (
              <Card><CardContent className="py-8 text-center text-gray-400">No upcoming events</CardContent></Card>
            ) : (
              <div className="space-y-3">
                {events.map((ev) => (
                  <Card key={ev.id}>
                    <CardHeader className="pb-1">
                      <CardTitle className="text-sm font-semibold">{ev.title}</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <p className="text-xs text-gray-500">
                        {new Date(ev.startAt).toLocaleDateString(undefined, {
                          weekday: 'short', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit',
                        })}
                        {ev.location && ` · ${ev.location}`}
                      </p>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 pt-2">
        {[
          { label: 'Maintenance', href: `/dashboard/maintenance?estateId=${estateId}` },
          { label: 'Visitors', href: `/dashboard/visitors?estateId=${estateId}` },
          { label: 'Vehicles', href: `/dashboard/vehicles?estateId=${estateId}` },
          { label: 'Profile', href: `/dashboard/profile?estateId=${estateId}` },
        ].map((item) => (
          <Link key={item.label} href={item.href}>
            <Card className="hover:shadow-md transition-shadow cursor-pointer">
              <CardContent className="py-5 text-center">
                <p className="font-medium text-sm">{item.label}</p>
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>
    </div>
  );
}

export default function DashboardHome() {
  return (
    <Suspense fallback={<p className="text-gray-400 p-6">Loading...</p>}>
      <DashboardHomeInner />
    </Suspense>
  );
}
