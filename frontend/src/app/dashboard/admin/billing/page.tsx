'use client';
import { useEffect, useState, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { toast } from 'sonner';
import api from '../../../../lib/api';
import { Button } from '../../../../components/ui/button';
import { Badge } from '../../../../components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '../../../../components/ui/card';

interface Invoice {
  id: string;
  residentId: string;
  amount: number;
  description: string;
  dueDate: string;
  status: string;
  createdAt: string;
  payments: { id: string; amount: number }[];
}

interface Levy {
  id: string;
  name: string;
  amount: number;
  frequency: string;
  isActive: boolean;
}

const STATUS_COLOR: Record<string, string> = {
  PENDING: 'secondary',
  PAID: 'default',
  OVERDUE: 'destructive',
  CANCELLED: 'outline',
};

const TABS = ['Invoices', 'Levies'];

function AdminBillingPageInner() {
  const searchParams = useSearchParams();
  const estateId = searchParams.get('estateId') || '';
  const [tab, setTab] = useState('Invoices');
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [levies, setLevies] = useState<Levy[]>([]);
  const [loading, setLoading] = useState(true);

  const [showInvoiceForm, setShowInvoiceForm] = useState(false);
  const [invoiceForm, setInvoiceForm] = useState({ residentId: '', houseId: '', amount: '', description: '', dueDate: '' });

  const [showLevyForm, setShowLevyForm] = useState(false);
  const [levyForm, setLevyForm] = useState({ name: '', amount: '', frequency: 'MONTHLY' });

  const [showBulkForm, setShowBulkForm] = useState(false);
  const [bulkForm, setBulkForm] = useState({ amount: '', description: '', dueDate: '', applyToAll: true });

  function loadInvoices() {
    api.get(`/estate-admin/invoices?estateId=${estateId}&limit=50`)
      .then((res) => setInvoices(res.data.invoices))
      .catch(() => toast.error('Failed to load invoices'));
  }

  function loadLevies() {
    api.get(`/estate-admin/levies?estateId=${estateId}`)
      .then((res) => setLevies(res.data))
      .catch(() => {});
  }

  useEffect(() => {
    if (!estateId) return;
    Promise.all([
      api.get(`/estate-admin/invoices?estateId=${estateId}&limit=50`),
      api.get(`/estate-admin/levies?estateId=${estateId}`),
    ]).then(([invRes, levRes]) => {
      setInvoices(invRes.data.invoices);
      setLevies(levRes.data);
    }).catch(() => toast.error('Failed to load data'))
      .finally(() => setLoading(false));
  }, [estateId]);

  async function createInvoice(e: React.FormEvent) {
    e.preventDefault();
    try {
      await api.post(`/estate-admin/invoices?estateId=${estateId}`, {
        ...invoiceForm,
        amount: parseFloat(invoiceForm.amount),
      });
      toast.success('Invoice created');
      setShowInvoiceForm(false);
      setInvoiceForm({ residentId: '', houseId: '', amount: '', description: '', dueDate: '' });
      loadInvoices();
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Failed to create invoice');
    }
  }

  async function createBulkInvoices(e: React.FormEvent) {
    e.preventDefault();
    try {
      const res = await api.post(`/estate-admin/invoices/bulk?estateId=${estateId}`, {
        ...bulkForm,
        amount: parseFloat(bulkForm.amount),
      });
      toast.success(`Created ${res.data.created} invoices`);
      setShowBulkForm(false);
      loadInvoices();
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Failed to create bulk invoices');
    }
  }

  async function cancelInvoice(id: string) {
    try {
      await api.put(`/estate-admin/invoices/${id}/cancel?estateId=${estateId}`);
      toast.success('Invoice cancelled');
      loadInvoices();
    } catch { toast.error('Failed to cancel invoice'); }
  }

  async function createLevy(e: React.FormEvent) {
    e.preventDefault();
    try {
      await api.post(`/estate-admin/levies?estateId=${estateId}`, {
        ...levyForm,
        amount: parseFloat(levyForm.amount),
      });
      toast.success('Levy created');
      setShowLevyForm(false);
      setLevyForm({ name: '', amount: '', frequency: 'MONTHLY' });
      loadLevies();
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Failed to create levy');
    }
  }

  async function toggleLevy(id: string, isActive: boolean) {
    try {
      await api.put(`/estate-admin/levies/${id}?estateId=${estateId}`, { isActive: !isActive });
      toast.success(isActive ? 'Levy deactivated' : 'Levy activated');
      loadLevies();
    } catch { toast.error('Failed to update levy'); }
  }

  if (loading) return <p className="text-gray-400">Loading billing...</p>;

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Billing Management</h1>

      <div className="flex gap-2 border-b">
        {TABS.map((t) => (
          <button
            key={t}
            className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors ${
              tab === t ? 'border-blue-600 text-blue-600' : 'border-transparent text-gray-500 hover:text-gray-700'
            }`}
            onClick={() => setTab(t)}
          >
            {t}
          </button>
        ))}
      </div>

      {tab === 'Invoices' && (
        <div className="space-y-4">
          <div className="flex gap-2 flex-wrap">
            <Button size="sm" onClick={() => { setShowInvoiceForm(!showInvoiceForm); setShowBulkForm(false); }}>
              {showInvoiceForm ? 'Cancel' : '+ Single Invoice'}
            </Button>
            <Button size="sm" variant="outline" onClick={() => { setShowBulkForm(!showBulkForm); setShowInvoiceForm(false); }}>
              {showBulkForm ? 'Cancel' : '+ Bulk Invoices'}
            </Button>
          </div>

          {showInvoiceForm && (
            <Card>
              <CardContent className="pt-4">
                <form onSubmit={createInvoice} className="space-y-3">
                  <div className="grid grid-cols-2 gap-3">
                    <input className="border rounded px-3 py-2 text-sm" placeholder="Resident Profile ID" value={invoiceForm.residentId}
                      onChange={(e) => setInvoiceForm({ ...invoiceForm, residentId: e.target.value })} required />
                    <input className="border rounded px-3 py-2 text-sm" placeholder="House ID" value={invoiceForm.houseId}
                      onChange={(e) => setInvoiceForm({ ...invoiceForm, houseId: e.target.value })} required />
                    <input className="border rounded px-3 py-2 text-sm" type="number" placeholder="Amount (₦)" value={invoiceForm.amount}
                      onChange={(e) => setInvoiceForm({ ...invoiceForm, amount: e.target.value })} required />
                    <input className="border rounded px-3 py-2 text-sm" type="date" value={invoiceForm.dueDate}
                      onChange={(e) => setInvoiceForm({ ...invoiceForm, dueDate: e.target.value })} required />
                  </div>
                  <input className="w-full border rounded px-3 py-2 text-sm" placeholder="Description" value={invoiceForm.description}
                    onChange={(e) => setInvoiceForm({ ...invoiceForm, description: e.target.value })} required />
                  <Button type="submit" size="sm">Create Invoice</Button>
                </form>
              </CardContent>
            </Card>
          )}

          {showBulkForm && (
            <Card>
              <CardContent className="pt-4">
                <p className="text-xs text-gray-500 mb-3">Generates invoices for all approved residents.</p>
                <form onSubmit={createBulkInvoices} className="space-y-3">
                  <div className="grid grid-cols-2 gap-3">
                    <input className="border rounded px-3 py-2 text-sm" type="number" placeholder="Amount per resident (₦)"
                      value={bulkForm.amount} onChange={(e) => setBulkForm({ ...bulkForm, amount: e.target.value })} required />
                    <input className="border rounded px-3 py-2 text-sm" type="date" value={bulkForm.dueDate}
                      onChange={(e) => setBulkForm({ ...bulkForm, dueDate: e.target.value })} required />
                  </div>
                  <input className="w-full border rounded px-3 py-2 text-sm" placeholder="Description (e.g. June Service Charge)"
                    value={bulkForm.description} onChange={(e) => setBulkForm({ ...bulkForm, description: e.target.value })} required />
                  <Button type="submit" size="sm">Generate Bulk Invoices</Button>
                </form>
              </CardContent>
            </Card>
          )}

          <div className="space-y-2">
            {invoices.map((inv) => (
              <Card key={inv.id}>
                <CardContent className="py-3 flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium">{inv.description}</p>
                    <p className="text-xs text-gray-500">
                      ₦{inv.amount.toLocaleString()} · Due {new Date(inv.dueDate).toLocaleDateString()}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant={STATUS_COLOR[inv.status] as any}>{inv.status}</Badge>
                    {inv.status === 'PENDING' && (
                      <Button variant="ghost" size="sm" className="text-xs" onClick={() => cancelInvoice(inv.id)}>
                        Cancel
                      </Button>
                    )}
                  </div>
                </CardContent>
              </Card>
            ))}
            {invoices.length === 0 && (
              <Card><CardContent className="py-8 text-center text-gray-400">No invoices</CardContent></Card>
            )}
          </div>
        </div>
      )}

      {tab === 'Levies' && (
        <div className="space-y-4">
          <Button size="sm" onClick={() => setShowLevyForm(!showLevyForm)}>
            {showLevyForm ? 'Cancel' : '+ New Levy'}
          </Button>

          {showLevyForm && (
            <Card>
              <CardContent className="pt-4">
                <form onSubmit={createLevy} className="space-y-3">
                  <div className="grid grid-cols-3 gap-3">
                    <input className="border rounded px-3 py-2 text-sm" placeholder="Name (e.g. Service Charge)"
                      value={levyForm.name} onChange={(e) => setLevyForm({ ...levyForm, name: e.target.value })} required />
                    <input className="border rounded px-3 py-2 text-sm" type="number" placeholder="Amount (₦)"
                      value={levyForm.amount} onChange={(e) => setLevyForm({ ...levyForm, amount: e.target.value })} required />
                    <select className="border rounded px-3 py-2 text-sm" value={levyForm.frequency}
                      onChange={(e) => setLevyForm({ ...levyForm, frequency: e.target.value })}>
                      <option value="MONTHLY">Monthly</option>
                      <option value="QUARTERLY">Quarterly</option>
                      <option value="ANNUALLY">Annually</option>
                    </select>
                  </div>
                  <Button type="submit" size="sm">Create Levy</Button>
                </form>
              </CardContent>
            </Card>
          )}

          <div className="space-y-2">
            {levies.map((levy) => (
              <Card key={levy.id}>
                <CardContent className="py-3 flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium">{levy.name}</p>
                    <p className="text-xs text-gray-500">₦{levy.amount.toLocaleString()} / {levy.frequency}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant={levy.isActive ? 'default' : 'secondary'}>
                      {levy.isActive ? 'Active' : 'Inactive'}
                    </Badge>
                    <Button variant="outline" size="sm" className="text-xs" onClick={() => toggleLevy(levy.id, levy.isActive)}>
                      {levy.isActive ? 'Deactivate' : 'Activate'}
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
            {levies.length === 0 && (
              <Card><CardContent className="py-8 text-center text-gray-400">No levies defined</CardContent></Card>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default function AdminBillingPage() {
  return (
    <Suspense fallback={<p className="text-gray-400 p-6">Loading...</p>}>
      <AdminBillingPageInner />
    </Suspense>
  );
}
