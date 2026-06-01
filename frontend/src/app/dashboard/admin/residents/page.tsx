'use client';
import { useEffect, useState, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { toast } from 'sonner';
import api from '../../../../lib/api';
import { Button } from '../../../../components/ui/button';
import { Badge } from '../../../../components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '../../../../components/ui/card';

interface ResidentProfile {
  id: string;
  status: string;
  occupancyType: string;
  numberOfOccupants: number;
  user: { id: string; email: string; phone: string | null };
  house: { houseNumber: string; block: { name: string } | null } | null;
}

const STATUS_COLORS: Record<string, string> = {
  APPROVED: 'default',
  PENDING: 'secondary',
  SUSPENDED: 'destructive',
  REJECTED: 'destructive',
};

function ResidentsManagementPageInner() {
  const searchParams = useSearchParams();
  const estateId = searchParams.get('estateId') || '';
  const [residents, setResidents] = useState<ResidentProfile[]>([]);
  const [filter, setFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [houses, setHouses] = useState<{ id: string; houseNumber: string; block: { name: string } | null }[]>([]);

  const load = () => {
    if (!estateId) return;
    const url = `/estate-admin/residents?estateId=${estateId}${filter ? `&status=${filter}` : ''}`;
    api.get(url)
      .then((res) => setResidents(res.data))
      .catch(() => toast.error('Failed to load residents'))
      .finally(() => setLoading(false));
  };

  useEffect(() => { setLoading(true); load(); }, [estateId, filter]);

  useEffect(() => {
    if (!estateId) return;
    api.get(`/estate-admin/houses?estateId=${estateId}`)
      .then((res) => setHouses(res.data.filter((h: any) => !h.residentProfile)))
      .catch(() => {});
  }, [estateId]);

  async function updateStatus(id: string, status: string) {
    try {
      await api.put(`/estate-admin/residents/${id}/status?estateId=${estateId}`, { status });
      toast.success(`Resident ${status.toLowerCase()}`);
      load();
    } catch { toast.error('Failed to update status'); }
  }

  async function assignHouse(profileId: string, houseId: string) {
    try {
      await api.put(`/estate-admin/residents/${profileId}/assign-house?estateId=${estateId}`, { houseId });
      toast.success('House assigned');
      load();
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Failed to assign house');
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Residents ({residents.length})</h1>
        <div className="flex gap-2">
          {['', 'PENDING', 'APPROVED', 'SUSPENDED'].map((s) => (
            <Button
              key={s}
              size="sm"
              variant={filter === s ? 'default' : 'outline'}
              onClick={() => setFilter(s)}
            >
              {s || 'All'}
            </Button>
          ))}
        </div>
      </div>

      {loading ? (
        <p className="text-gray-400">Loading...</p>
      ) : residents.length === 0 ? (
        <Card><CardContent className="py-12 text-center text-gray-400">No residents found.</CardContent></Card>
      ) : (
        <div className="space-y-3">
          {residents.map((r) => (
            <Card key={r.id}>
              <CardHeader className="pb-2">
                <div className="flex items-start justify-between gap-2 flex-wrap">
                  <div>
                    <div className="flex items-center gap-2">
                      <CardTitle className="text-sm">{r.user.email}</CardTitle>
                      <Badge variant={STATUS_COLORS[r.status] as any} className="text-xs">{r.status}</Badge>
                    </div>
                    <p className="text-xs text-gray-500 mt-0.5">
                      {r.house
                        ? `${r.house.block ? r.house.block.name + ' - ' : ''}House ${r.house.houseNumber}`
                        : 'No house assigned'}
                      {' · '}{r.occupancyType}{' · '}{r.numberOfOccupants} occupant{r.numberOfOccupants !== 1 ? 's' : ''}
                    </p>
                  </div>
                  <div className="flex gap-1 flex-wrap">
                    {r.status === 'PENDING' && (
                      <>
                        <Button size="sm" variant="default" onClick={() => updateStatus(r.id, 'APPROVED')}>Approve</Button>
                        <Button size="sm" variant="destructive" onClick={() => updateStatus(r.id, 'REJECTED')}>Reject</Button>
                      </>
                    )}
                    {r.status === 'APPROVED' && (
                      <Button size="sm" variant="outline" onClick={() => updateStatus(r.id, 'SUSPENDED')}>Suspend</Button>
                    )}
                    {r.status === 'SUSPENDED' && (
                      <Button size="sm" variant="default" onClick={() => updateStatus(r.id, 'APPROVED')}>Reactivate</Button>
                    )}
                  </div>
                </div>
              </CardHeader>
              {!r.house && houses.length > 0 && (
                <CardContent className="pt-0">
                  <div className="flex items-center gap-2">
                    <select
                      className="border rounded p-1 text-xs flex-1"
                      onChange={(e) => e.target.value && assignHouse(r.id, e.target.value)}
                      defaultValue=""
                    >
                      <option value="">Assign a house...</option>
                      {houses.map((h) => (
                        <option key={h.id} value={h.id}>
                          {h.block ? `${h.block.name} - ` : ''}House {h.houseNumber}
                        </option>
                      ))}
                    </select>
                  </div>
                </CardContent>
              )}
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

export default function ResidentsManagementPage() {
  return (
    <Suspense fallback={<p className="text-gray-400 p-6">Loading...</p>}>
      <ResidentsManagementPageInner />
    </Suspense>
  );
}
