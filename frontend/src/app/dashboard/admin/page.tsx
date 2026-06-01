'use client';
import { useEffect, useState, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import api from '../../../lib/api';
import { Card, CardContent, CardHeader, CardTitle } from '../../../components/ui/card';

interface Stats {
  totalResidents: number;
  pendingResidents: number;
  totalHouses: number;
  occupiedHouses: number;
  totalAnnouncements: number;
  upcomingEvents: number;
}

function EstateAdminDashboardInner() {
  const searchParams = useSearchParams();
  const estateId = searchParams.get('estateId') || '';
  const [stats, setStats] = useState<Stats | null>(null);

  useEffect(() => {
    if (!estateId) return;
    api.get(`/estate-admin/stats?estateId=${estateId}`)
      .then((res) => setStats(res.data))
      .catch(() => {});
  }, [estateId]);

  const statCards = stats ? [
    { label: 'Approved Residents', value: stats.totalResidents, color: 'text-green-600' },
    { label: 'Pending Approval', value: stats.pendingResidents, color: 'text-yellow-600' },
    { label: 'Total Houses', value: stats.totalHouses, color: '' },
    { label: 'Occupied', value: stats.occupiedHouses, color: '' },
    { label: 'Announcements', value: stats.totalAnnouncements, color: '' },
    { label: 'Upcoming Events', value: stats.upcomingEvents, color: 'text-blue-600' },
  ] : [];

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Estate Admin Overview</h1>
      {!stats ? (
        <p className="text-gray-400">Loading stats...</p>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
          {statCards.map((s) => (
            <Card key={s.label}>
              <CardHeader className="pb-1">
                <CardTitle className="text-xs font-medium text-gray-500">{s.label}</CardTitle>
              </CardHeader>
              <CardContent>
                <p className={`text-3xl font-bold ${s.color}`}>{s.value}</p>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

export default function EstateAdminDashboard() {
  return (
    <Suspense fallback={<p className="text-gray-400 p-6">Loading...</p>}>
      <EstateAdminDashboardInner />
    </Suspense>
  );
}
