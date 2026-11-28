import React, { useState } from 'react';
import {
  CheckCircle2,
  Clock,
  KeyRound,
  Lock,
  RefreshCw,
  Send,
  ShieldCheck,
  UserCheck,
  XCircle,
} from 'lucide-react';
import { AccessRequestStatus, AuthSessionState } from '../types';
import {
  checkRequestStatus,
  claimAdminSecret,
  loginAdmin,
  loginApprovedUser,
  submitAccessRequest,
} from '../utils/api';
import { NinoLogo } from './NinoLogo';

interface AuthGateViewProps {
  authState: AuthSessionState;
  onAuthenticated: () => Promise<void>;
}

type GateTab = 'request' | 'login' | 'admin';

export const AuthGateView: React.FC<AuthGateViewProps> = ({
  authState,
  onAuthenticated,
}) => {
  const [tab, setTab] = useState<GateTab>('request');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  // Request access state
  const [fullName, setFullName] = useState('');
  const [contact, setContact] = useState('');
  const [passcode, setPasscode] = useState('');
  const [note, setNote] = useState('');
  const [pendingSubmitted, setPendingSubmitted] = useState<{
    requestId: string;
    fullName: string;
    contact: string;
    status: AccessRequestStatus;
  } | null>(null);

  // Approved user login state
  const [loginContact, setLoginContact] = useState('');
  const [loginPasscode, setLoginPasscode] = useState('');

  // Owner / Admin login or first-run claim
  const [adminSecret, setAdminSecret] = useState('');
  const [adminSecretConfirm, setAdminSecretConfirm] = useState('');

  const handleRequestSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfo(null);
    setBusy(true);
    try {
      const res = await submitAccessRequest({
        fullName,
        contact,
        passcode,
        note,
      });
      setPendingSubmitted(res);
      setInfo(
        'Votre demande a été transmise au propriétaire. Vous pourrez entrer dès qu’elle sera acceptée.'
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur lors de l’envoi de la demande.');
    } finally {
      setBusy(false);
    }
  };

  const handleCheckPending = async () => {
    if (!pendingSubmitted) return;
    setError(null);
    setInfo(null);
    setBusy(true);
    try {
      const res = await checkRequestStatus(pendingSubmitted.contact, passcode);
      setPendingSubmitted({ ...pendingSubmitted, status: res.status });
      if (res.authenticated) {
        await onAuthenticated();
      } else if (res.status === 'pending') {
        setInfo('Votre demande est toujours en attente de validation par le propriétaire.');
      } else if (res.status === 'rejected') {
        setError('Votre demande d’accès a été refusée par le propriétaire.');
      } else if (res.status === 'revoked') {
        setError('Votre accès a été révoqué par le propriétaire.');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Impossible de vérifier le statut.');
    } finally {
      setBusy(false);
    }
  };

  const handleUserLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfo(null);
    setBusy(true);
    try {
      await loginApprovedUser(loginContact, loginPasscode);
      await onAuthenticated();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Connexion impossible.');
    } finally {
      setBusy(false);
    }
  };

  const handleAdminSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfo(null);
    setBusy(true);
    try {
      if (authState.requiresClaim) {
        if (adminSecret.trim().length < 6) {
          throw new Error('Le code secret doit contenir au moins 6 caractères.');
        }
        if (adminSecret !== adminSecretConfirm) {
          throw new Error('La confirmation du code secret ne correspond pas.');
        }
        await claimAdminSecret(adminSecret);
      } else {
        await loginAdmin(adminSecret);
      }
      setAdminSecret('');
      setAdminSecretConfirm('');
      await onAuthenticated();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Code secret propriétaire invalide.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-dvh bg-[#f8fafc] text-slate-900 flex flex-col items-center justify-center p-4 sm:p-6">
      <div className="w-full max-w-md space-y-5">
        {/* Header Identity */}
        <div className="flex flex-col items-center text-center space-y-2">
          <NinoLogo />
          <div className="space-y-1">
            <h1 className="font-display text-xl sm:text-2xl font-extrabold tracking-tight text-slate-900">
              Accès privé sécurisé
            </h1>
            <p className="text-xs sm:text-sm text-slate-600">
              ALL-IN-ONE ANALYSIS PLATFORM · Autorisation vérifiée par le serveur
            </p>
          </div>
        </div>

        {/* Protection Card */}
        <div className="rounded-2xl bg-white border border-slate-200 shadow-xl shadow-slate-900/5 p-5 space-y-4">
          {/* Segmented Navigation */}
          <div className="grid grid-cols-3 gap-1.5 p-1 rounded-xl bg-slate-100">
            <button
              type="button"
              onClick={() => {
                setTab('request');
                setError(null);
                setInfo(null);
              }}
              className={`min-h-[42px] px-2 rounded-lg text-xs font-bold transition-colors whitespace-nowrap ${
                tab === 'request'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Demander l'accès
            </button>
            <button
              type="button"
              onClick={() => {
                setTab('login');
                setError(null);
                setInfo(null);
              }}
              className={`min-h-[42px] px-2 rounded-lg text-xs font-bold transition-colors whitespace-nowrap ${
                tab === 'login'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Déjà accepté
            </button>
            <button
              type="button"
              onClick={() => {
                setTab('admin');
                setError(null);
                setInfo(null);
              }}
              className={`min-h-[42px] px-2 rounded-lg text-xs font-bold transition-colors whitespace-nowrap ${
                tab === 'admin'
                  ? 'bg-amber-500 text-slate-950 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Propriétaire
            </button>
          </div>

          {error && (
            <div className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs sm:text-sm text-red-700 flex items-start gap-2">
              <XCircle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {info && (
            <div className="rounded-xl border border-blue-200 bg-blue-50 px-3.5 py-2.5 text-xs sm:text-sm text-blue-800 flex items-start gap-2">
              <ShieldCheck className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{info}</span>
            </div>
          )}

          {/* TAB 1 : Request Access */}
          {tab === 'request' && (
            <>
              {!pendingSubmitted ? (
                <form onSubmit={handleRequestSubmit} className="space-y-3.5">
                  <div className="space-y-1">
                    <label htmlFor="req-name" className="block text-xs font-semibold text-slate-700">
                      Nom complet
                    </label>
                    <input
                      id="req-name"
                      type="text"
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="Votre nom"
                      className="w-full min-h-[44px] rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2 text-sm text-slate-900 focus:outline-none focus:border-amber-500 focus:bg-white"
                    />
                  </div>

                  <div className="space-y-1">
                    <label htmlFor="req-contact" className="block text-xs font-semibold text-slate-700">
                      Identifiant (Téléphone ou Email)
                    </label>
                    <input
                      id="req-contact"
                      type="text"
                      required
                      value={contact}
                      onChange={(e) => setContact(e.target.value)}
                      placeholder="Ex: +261... ou email@exemple.com"
                      className="w-full min-h-[44px] rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2 text-sm text-slate-900 focus:outline-none focus:border-amber-500 focus:bg-white"
                    />
                  </div>

                  <div className="space-y-1">
                    <label htmlFor="req-pass" className="block text-xs font-semibold text-slate-700">
                      Code personnel de connexion (4 caractères min.)
                    </label>
                    <input
                      id="req-pass"
                      type="password"
                      required
                      minLength={4}
                      value={passcode}
                      onChange={(e) => setPasscode(e.target.value)}
                      placeholder="Choisissez votre code secret"
                      className="w-full min-h-[44px] rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2 text-sm text-slate-900 focus:outline-none focus:border-amber-500 focus:bg-white"
                    />
                  </div>

                  <div className="space-y-1">
                    <label htmlFor="req-note" className="block text-xs font-semibold text-slate-700">
                      Message au propriétaire (optionnel)
                    </label>
                    <input
                      id="req-note"
                      type="text"
                      value={note}
                      onChange={(e) => setNote(e.target.value)}
                      placeholder="Motif de la demande"
                      className="w-full min-h-[44px] rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2 text-sm text-slate-900 focus:outline-none focus:border-amber-500 focus:bg-white"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={busy}
                    className="w-full min-h-[46px] rounded-xl bg-slate-900 text-white font-display text-sm font-bold tracking-wide hover:bg-slate-800 disabled:opacity-50 inline-flex items-center justify-center gap-2 transition-colors"
                  >
                    <Send className="h-4 w-4" />
                    <span>{busy ? 'Envoi...' : 'ENVOYER LA DEMANDE'}</span>
                  </button>
                </form>
              ) : (
                <div className="space-y-4 py-2">
                  <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-amber-800 font-mono-tabular">
                        {pendingSubmitted.requestId}
                      </span>
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-700">
                        {pendingSubmitted.status === 'approved' ? (
                          <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                        ) : (
                          <Clock className="h-4 w-4" />
                        )}
                        {pendingSubmitted.status === 'pending'
                          ? 'En attente'
                          : pendingSubmitted.status === 'approved'
                          ? 'Acceptée'
                          : pendingSubmitted.status === 'rejected'
                          ? 'Refusée'
                          : 'Révoquée'}
                      </span>
                    </div>
                    <p className="text-sm font-semibold text-slate-900">
                      {pendingSubmitted.fullName}
                    </p>
                    <p className="text-xs text-slate-600">{pendingSubmitted.contact}</p>
                  </div>

                  <button
                    type="button"
                    disabled={busy}
                    onClick={handleCheckPending}
                    className="w-full min-h-[46px] rounded-xl bg-amber-500 text-slate-950 font-display text-sm font-bold hover:bg-amber-400 inline-flex items-center justify-center gap-2"
                  >
                    <RefreshCw className={`h-4 w-4 ${busy ? 'animate-spin' : ''}`} />
                    <span>Vérifier mon autorisation</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setPendingSubmitted(null);
                      setError(null);
                      setInfo(null);
                    }}
                    className="w-full min-h-[42px] rounded-xl border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    Envoyer une autre demande
                  </button>
                </div>
              )}
            </>
          )}

          {/* TAB 2 : Approved User Login */}
          {tab === 'login' && (
            <form onSubmit={handleUserLogin} className="space-y-3.5">
              <div className="space-y-1">
                <label htmlFor="login-contact" className="block text-xs font-semibold text-slate-700">
                  Identifiant utilisé lors de la demande
                </label>
                <input
                  id="login-contact"
                  type="text"
                  required
                  value={loginContact}
                  onChange={(e) => setLoginContact(e.target.value)}
                  placeholder="Téléphone ou Email"
                  className="w-full min-h-[44px] rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2 text-sm text-slate-900 focus:outline-none focus:border-emerald-500 focus:bg-white"
                />
              </div>

              <div className="space-y-1">
                <label htmlFor="login-pass" className="block text-xs font-semibold text-slate-700">
                  Code personnel
                </label>
                <input
                  id="login-pass"
                  type="password"
                  required
                  value={loginPasscode}
                  onChange={(e) => setLoginPasscode(e.target.value)}
                  placeholder="Votre code personnel"
                  className="w-full min-h-[44px] rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2 text-sm text-slate-900 focus:outline-none focus:border-emerald-500 focus:bg-white"
                />
              </div>

              <button
                type="submit"
                disabled={busy}
                className="w-full min-h-[46px] rounded-xl bg-emerald-600 text-white font-display text-sm font-bold tracking-wide hover:bg-emerald-500 disabled:opacity-50 inline-flex items-center justify-center gap-2 transition-colors"
              >
                <UserCheck className="h-4 w-4" />
                <span>{busy ? 'Vérification...' : 'SE CONNECTER'}</span>
              </button>
            </form>
          )}

          {/* TAB 3 : Owner / Admin Login or One-Time Setup */}
          {tab === 'admin' && (
            <form onSubmit={handleAdminSubmit} className="space-y-3.5">
              {authState.requiresClaim ? (
                <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
                  <strong>Première configuration propriétaire :</strong> aucun code secret n'est
                  encore défini dans les variables serveur. Définissez votre code secret personnel
                  ci-dessous (il sera chiffré côté serveur uniquement).
                </div>
              ) : (
                <div className="flex items-center gap-2 text-xs text-slate-600">
                  <Lock className="h-4 w-4 text-amber-600 shrink-0" />
                  <span>Espace réservé au propriétaire unique de Wanted.</span>
                </div>
              )}

              <div className="space-y-1">
                <label htmlFor="admin-secret" className="block text-xs font-semibold text-slate-700">
                  Code secret propriétaire
                </label>
                <input
                  id="admin-secret"
                  type="password"
                  required
                  minLength={authState.requiresClaim ? 6 : 1}
                  value={adminSecret}
                  onChange={(e) => setAdminSecret(e.target.value)}
                  placeholder="Saisissez votre code secret"
                  className="w-full min-h-[44px] rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2 text-sm text-slate-900 focus:outline-none focus:border-amber-500 focus:bg-white"
                />
              </div>

              {authState.requiresClaim && (
                <div className="space-y-1">
                  <label htmlFor="admin-secret-confirm" className="block text-xs font-semibold text-slate-700">
                    Confirmer le code secret propriétaire
                  </label>
                  <input
                    id="admin-secret-confirm"
                    type="password"
                    required
                    minLength={6}
                    value={adminSecretConfirm}
                    onChange={(e) => setAdminSecretConfirm(e.target.value)}
                    placeholder="Confirmez votre code secret"
                    className="w-full min-h-[44px] rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2 text-sm text-slate-900 focus:outline-none focus:border-amber-500 focus:bg-white"
                  />
                </div>
              )}

              <button
                type="submit"
                disabled={busy}
                className="w-full min-h-[46px] rounded-xl bg-amber-500 text-slate-950 font-display text-sm font-extrabold tracking-wide hover:bg-amber-400 disabled:opacity-50 inline-flex items-center justify-center gap-2 transition-colors"
              >
                <KeyRound className="h-4 w-4" />
                <span>
                  {busy
                    ? 'Vérification...'
                    : authState.requiresClaim
                    ? 'ENREGISTRER ET ENTRER'
                    : 'ACCÈS ADMINISTRATEUR'}
                </span>
              </button>
            </form>
          )}
        </div>

        <p className="text-center text-xs italic text-slate-500">
          « C'est pas facile mais on va y arriver »
        </p>
      </div>
    </div>
  );
};
