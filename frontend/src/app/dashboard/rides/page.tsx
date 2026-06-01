'use client';
import { useEffect, useState, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { toast } from 'sonner';
import api from '../../../lib/api';
import { Badge } from '../../../components/ui/badge';
import { Button } from '../../../components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '../../../components/ui/card';

interface RideRequest {
  id: string;
  pickupLocation: string;
  dropoffLocation: string;
  status: string;
  createdAt: string;
}

const STATUS_COLOR: Record<string, string> = {
  REQUESTED: 'secondary',
  CONFIRMED: 'default',
  IN_PROGRESS: 'default',
  COMPLETED: 'default',
  CANCELLED: 'destructive',
};

function RidesPageInner() {
  const searchParams = useSearchParams();
  const estateId = searchParams.get('estateId') || '';
  const [rides, setRides] = useState<RideRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ pickupLocation: '', dropoffLocation: '' });
  const [submitting, setSubmitting] = useState(false);
  const [redirectUrl, setRedirectUrl] = useState<string | null>(null);
  const [featureDisabled, setFeatureDisabled] = useState(false);

  const loadRides = () => {
    if (!estateId) return;
    api.get(`/rides/mine?estateId=${estateId}`)
      .then((res) => setRides(res.data))
      .catch(() => {})
      .finally(() => setLoading(false));
  };

  useEffect(() => { loadRides(); }, [estateId]);

  async function requestRide(e: React.FormEvent) {
    e.preventDefault();
    if (!estateId) return;
    setSubmitting(true);
    try {
      const res = await api.post(`/rides/request?estateId=${estateId}`, form);
      if (res.data.mode === 'redirect') {
        setRedirectUrl(res.data.redirectUrl);
      } else {
        toast.success('Ride requested!');
        setForm({ pickupLocation: '', dropoffLocation: '' });
        setShowForm(false);
        loadRides();
      }
    } catch (err: any) {
      if (err.response?.status === 403) {
        setFeatureDisabled(true);
      } else {
        toast.error(err.response?.data?.message || 'Failed to request ride');
      }
    } finally {
      setSubmitting(false);
    }
  }

  if (featureDisabled) {
    return (
      <div className="space-y-4">
        <h1 className="text-2xl font-bold">Rides</h1>
        <Card>
          <CardContent className="py-16 text-center text-gray-400">
            <p className="text-5xl mb-4">🚗</p>
            <p className="font-medium text-gray-600">Ride feature is coming soon</p>
            <p className="text-sm mt-1">This feature is not yet enabled for your estate.</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (redirectUrl) {
    return (
      <div className="space-y-4">
        <h1 className="text-2xl font-bold">Rides</h1>
        <Card>
          <CardContent className="py-12 text-center space-y-4">
            <p className="text-5xl">🚗</p>
            <p className="font-medium">Your estate uses an external ride app.</p>
            <a href={redirectUrl} target="_blank" rel="noopener noreferrer">
              <Button>Open Ride App →</Button>
            </a>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Rides</h1>
        <Button size="sm" onClick={() => setShowForm(!showForm)}>
          {showForm ? 'Cancel' : '+ Request Ride'}
        </Button>
      </div>

      {showForm && (
        <Card>
          <CardHeader><CardTitle>Book a Ride</CardTitle></CardHeader>
          <CardContent>
            <form onSubmit={requestRide} className="space-y-3">
              <div>
                <label className="text-xs text-gray-600 mb-1 block">Pickup Location</label>
                <input
                  className="border rounded p-2 text-sm w-full"
                  placeholder="e.g. Block A Gate"
                  value={form.pickupLocation}
                  onChange={(e) => setForm((f) => ({ ...f, pickupLocation: e.target.value }))}
                  required
                />
              </div>
              <div>
                <label className="text-xs text-gray-600 mb-1 block">Dropoff Location</label>
                <input
                  className="border rounded p-2 text-sm w-full"
                  placeholder="e.g. Ikeja Mall"
                  value={form.dropoffLocation}
                  onChange={(e) => setForm((f) => ({ ...f, dropoffLocation: e.target.value }))}
                  required
                />
              </div>
              <Button type="submit" disabled={submitting}>
                {submitting ? 'Requesting...' : 'Request Ride'}
              </Button>
            </form>
          </CardContent>
        </Card>
      )}

      {loading ? (
        <p className="text-gray-400">Loading...</p>
      ) : rides.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center text-gray-400">
            No ride requests yet.
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {rides.map((ride) => (
            <Card key={ride.id}>
              <CardContent className="p-4">
                <div className="flex items-start justify-between gap-2">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 text-sm">
                      <span className="text-green-600">📍</span>
                      <span>{ride.pickupLocation}</span>
                    </div>
                    <div className="flex items-center gap-2 text-sm">
                      <span className="text-red-500">🏁</span>
                      <span>{ride.dropoffLocation}</span>
                    </div>
                    <p className="text-xs text-gray-400">{new Date(ride.createdAt).toLocaleString()}</p>
                  </div>
                  <Badge variant={STATUS_COLOR[ride.status] as any} className="text-xs">
                    {ride.status.replace(/_/g, ' ')}
                  </Badge>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

export default function RidesPage() {
  return (
    <Suspense fallback={<p className="text-gray-400 p-6">Loading...</p>}>
      <RidesPageInner />
    </Suspense>
  );
}
