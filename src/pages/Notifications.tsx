import React, { useState } from 'react';
import { Bell, Plus, Trash2, CheckCheck } from 'lucide-react';
import Card from '../components/ui/Card';
import Table, { Column } from '../components/ui/Table';
import Input from '../components/ui/Input';
import Button from '../components/ui/Button';
import Badge from '../components/ui/Badge';
import Modal from '../components/ui/Modal';
import Spinner from '../components/ui/Spinner';
import { useFirestore } from '../hooks/useFirestore';
import { getNotifications, addNotification, updateNotification, deleteNotification, FirestoreNotification } from '../firebase/services';

interface NotifForm {
  title: string;
  message: string;
  type: string;
  userId: string;
}

const emptyForm: NotifForm = { title: '', message: '', type: 'GENERAL', userId: '' };

const NOTIF_TYPES = ['GENERAL', 'SERVICE_REMINDER', 'OFFER', 'BOOKING_UPDATE', 'PAYMENT'];

const Notifications: React.FC = () => {
  const { data: notifications, loading, error, refetch } = useFirestore<FirestoreNotification>(getNotifications);
  const [addOpen, setAddOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<FirestoreNotification | null>(null);
  const [form, setForm] = useState<NotifForm>(emptyForm);
  const [saving, setSaving] = useState(false);

  const handleAdd = async () => {
    setSaving(true);
    await addNotification({
      title: form.title,
      message: form.message,
      type: form.type,
      userId: form.userId,
      isRead: false,
      createdAt: new Date().toLocaleString('en-IN'),
    });
    setSaving(false);
    setAddOpen(false);
    setForm(emptyForm);
    refetch();
  };

  const handleMarkRead = async (n: FirestoreNotification) => {
    await updateNotification(n.id, { isRead: true });
    refetch();
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setSaving(true);
    await deleteNotification(deleteTarget.id);
    setSaving(false);
    setDeleteTarget(null);
    refetch();
  };

  const columns: Column<FirestoreNotification>[] = [
    {
      key: 'title', header: 'Title',
      render: (v, row) => (
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 bg-blue-100 rounded-full flex items-center justify-center shrink-0">
            <Bell size={13} className="text-blue-600" />
          </div>
          <span className={row.isRead ? 'text-gray-500' : 'font-semibold text-gray-800'}>{String(v || '—')}</span>
        </div>
      )
    },
    { key: 'message', header: 'Message', render: (v) => <span className="text-xs text-gray-600 max-w-xs truncate block">{String(v || '—')}</span> },
    { key: 'type', header: 'Type', render: (v) => <Badge label={String(v || '—')} variant="info" /> },
    { key: 'userId', header: 'User ID', render: (v) => <span className="text-xs font-mono text-gray-500">{String(v || 'All')}</span> },
    {
      key: 'isRead', header: 'Status',
      render: (v) => <Badge label={v ? 'Read' : 'Unread'} variant={v ? 'default' : 'warning'} />
    },
    { key: 'createdAt', header: 'Created At', render: (v) => typeof v === 'string' ? v : (typeof v === 'object' && v && 'seconds' in v ? new Date((v as any).seconds * 1000).toLocaleDateString('en-IN') : '—') },
    {
      key: 'id', header: 'Actions',
      render: (_, row) => (
        <div className="flex items-center gap-1">
          {!row.isRead && (
            <Button size="sm" variant="ghost" onClick={() => handleMarkRead(row)} title="Mark as read">
              <CheckCheck size={14} className="text-green-600" />
            </Button>
          )}
          <Button size="sm" variant="ghost" onClick={() => setDeleteTarget(row)}>
            <Trash2 size={14} className="text-red-500" />
          </Button>
        </div>
      )
    },
  ];

  const unreadCount = notifications.filter(n => !n.isRead).length;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <span className="text-sm text-gray-500">{loading ? 'Fetching...' : `${notifications.length} notifications`}</span>
          {unreadCount > 0 && <Badge label={`${unreadCount} unread`} variant="warning" />}
        </div>
        <Button onClick={() => { setForm(emptyForm); setAddOpen(true); }}><Plus size={16} /> Add Notification</Button>
      </div>
      {error && <p className="text-xs text-red-500 bg-red-50 px-3 py-2 rounded-lg">⚠ Firestore error: {error}</p>}
      <Card>
        {loading ? <Spinner /> : <Table columns={columns} data={notifications} emptyMessage="No notifications in Firestore." />}
      </Card>

      {/* Add Modal */}
      <Modal isOpen={addOpen} onClose={() => setAddOpen(false)} title="Add Notification" size="lg">
        <div className="space-y-4">
          <Input label="Title" value={form.title} onChange={e => setForm(p => ({ ...p, title: e.target.value }))} placeholder="Notification title" />
          <div className="flex flex-col gap-1">
            <label className="text-sm font-medium text-gray-700">Message</label>
            <textarea
              className="border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
              rows={3}
              value={form.message}
              onChange={e => setForm(p => ({ ...p, message: e.target.value }))}
              placeholder="Notification message..."
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="flex flex-col gap-1">
              <label className="text-sm font-medium text-gray-700">Type</label>
              <select className="border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                value={form.type} onChange={e => setForm(p => ({ ...p, type: e.target.value }))}>
                {NOTIF_TYPES.map(t => <option key={t}>{t}</option>)}
              </select>
            </div>
            <Input label="User ID (mobile, leave blank for all)" value={form.userId} onChange={e => setForm(p => ({ ...p, userId: e.target.value }))} placeholder="e.g. 9876543210" />
          </div>
          <div className="flex gap-3 justify-end pt-2">
            <Button variant="secondary" onClick={() => setAddOpen(false)}>Cancel</Button>
            <Button onClick={handleAdd} disabled={!form.title || !form.message || saving}>
              {saving ? 'Saving...' : 'Send Notification'}
            </Button>
          </div>
        </div>
      </Modal>

      {/* Delete Confirm */}
      <Modal isOpen={!!deleteTarget} onClose={() => setDeleteTarget(null)} title="Delete Notification" size="sm">
        <p className="text-sm text-gray-600 mb-6">
          Delete notification <strong>"{deleteTarget?.title}"</strong>? This cannot be undone.
        </p>
        <div className="flex gap-3 justify-end">
          <Button variant="secondary" onClick={() => setDeleteTarget(null)}>Cancel</Button>
          <Button variant="danger" onClick={handleDelete} disabled={saving}>{saving ? 'Deleting...' : 'Delete'}</Button>
        </div>
      </Modal>
    </div>
  );
};

export default Notifications;
