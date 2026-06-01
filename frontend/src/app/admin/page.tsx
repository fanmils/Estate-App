'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import api from '../../lib/api';
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/card';

interface Stats {
  totalEstates: number;
  activeEstates: number;
}

export default function AdminDashboard() {
  const [stats, setStats] = useState<Stats | null>(null);

  useEffect(() => {
    api.get('/super-admin/estates?limit=1').then((res) => {
      setStats({ totalEstates: res.data.total, activeEstates: res.data.total });
    }).catch(() => {});
  }, []);

  return (
    <div>
      <h1 className="text-2xl font-bold mb-6">Super Admin Dashboard</h1>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-gray-500">Total Estates</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold">{stats?.totalEstates ?? '—'}</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-gray-500">Active Estates</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold text-green-600">{stats?.activeEstates ?? '—'}</p>
          </CardContent>
        </Card>
      </div>
      <div className="flex gap-4">
        <Link href="/admin/estates" className="text-blue-600 hover:underline text-sm">View all estates →</Link>
        <Link href="/admin/estates/new" className="text-blue-600 hover:underline text-sm">Create new estate →</Link>
      </div>
    </div>
  );
}
