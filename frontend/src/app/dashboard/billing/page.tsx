'use client';
import { useEffect, useState, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { toast } from 'sonner';
import api from '../../../lib/api';
import { Badge } from '../../../components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '../../../components/ui/card';

interface Invoice {
  id: string;
  amount: number;
  description: string;
  dueDate: string;
  status: string;
  createdAt: string;
  paidAt: string | null;
  payments: { id: string; amount: number; method: string | null; confirmedAt: string }[];
}

const STATUS_COLOR: Record<string, string> = {
  PENDING: 'secondary',
  PAID: 'default',
  OVERDUE: 'destructive',
  CANCELLED: 'outline',
};

function BillingPageInner() {
  const searchParams = useSearchParams();
  const estateId = searchParams.get('estateId') || '';
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<Invoice | null>(null);

  useEffect(() => {
    if (!estateId) return;
    api.get(`/billing/me/invoices?estateId=${estateId}`)
      .then((res) => setInvoices(res.data))
      .catch(() => toast.error('Failed to load invoices'))
      .finally(() => setLoading(false));
  }, [estateId]);

  const totalOwed = invoices
    .filter((i) => i.status === 'PENDING' || i.status === 'OVERDUE')
    .reduce((s, i) => s + i.amount, 0);

  if (loading) return <p className="text-gray-400">Loading billing...</p>;

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">My Billing</h1>

      {totalOwed > 0 && (
        <Card className="border-red-200 bg-red-50">
          <CardContent className="py-4">
            <p className="text-sm font-medium text-red-700">
              Outstanding balance: <span className="font-bold">₦{totalOwed.toLocaleString()}</span>
            </p>
            <p className="text-xs text-red-500 mt-1">Please contact the estate admin to make payment arrangements.</p>
          </CardContent>
        </Card>
      )}

      {invoices.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center text-gray-400">No invoices yet</CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {invoices.map((inv) => (
            <Card
              key={inv.id}
              className="cursor-pointer hover:shadow-md transition-shadow"
              onClick={() => setSelected(selected?.id === inv.id ? null : inv)}
            >
              <CardHeader className="pb-2">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-sm font-semibold">{inv.description}</CardTitle>
                  <Badge variant={STATUS_COLOR[inv.status] as any}>{inv.status}</Badge>
                </div>
              </CardHeader>
              <CardContent>
                <div className="flex items-center justify-between text-sm">
                  <span className="font-bold text-lg">₦{inv.amount.toLocaleString()}</span>
                  <span className="text-gray-500 text-xs">
                    Due: {new Date(inv.dueDate).toLocaleDateString()}
                  </span>
                </div>

                {selected?.id === inv.id && (
                  <div className="mt-3 pt-3 border-t space-y-2">
                    <p className="text-xs text-gray-500">
                      Created: {new Date(inv.createdAt).toLocaleDateString()}
                    </p>
                    {inv.paidAt && (
                      <p className="text-xs text-green-600">
                        Paid: {new Date(inv.paidAt).toLocaleDateString()}
                      </p>
                    )}
                    {inv.payments.length > 0 && (
                      <div>
                        <p className="text-xs font-semibold text-gray-600 mb-1">Payment History:</p>
                        {inv.payments.map((p) => (
                          <div key={p.id} className="text-xs text-gray-500 flex justify-between">
                            <span>₦{p.amount.toLocaleString()} {p.method && `(${p.method})`}</span>
                            <span>{new Date(p.confirmedAt).toLocaleDateString()}</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

export default function BillingPage() {
  return (
    <Suspense fallback={<p className="text-gray-400 p-6">Loading...</p>}>
      <BillingPageInner />
    </Suspense>
  );
}
