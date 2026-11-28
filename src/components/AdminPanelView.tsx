import React, { useCallback, useEffect, useState } from 'react';
import {
  ArrowLeft,
  Check,
  LogOut,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  UserX,
  X,
} from 'lucide-react';
import { AccessRequestItem } from '../types';
import {
  approveAccessRequest,
  deleteAccessRequest,
  fetchAdminRequests,
  rejectAccessRequest,
  revokeAccessRequest,
} from '../utils/api';
import { formatIsoShort } from '../utils/time';
import { ConfirmModal } from './ConfirmModal';

interface AdminPanelViewProps {
  onBackModules: () => void;
  onLogout: () => Promise<void>;
}

type FilterTab = 'all' | 'pending' | 'approved' | 'blocked';

export const AdminPanelView: React.FC<AdminPanelViewProps> = ({
  onBackModules,
  onLogout,
}) => {
  const [requests, setRequests] = useState<AccessRequestItem[]>([]);
  const [filter, setFilter] = useState<FilterTab>('all');
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null);

  const loadRequests = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const list = await fetchAdminRequests();
      setRequests(list);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur de chargement des demandes.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadRequests();
  }, [loadRequests]);

  const handleAction = async (
    id: string,
    action: 'approve' | 'reject' | 'revoke'
  ) => {
    setBusyId(id);
    setError(null);
    try {
      const updated =
        action === 'approve'
          ? await approveAccessRequest(id)
          : action === 'reject'
          ? await rejectAccessRequest(id)
          : await revokeAccessRequest(id);
      setRequests((prev) => prev.map((r) => (r.id === id ? updated : r)));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Action impossible.');
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (id: string) => {
    setBusyId(id);
    setError(null);
    try {
      await deleteAccessRequest(id);
      setRequests((prev) => prev.filter((r) => r.id !== id));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Suppression impossible.');
    } finally {
      setBusyId(null);
    }
  };

  const counts = {
    pending: requests.filter((r) => r.status === 'pending').length,
    approved: requests.filter((r) => r.status === 'approved').length,
    blocked: requests.filter((r) => r.status === 'rejected' || r.status === 'revoked').length,
  };

  const visibleRequests = requests.filter((r) => {
    if (filter === 'pending') return r.status === 'pending';
    if (filter === 'approved') return r.status === 'approved';
    if (filter === 'blocked') return r.status === 'rejected' || r.status === 'revoked';
    return true;
  });

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBackModules}
          className="min-h-[44px] inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-slate-300 bg-white text-sm font-medium text-slate-700 hover:border-amber-500 hover:text-amber-700 transition-colors whitespace-nowrap"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Retour aux modules</span>
        </button>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => void loadRequests()}
            className="min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-300 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50 inline-flex items-center gap-1.5"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
            <span>Actualiser</span>
          </button>

          <button
            type="button"
            onClick={() => void onLogout()}
            className="min-h-[44px] px-3.5 py-2 rounded-xl border border-red-200 bg-red-50 text-xs font-bold text-red-700 hover:bg-red-100 inline-flex items-center gap-1.5"
          >
            <LogOut className="h-4 w-4" />
            <span>Déconnexion</span>
          </button>
        </div>
      </div>

      <div className="rounded-2xl bg-white cage-gold p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <ShieldCheck className="h-5 w-5 text-amber-600" />
            <div>
              <h1 className="font-display text-lg font-extrabold text-slate-900">
                Espace Administrateur Propriétaire
              </h1>
              <p className="text-xs text-slate-600">
                Gérez les autorisations d'accès vérifiées côté serveur.
              </p>
            </div>
          </div>
        </div>

        {/* Compteurs */}
        <div className="grid grid-cols-3 gap-2.5 text-center font-mono-tabular">
          <div className="rounded-xl bg-amber-50 border border-amber-200 p-3">
            <div className="text-[11px] font-sans text-amber-800">En attente</div>
            <div className="text-xl font-bold text-amber-700 mt-0.5">{counts.pending}</div>
          </div>
          <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-3">
            <div className="text-[11px] font-sans text-emerald-800">Acceptées</div>
            <div className="text-xl font-bold text-emerald-700 mt-0.5">{counts.approved}</div>
          </div>
          <div className="rounded-xl bg-red-50 border border-red-200 p-3">
            <div className="text-[11px] font-sans text-red-800">Refusées / Révoquées</div>
            <div className="text-xl font-bold text-red-700 mt-0.5">{counts.blocked}</div>
          </div>
        </div>

        {/* Filtres */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {(
            [
              { id: 'all', label: `Toutes (${requests.length})` },
              { id: 'pending', label: `En attente (${counts.pending})` },
              { id: 'approved', label: `Acceptées (${counts.approved})` },
              { id: 'blocked', label: `Bloquées (${counts.blocked})` },
            ] as { id: FilterTab; label: string }[]
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setFilter(t.id)}
              className={`min-h-[42px] px-3 py-2 rounded-xl border text-xs font-bold transition-colors ${
                filter === t.id
                  ? 'border-slate-900 bg-slate-900 text-white'
                  : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {error && (
          <div className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-700 flex items-center gap-2">
            <ShieldAlert className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Liste des demandes */}
        {loading ? (
          <p className="text-sm text-slate-500 py-6 text-center">Chargement des demandes...</p>
        ) : visibleRequests.length === 0 ? (
          <p className="text-sm text-slate-500 py-6 text-center">
            Aucune demande dans cette catégorie.
          </p>
        ) : (
          <div className="space-y-3">
            {visibleRequests.map((req) => (
              <div
                key={req.id}
                className="rounded-xl bg-slate-50 border border-slate-200 p-3.5 sm:p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3"
              >
                <div className="space-y-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="font-mono-tabular font-bold text-slate-800">{req.id}</span>
                    <span aria-hidden="true">·</span>
                    <span
                      className={`font-bold ${
                        req.status === 'approved'
                          ? 'text-emerald-700'
                          : req.status === 'pending'
                          ? 'text-amber-700'
                          : 'text-red-700'
                      }`}
                    >
                      {req.status === 'approved'
                        ? 'ACCEPTÉ'
                        : req.status === 'pending'
                        ? 'EN ATTENTE'
                        : req.status === 'rejected'
                        ? 'REFUSÉ'
                        : 'RÉVOQUÉ'}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="text-slate-500">{formatIsoShort(req.createdAt)}</span>
                  </div>

                  <div className="text-sm font-bold text-slate-900">{req.fullName}</div>
                  <div className="text-xs font-mono-tabular text-slate-700">{req.contact}</div>
                  {req.note && (
                    <div className="text-xs text-slate-600 italic">« {req.note} »</div>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  {req.status !== 'approved' && (
                    <button
                      type="button"
                      disabled={busyId === req.id}
                      onClick={() => void handleAction(req.id, 'approve')}
                      className="min-h-[42px] px-3.5 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold hover:bg-emerald-500 disabled:opacity-50 inline-flex items-center gap-1.5"
                    >
                      <Check className="h-3.5 w-3.5" />
                      <span>ACCEPTER</span>
                    </button>
                  )}

                  {req.status === 'pending' && (
                    <button
                      type="button"
                      disabled={busyId === req.id}
                      onClick={() => void handleAction(req.id, 'reject')}
                      className="min-h-[42px] px-3.5 py-2 rounded-xl border border-red-300 bg-red-50 text-red-700 text-xs font-bold hover:bg-red-100 disabled:opacity-50 inline-flex items-center gap-1.5"
                    >
                      <X className="h-3.5 w-3.5" />
                      <span>REFUSER</span>
                    </button>
                  )}

                  {req.status === 'approved' && (
                    <button
                      type="button"
                      disabled={busyId === req.id}
                      onClick={() => void handleAction(req.id, 'revoke')}
                      className="min-h-[42px] px-3.5 py-2 rounded-xl border border-red-300 bg-red-50 text-red-700 text-xs font-bold hover:bg-red-100 disabled:opacity-50 inline-flex items-center gap-1.5"
                    >
                      <UserX className="h-3.5 w-3.5" />
                      <span>RÉVOQUER</span>
                    </button>
                  )}

                  <button
                    type="button"
                    disabled={busyId === req.id}
                    onClick={() => setPendingDeleteId(req.id)}
                    aria-label="Supprimer la demande"
                    className="min-h-[42px] min-w-[42px] px-2.5 py-2 rounded-xl border border-slate-300 bg-white text-slate-600 hover:text-red-600 hover:border-red-300 inline-flex items-center justify-center"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <ConfirmModal
        open={pendingDeleteId !== null}
        title="Supprimer cette demande ?"
        message="Cette entrée sera retirée définitivement du registre d'accès."
        confirmLabel="SUPPRIMER"
        onCancel={() => setPendingDeleteId(null)}
        onConfirm={() => {
          if (pendingDeleteId) {
            void handleDelete(pendingDeleteId);
          }
          setPendingDeleteId(null);
        }}
      />
    </div>
  );
};
