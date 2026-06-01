'use client';
import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import api from '../../../lib/api';
import { Card, CardContent } from '../../../components/ui/card';
import { Badge } from '../../../components/ui/badge';

interface AuditLog {
  id: string;
  action: string;
  ipAddress: string | null;
  createdAt: string;
  user: { email: string };
  metadata: Record<string, any> | null;
}

export default function AuditLogsPage() {
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/super-admin/audit-logs')
      .then((res) => { setLogs(res.data.logs); setTotal(res.data.total); })
      .catch(() => toast.error('Failed to load audit logs'))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div>
      <h1 className="text-2xl font-bold mb-6">Audit Logs ({total})</h1>
      {loading ? (
        <p className="text-gray-500">Loading...</p>
      ) : (
        <div className="space-y-2">
          {logs.map((log) => (
            <Card key={log.id}>
              <CardContent className="py-3 flex items-center justify-between">
                <div>
                  <span className="font-medium text-sm">{log.user.email}</span>
                  <span className="mx-2 text-gray-400">·</span>
                  <Badge variant="outline" className="text-xs">{log.action}</Badge>
                  {log.metadata && (
                    <span className="ml-2 text-xs text-gray-400">{JSON.stringify(log.metadata)}</span>
                  )}
                </div>
                <div className="text-xs text-gray-400">
                  {log.ipAddress && <span className="mr-2">{log.ipAddress}</span>}
                  {new Date(log.createdAt).toLocaleString()}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
