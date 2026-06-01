'use client';
import { useEffect, useState, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { toast } from 'sonner';
import api from '../../../../lib/api';
import { Card, CardContent, CardHeader, CardTitle } from '../../../../components/ui/card';

interface Overview {
  totalResidents: number;
  occupancyRate: string;
  openMaintenanceRequests: number;
  pendingApprovals: number;
  revenueThisMonth: number;
  overdueInvoices: number;
}

interface GrowthPoint {
  month: string;
  count: number;
}

interface FinancePoint {
  month: string;
  revenue: number;
  invoiceCount: number;
}

interface MaintenanceAnalytics {
  byCategoryStatus: { status: string; _count: { status: number } }[];
}

function AnalyticsPageInner() {
  const searchParams = useSearchParams();
  const estateId = searchParams.get('estateId') || '';
  const [overview, setOverview] = useState<Overview | null>(null);
  const [growth, setGrowth] = useState<GrowthPoint[]>([]);
  const [finance, setFinance] = useState<FinancePoint[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!estateId) return;
    Promise.all([
      api.get(`/estate-admin/analytics/overview?estateId=${estateId}`),
      api.get(`/estate-admin/analytics/residents?estateId=${estateId}`),
      api.get(`/estate-admin/analytics/finance?estateId=${estateId}`),
    ]).then(([ov, gr, fi]) => {
      setOverview(ov.data);
      setGrowth(gr.data.map((d: any) => ({ month: d.month, count: Number(d.count) })));
      setFinance(fi.data.map((d: any) => ({ month: d.month, revenue: Number(d.revenue || 0), invoiceCount: Number(d.invoiceCount || 0) })));
    }).catch(() => toast.error('Failed to load analytics'))
      .finally(() => setLoading(false));
  }, [estateId]);

  if (loading) return <p className="text-gray-400">Loading analytics...</p>;
  if (!overview) return <p className="text-gray-400">No data available.</p>;

  const statCards = [
    { label: 'Approved Residents', value: overview.totalResidents, color: 'text-blue-600' },
    { label: 'Occupancy Rate', value: overview.occupancyRate, color: 'text-green-600' },
    { label: 'Open Maintenance', value: overview.openMaintenanceRequests, color: 'text-yellow-600' },
    { label: 'Pending Approvals', value: overview.pendingApprovals, color: 'text-orange-500' },
    { label: 'Revenue This Month', value: `₦${overview.revenueThisMonth.toLocaleString()}`, color: 'text-emerald-600' },
    { label: 'Overdue Invoices', value: overview.overdueInvoices, color: 'text-red-600' },
  ];

  const maxGrowth = Math.max(...growth.map((d) => d.count), 1);
  const maxRevenue = Math.max(...finance.map((d) => d.revenue), 1);

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Analytics Overview</h1>

      <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
        {statCards.map((s) => (
          <Card key={s.label}>
            <CardHeader className="pb-1">
              <CardTitle className="text-xs font-medium text-gray-500">{s.label}</CardTitle>
            </CardHeader>
            <CardContent>
              <p className={`text-2xl font-bold ${s.color}`}>{s.value}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      {growth.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-sm">Resident Growth (Last 12 Months)</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-end gap-1 h-32">
              {growth.map((d) => (
                <div key={d.month} className="flex-1 flex flex-col items-center gap-1">
                  <span className="text-xs text-gray-500">{d.count}</span>
                  <div
                    className="w-full bg-blue-400 rounded-t"
                    style={{ height: `${(d.count / maxGrowth) * 96}px`, minHeight: '4px' }}
                  />
                  <span className="text-xs text-gray-400 rotate-45 origin-left" style={{ fontSize: '9px' }}>
                    {d.month.slice(5)}
                  </span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {finance.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-sm">Revenue Trend (Last 6 Months)</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-end gap-1 h-32">
              {finance.map((d) => (
                <div key={d.month} className="flex-1 flex flex-col items-center gap-1">
                  <span className="text-xs text-gray-500">₦{(d.revenue / 1000).toFixed(0)}k</span>
                  <div
                    className="w-full bg-emerald-400 rounded-t"
                    style={{ height: `${(d.revenue / maxRevenue) * 96}px`, minHeight: '4px' }}
                  />
                  <span className="text-xs text-gray-400" style={{ fontSize: '9px' }}>
                    {d.month.slice(5)}
                  </span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

export default function AnalyticsPage() {
  return (
    <Suspense fallback={<p className="text-gray-400 p-6">Loading...</p>}>
      <AnalyticsPageInner />
    </Suspense>
  );
}
