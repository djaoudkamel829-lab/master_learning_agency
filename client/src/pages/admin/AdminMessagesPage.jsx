import React, { useEffect, useState } from 'react';
import { Mail, Check, Archive, Trash2 } from 'lucide-react';
import { api } from '../../lib/api';
import { formatDateTime } from '../../lib/format';
import { useToast } from '../../context/ToastContext';
import ConfirmModal from '../../components/ConfirmModal';

export default function AdminMessagesPage() {
  const { notify } = useToast();
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const load = async () => {
    setLoading(true);
    try {
      const res = await api.get('/api/admin/messages');
      setMessages(res.messages || []);
    } catch {
      notify('Impossible de charger les messages.', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const updateStatus = async (id, status) => {
    try {
      await api.put(`/api/admin/messages/${id}`, { status });
      load();
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  const handleDelete = async () => {
    try {
      await api.delete(`/api/admin/messages/${deleteTarget.id}`);
      notify('Message supprimé.');
      setDeleteTarget(null);
      load();
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-extrabold text-navy-900">Messages de contact</h1>
        <p className="mt-1 text-sm text-slate-600">
          Consultez et traitez les messages envoyés depuis la page Contact.
        </p>
      </div>

      {loading ? (
        <div className="card-surface p-8 text-center text-sm text-slate-500">Chargement...</div>
      ) : messages.length === 0 ? (
        <div className="card-surface p-12 text-center text-sm text-slate-500">
          Aucun message reçu pour le moment.
        </div>
      ) : (
        <div className="space-y-3">
          {messages.map((m) => (
            <div
              key={m.id}
              className={`card-surface p-5 ${m.status === 'unread' ? 'border-l-4 border-l-azure-600' : ''}`}
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-display text-base font-bold text-navy-900">{m.subject || 'Message'}</h3>
                    {m.status === 'unread' && (
                      <span className="rounded-full bg-azure-50 px-2 py-0.5 text-[11px] font-bold text-azure-700">
                        Nouveau
                      </span>
                    )}
                    {m.status === 'archived' && (
                      <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-500">
                        Archivé
                      </span>
                    )}
                  </div>
                  <p className="mt-1 text-xs text-slate-500">
                    <strong className="text-navy-800">{m.full_name}</strong> · {m.email}
                    {m.phone ? ` · ${m.phone}` : ''} · {formatDateTime(m.created_at)}
                  </p>
                </div>

                <div className="flex items-center gap-1">
                  <a
                    href={`mailto:${m.email}?subject=Re: ${encodeURIComponent(m.subject || 'Votre message')}`}
                    className="btn-secondary !px-2.5 !py-1.5 !text-xs"
                  >
                    <Mail className="h-3.5 w-3.5" />
                    Répondre
                  </a>
                  {m.status === 'unread' && (
                    <button
                      type="button"
                      onClick={() => updateStatus(m.id, 'read')}
                      title="Marquer comme lu"
                      className="rounded-lg p-1.5 text-emerald-600 hover:bg-emerald-50"
                    >
                      <Check className="h-4 w-4" />
                    </button>
                  )}
                  {m.status !== 'archived' && (
                    <button
                      type="button"
                      onClick={() => updateStatus(m.id, 'archived')}
                      title="Archiver"
                      className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
                    >
                      <Archive className="h-4 w-4" />
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(m)}
                    title="Supprimer"
                    className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
              <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-slate-700">{m.message}</p>
            </div>
          ))}
        </div>
      )}

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Supprimer ce message ?"
        description="Ce message sera définitivement effacé."
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
