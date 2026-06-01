'use client';
import { useEffect, useState, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { toast } from 'sonner';
import api from '../../../lib/api';
import { Button } from '../../../components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '../../../components/ui/card';
import { Badge } from '../../../components/ui/badge';

interface Profile {
  id: string;
  estateId: string;
  occupancyType: string;
  status: string;
  numberOfOccupants: number;
  moveInDate: string | null;
  houseId: string | null;
  house: {
    houseNumber: string;
    block: { name: string } | null;
  } | null;
}

interface Estate {
  id: string;
  name: string;
  subdomain: string;
  role: string;
}

const STATUS_COLORS: Record<string, string> = {
  APPROVED: 'default',
  PENDING: 'secondary',
  SUSPENDED: 'destructive',
  REJECTED: 'destructive',
};

function ProfilePageInner() {
  const searchParams = useSearchParams();
  const estateId = searchParams.get('estateId') || '';
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [estates, setEstates] = useState<Estate[]>([]);
  const [loading, setLoading] = useState(true);
  const [joining, setJoining] = useState(false);
  const [joinForm, setJoinForm] = useState({
    estateId: '',
    houseNumber: '',
    occupancyType: 'TENANT',
    numberOfOccupants: '1',
  });

  const load = () => {
    api.get('/residents/me')
      .then((res) => { setProfiles(res.data.profiles); setEstates(res.data.estates); })
      .catch(() => {})
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, []);

  async function joinEstate(e: React.FormEvent) {
    e.preventDefault();
    setJoining(true);
    try {
      await api.post('/residents/join', {
        estateId: joinForm.estateId,
        houseNumber: joinForm.houseNumber || undefined,
        occupancyType: joinForm.occupancyType,
        numberOfOccupants: parseInt(joinForm.numberOfOccupants),
      });
      toast.success('Join request submitted! Waiting for admin approval.');
      setJoinForm({ estateId: '', houseNumber: '', occupancyType: 'TENANT', numberOfOccupants: '1' });
      load();
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Failed to submit join request');
    } finally { setJoining(false); }
  }

  const currentProfile = profiles.find((p) => p.estateId === estateId);

  return (
    <div className="space-y-6 max-w-2xl">
      <h1 className="text-2xl font-bold">Profile</h1>

      {loading ? (
        <p className="text-gray-400">Loading...</p>
      ) : (
        <>
          {currentProfile && (
            <Card>
              <CardHeader>
                <CardTitle>Current Estate Profile</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2 text-sm">
                <div className="flex items-center gap-2">
                  <span className="text-gray-500">Status:</span>
                  <Badge variant={STATUS_COLORS[currentProfile.status] as any}>
                    {currentProfile.status}
                  </Badge>
                </div>
                {currentProfile.house && (
                  <p>
                    <span className="text-gray-500">House:</span>{' '}
                    {currentProfile.house.block ? `${currentProfile.house.block.name} - ` : ''}
                    {currentProfile.house.houseNumber}
                  </p>
                )}
                {!currentProfile.house && (
                  <p className="text-yellow-600 text-sm">No house assigned yet. Contact your estate admin.</p>
                )}
                <p><span className="text-gray-500">Occupancy:</span> {currentProfile.occupancyType}</p>
                <p><span className="text-gray-500">Occupants:</span> {currentProfile.numberOfOccupants}</p>
                {currentProfile.moveInDate && (
                  <p><span className="text-gray-500">Move-in:</span> {new Date(currentProfile.moveInDate).toLocaleDateString()}</p>
                )}
              </CardContent>
            </Card>
          )}

          <Card>
            <CardHeader><CardTitle>My Estates</CardTitle></CardHeader>
            <CardContent>
              {estates.length === 0 ? (
                <p className="text-gray-400 text-sm">Not linked to any estate.</p>
              ) : (
                <div className="space-y-2">
                  {estates.map((es) => (
                    <div key={es.id} className="flex items-center justify-between text-sm py-1 border-b last:border-0">
                      <span>{es.name}</span>
                      <Badge variant="secondary">{es.role}</Badge>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader><CardTitle>Join an Estate</CardTitle></CardHeader>
            <CardContent>
              <form onSubmit={joinEstate} className="space-y-3">
                <div>
                  <label className="text-xs text-gray-500 block mb-1">Estate ID *</label>
                  <input
                    className="border rounded p-2 text-sm w-full"
                    placeholder="Estate ID (ask your admin)"
                    value={joinForm.estateId}
                    onChange={(e) => setJoinForm((f) => ({ ...f, estateId: e.target.value }))}
                    required
                  />
                </div>
                <div>
                  <label className="text-xs text-gray-500 block mb-1">House Number (optional)</label>
                  <input
                    className="border rounded p-2 text-sm w-full"
                    placeholder="e.g. 12A"
                    value={joinForm.houseNumber}
                    onChange={(e) => setJoinForm((f) => ({ ...f, houseNumber: e.target.value }))}
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs text-gray-500 block mb-1">Occupancy Type</label>
                    <select
                      className="border rounded p-2 text-sm w-full"
                      value={joinForm.occupancyType}
                      onChange={(e) => setJoinForm((f) => ({ ...f, occupancyType: e.target.value }))}
                    >
                      <option value="TENANT">Tenant</option>
                      <option value="OWNER">Owner</option>
                    </select>
                  </div>
                  <div>
                    <label className="text-xs text-gray-500 block mb-1">Number of Occupants</label>
                    <input
                      type="number"
                      min="1"
                      className="border rounded p-2 text-sm w-full"
                      value={joinForm.numberOfOccupants}
                      onChange={(e) => setJoinForm((f) => ({ ...f, numberOfOccupants: e.target.value }))}
                    />
                  </div>
                </div>
                <Button type="submit" disabled={joining}>{joining ? 'Submitting...' : 'Request to Join'}</Button>
              </form>
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}

export default function ProfilePage() {
  return (
    <Suspense fallback={<p className="text-gray-400 p-6">Loading...</p>}>
      <ProfilePageInner />
    </Suspense>
  );
}
