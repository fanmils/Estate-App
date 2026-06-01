'use client';
import { useEffect, useState, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { toast } from 'sonner';
import api from '../../../../lib/api';
import { Button } from '../../../../components/ui/button';
import { Badge } from '../../../../components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '../../../../components/ui/card';

interface Block {
  id: string;
  name: string;
  _count: { houses: number };
}

interface House {
  id: string;
  houseNumber: string;
  unitType: string;
  isOccupied: boolean;
  block: { name: string } | null;
  residentProfile: { user: { email: string } } | null;
}

function HousesManagementPageInner() {
  const searchParams = useSearchParams();
  const estateId = searchParams.get('estateId') || '';
  const [blocks, setBlocks] = useState<Block[]>([]);
  const [houses, setHouses] = useState<House[]>([]);
  const [loading, setLoading] = useState(true);
  const [blockForm, setBlockForm] = useState('');
  const [houseForm, setHouseForm] = useState({ houseNumber: '', blockId: '', unitType: 'APARTMENT' });
  const [addingBlock, setAddingBlock] = useState(false);
  const [addingHouse, setAddingHouse] = useState(false);

  const load = () => {
    if (!estateId) return;
    Promise.all([
      api.get(`/estate-admin/blocks?estateId=${estateId}`),
      api.get(`/estate-admin/houses?estateId=${estateId}`),
    ]).then(([b, h]) => { setBlocks(b.data); setHouses(h.data); })
      .catch(() => toast.error('Failed to load data'))
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, [estateId]);

  async function createBlock(e: React.FormEvent) {
    e.preventDefault();
    setAddingBlock(true);
    try {
      await api.post(`/estate-admin/blocks?estateId=${estateId}`, { name: blockForm });
      toast.success('Block created');
      setBlockForm('');
      load();
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Failed to create block');
    } finally { setAddingBlock(false); }
  }

  async function createHouse(e: React.FormEvent) {
    e.preventDefault();
    setAddingHouse(true);
    try {
      await api.post(`/estate-admin/houses?estateId=${estateId}`, {
        houseNumber: houseForm.houseNumber,
        blockId: houseForm.blockId || undefined,
        unitType: houseForm.unitType,
      });
      toast.success('House created');
      setHouseForm({ houseNumber: '', blockId: '', unitType: 'APARTMENT' });
      load();
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Failed to create house');
    } finally { setAddingHouse(false); }
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Houses & Blocks</h1>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card>
          <CardHeader><CardTitle>Blocks ({blocks.length})</CardTitle></CardHeader>
          <CardContent className="space-y-3">
            {blocks.map((b) => (
              <div key={b.id} className="flex items-center justify-between text-sm py-1 border-b last:border-0">
                <span>{b.name}</span>
                <Badge variant="secondary">{b._count.houses} houses</Badge>
              </div>
            ))}
            <form onSubmit={createBlock} className="flex gap-2 pt-2">
              <input
                className="border rounded p-2 text-sm flex-1"
                placeholder="Block name (e.g. Block A)"
                value={blockForm}
                onChange={(e) => setBlockForm(e.target.value)}
                required
              />
              <Button type="submit" size="sm" disabled={addingBlock}>Add</Button>
            </form>
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle>Add House</CardTitle></CardHeader>
          <CardContent>
            <form onSubmit={createHouse} className="space-y-2">
              <input
                className="border rounded p-2 text-sm w-full"
                placeholder="House number (e.g. 12A)"
                value={houseForm.houseNumber}
                onChange={(e) => setHouseForm((f) => ({ ...f, houseNumber: e.target.value }))}
                required
              />
              <select
                className="border rounded p-2 text-sm w-full"
                value={houseForm.blockId}
                onChange={(e) => setHouseForm((f) => ({ ...f, blockId: e.target.value }))}
              >
                <option value="">No block</option>
                {blocks.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
              </select>
              <select
                className="border rounded p-2 text-sm w-full"
                value={houseForm.unitType}
                onChange={(e) => setHouseForm((f) => ({ ...f, unitType: e.target.value }))}
              >
                {['APARTMENT', 'TERRACE', 'DETACHED', 'STUDIO'].map((t) => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </select>
              <Button type="submit" disabled={addingHouse}>{addingHouse ? 'Creating...' : 'Create House'}</Button>
            </form>
          </CardContent>
        </Card>
      </div>

      {loading ? (
        <p className="text-gray-400">Loading...</p>
      ) : (
        <div>
          <h2 className="font-semibold mb-3">All Houses ({houses.length})</h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
            {houses.map((h) => (
              <Card key={h.id} className={h.isOccupied ? 'border-green-200 bg-green-50/30' : ''}>
                <CardContent className="py-3 px-3">
                  <div className="flex items-center justify-between mb-1">
                    <span className="font-mono text-sm font-medium">
                      {h.block ? `${h.block.name}-` : ''}{h.houseNumber}
                    </span>
                    <Badge variant={h.isOccupied ? 'default' : 'secondary'} className="text-xs">
                      {h.isOccupied ? 'Occupied' : 'Vacant'}
                    </Badge>
                  </div>
                  <p className="text-xs text-gray-500">{h.unitType}</p>
                  {h.residentProfile && (
                    <p className="text-xs text-gray-400 truncate">{h.residentProfile.user.email}</p>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export default function HousesManagementPage() {
  return (
    <Suspense fallback={<p className="text-gray-400 p-6">Loading...</p>}>
      <HousesManagementPageInner />
    </Suspense>
  );
}
