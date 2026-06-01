'use client';
import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { toast } from 'sonner';
import api from '../../../../lib/api';
import { Button } from '../../../../components/ui/button';
import { Input } from '../../../../components/ui/input';
import { Label } from '../../../../components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '../../../../components/ui/card';
import { Badge } from '../../../../components/ui/badge';

interface Estate {
  id: string;
  name: string;
  subdomain: string;
  logoUrl: string | null;
  primaryColor: string;
  secondaryColor: string;
  isActive: boolean;
  featuresEnabled: Record<string, boolean>;
  _count: { estateUsers: number };
}

export default function EstateDetailPage() {
  const { id } = useParams<{ id: string }>();
  const [estate, setEstate] = useState<Estate | null>(null);
  const [colors, setColors] = useState({ primaryColor: '', secondaryColor: '' });
  const [saving, setSaving] = useState(false);

  const load = () => {
    api.get(`/super-admin/estates/${id}`).then((res) => {
      setEstate(res.data);
      setColors({ primaryColor: res.data.primaryColor, secondaryColor: res.data.secondaryColor });
    }).catch(() => toast.error('Failed to load estate'));
  };

  useEffect(() => { load(); }, [id]);

  async function saveBranding(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      await api.put(`/super-admin/estates/${id}/branding`, colors);
      toast.success('Branding updated');
      load();
    } catch {
      toast.error('Failed to update branding');
    } finally {
      setSaving(false);
    }
  }

  const [adminEmail, setAdminEmail] = useState('');
  const [tempPassword, setTempPassword] = useState('');
  const [addingAdmin, setAddingAdmin] = useState(false);
  const [createdPassword, setCreatedPassword] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  function generatePassword() {
    const upper = 'ABCDEFGHJKMNPQRSTUVWXYZ';
    const lower = 'abcdefghjkmnpqrstuvwxyz';
    const digits = '23456789';
    const special = '!@#$%';
    const all = upper + lower + digits + special;
    const rand = (s: string) => s[Math.floor(Math.random() * s.length)];
    const core = Array.from({ length: 8 }, () => rand(all)).join('');
    setTempPassword(rand(upper) + rand(digits) + rand(special) + core);
  }

  async function copyToClipboard(text: string) {
    await navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  async function addAdmin(e: React.FormEvent) {
    e.preventDefault();
    setAddingAdmin(true);
    setCreatedPassword(null);
    try {
      const res = await api.post(`/super-admin/estates/${id}/admins`, {
        email: adminEmail,
        ...(tempPassword && { tempPassword }),
      });
      setCreatedPassword(res.data.tempPassword);
      toast.success(`${adminEmail} added as estate admin`);
      setAdminEmail('');
      setTempPassword('');
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Failed to add admin');
    } finally { setAddingAdmin(false); }
  }

  if (!estate) return <p className="text-gray-500">Loading...</p>;

  return (
    <div className="max-w-2xl space-y-6">
      <div className="flex items-center gap-3">
        <h1 className="text-2xl font-bold">{estate.name}</h1>
        <Badge variant={estate.isActive ? 'default' : 'secondary'}>
          {estate.isActive ? 'Active' : 'Inactive'}
        </Badge>
      </div>

      <Card>
        <CardHeader><CardTitle>Info</CardTitle></CardHeader>
        <CardContent className="space-y-1 text-sm text-gray-600">
          <p>Subdomain: <code className="bg-gray-100 px-1 rounded">{estate.subdomain}</code></p>
          <p>Residents: {estate._count.estateUsers}</p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle>Branding</CardTitle></CardHeader>
        <CardContent>
          <form onSubmit={saveBranding} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Primary Color</Label>
                <div className="flex gap-2 items-center">
                  <input
                    type="color"
                    value={colors.primaryColor}
                    onChange={(e) => setColors((c) => ({ ...c, primaryColor: e.target.value }))}
                    className="w-10 h-9 cursor-pointer rounded border"
                  />
                  <Input
                    value={colors.primaryColor}
                    onChange={(e) => setColors((c) => ({ ...c, primaryColor: e.target.value }))}
                    className="font-mono text-sm"
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label>Secondary Color</Label>
                <div className="flex gap-2 items-center">
                  <input
                    type="color"
                    value={colors.secondaryColor}
                    onChange={(e) => setColors((c) => ({ ...c, secondaryColor: e.target.value }))}
                    className="w-10 h-9 cursor-pointer rounded border"
                  />
                  <Input
                    value={colors.secondaryColor}
                    onChange={(e) => setColors((c) => ({ ...c, secondaryColor: e.target.value }))}
                    className="font-mono text-sm"
                  />
                </div>
              </div>
            </div>
            <Button type="submit" disabled={saving}>{saving ? 'Saving...' : 'Save Branding'}</Button>
          </form>
        </CardContent>
      </Card>
      <Card>
        <CardHeader><CardTitle>Add Estate Admin</CardTitle></CardHeader>
        <CardContent className="space-y-4">
          <form onSubmit={addAdmin} className="space-y-3">
            <div>
              <Label className="text-sm mb-1 block">Email address</Label>
              <Input
                type="email"
                placeholder="admin@email.com"
                value={adminEmail}
                onChange={(e) => setAdminEmail(e.target.value)}
                required
              />
            </div>
            <div>
              <Label className="text-sm mb-1 block">Temporary password</Label>
              <div className="flex gap-2">
                <Input
                  type="text"
                  placeholder="Enter or generate a password"
                  value={tempPassword}
                  onChange={(e) => setTempPassword(e.target.value)}
                  className="flex-1 font-mono text-sm"
                />
                <Button type="button" variant="outline" onClick={generatePassword}>
                  Generate
                </Button>
              </div>
              <p className="text-xs text-gray-400 mt-1">
                Leave blank to auto-generate. The admin must change this on first login.
              </p>
            </div>
            <Button type="submit" disabled={addingAdmin} className="w-full">
              {addingAdmin ? 'Adding...' : 'Add Admin'}
            </Button>
          </form>

          {createdPassword && (
            <div className="rounded-lg border border-amber-200 bg-amber-50 dark:border-amber-800 dark:bg-amber-950/30 p-4 space-y-2">
              <p className="text-sm font-medium text-amber-800 dark:text-amber-300">
                Admin added — share this temporary password
              </p>
              <div className="flex items-center gap-2">
                <code className="flex-1 rounded bg-white dark:bg-black/40 border border-amber-200 dark:border-amber-800 px-3 py-2 text-sm font-mono break-all">
                  {createdPassword}
                </code>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => copyToClipboard(createdPassword)}
                  className="shrink-0"
                >
                  {copied ? 'Copied!' : 'Copy'}
                </Button>
              </div>
              <p className="text-xs text-amber-700 dark:text-amber-400">
                This password will not be shown again. The admin will be prompted to change it on first login.
              </p>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="text-xs text-amber-700 dark:text-amber-400 p-0 h-auto"
                onClick={() => setCreatedPassword(null)}
              >
                Dismiss
              </Button>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
