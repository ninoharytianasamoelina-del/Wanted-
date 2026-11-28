import React, { useState } from 'react';
import {
  ArrowLeft,
  Bell,
  CheckCircle2,
  Download,
  Layers,
  LogOut,
  Maximize2,
  RefreshCw,
  Settings,
  Shield,
  Smartphone,
  Trash2,
} from 'lucide-react';
import { AppSettings, GlowIntensity, PublishedVersionInfo, UiScaleOption } from '../types';
import { fetchPublishedVersion } from '../utils/api';
import { formatIsoShort } from '../utils/time';
import { ConfirmModal } from './ConfirmModal';

interface SettingsViewProps {
  settings: AppSettings;
  totalRecords: number;
  isAdmin: boolean;
  userName: string | null;
  onUpdateSettings: (partial: Partial<AppSettings>) => void;
  onRefreshApp: () => void;
  onExportAll: () => void;
  onClearAllData: () => void;
  onOpenAdmin: () => void;
  onLogout: () => Promise<void>;
  onBackHome: () => void;
}

const SCALE_OPTIONS: { value: UiScaleOption; label: string }[] = [
  { value: 0.9, label: 'Compact (90%)' },
  { value: 1, label: 'Standard (100%)' },
  { value: 1.1, label: 'Agrandi (110%)' },
  { value: 1.2, label: 'Grand (120%)' },
];

const GLOW_OPTIONS: { value: GlowIntensity; label: string }[] = [
  { value: 'subtle', label: 'Subtile' },
  { value: 'normal', label: 'Normale' },
  { value: 'intense', label: 'Intense' },
];

export const SettingsView: React.FC<SettingsViewProps> = ({
  settings,
  totalRecords,
  isAdmin,
  userName,
  onUpdateSettings,
  onRefreshApp,
  onExportAll,
  onClearAllData,
  onOpenAdmin,
  onLogout,
  onBackHome,
}) => {
  const [updatingGeneral, setUpdatingGeneral] = useState(false);
  const [updateResult, setUpdateResult] = useState<{
    info: PublishedVersionInfo;
    message: string;
  } | null>(null);
  const [updateError, setUpdateError] = useState<string | null>(null);
  const [notifStatus, setNotifStatus] = useState<string | null>(null);
  const [confirmClearAll, setConfirmClearAll] = useState(false);

  const notificationsSupported =
    typeof window !== 'undefined' && 'Notification' in window;

  const handleToggleNotifications = async () => {
    setNotifStatus(null);
    if (!notificationsSupported) {
      setNotifStatus('Les notifications navigateur ne sont pas disponibles sur cet appareil.');
      return;
    }

    if (settings.notificationsEnabled) {
      onUpdateSettings({ notificationsEnabled: false });
      setNotifStatus('Notifications désactivées dans les paramètres.');
      return;
    }

    if (Notification.permission === 'granted') {
      onUpdateSettings({ notificationsEnabled: true });
      setNotifStatus('Notifications activées.');
    } else if (Notification.permission === 'denied') {
      setNotifStatus('Permission refusée dans les réglages du navigateur Android.');
    } else {
      const perm = await Notification.requestPermission();
      if (perm === 'granted') {
        onUpdateSettings({ notificationsEnabled: true });
        setNotifStatus('Notifications autorisées et activées.');
      } else {
        setNotifStatus('Autorisation de notification non accordée.');
      }
    }
  };

  const handleGeneralUpdate = async () => {
    setUpdatingGeneral(true);
    setUpdateError(null);
    try {
      const versionInfo = await fetchPublishedVersion();

      // Vider les caches navigateur éventuels sans toucher à localStorage (historiques/données/paramètres)
      if (typeof caches !== 'undefined') {
        const keys = await caches.keys();
        await Promise.all(keys.map((k) => caches.delete(k)));
      }

      // Rafraîchir les états des 4 modules, historiques et affichage depuis localStorage
      onRefreshApp();

      setUpdateResult({
        info: versionInfo,
        message: `Version publiée v${versionInfo.version} (${versionInfo.buildId}) vérifiée et synchronisée. Les quatre modules et interfaces ont été actualisés ; tous vos historiques, données enregistrées et paramètres ont été préservés.`,
      });
    } catch (err) {
      setUpdateError(
        err instanceof Error
          ? err.message
          : 'Impossible de contacter le serveur de version pour le moment.'
      );
    } finally {
      setUpdatingGeneral(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBackHome}
          className="min-h-[44px] inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-slate-300 bg-white text-sm font-medium text-slate-700 hover:border-purple-500 hover:text-purple-700 transition-colors whitespace-nowrap"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Retour à l'accueil</span>
        </button>

        <div className="flex items-center gap-2 text-purple-700">
          <Settings className="h-5 w-5" />
          <h1 className="font-display text-lg sm:text-xl font-extrabold tracking-wide">
            Paramètres généraux
          </h1>
        </div>
      </div>

      {/* Session & Espace Administrateur */}
      <div className="rounded-2xl bg-white border border-slate-200 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-sm">
        <div>
          <div className="text-sm font-bold text-slate-900">
            Session sécurisée : {userName || 'Utilisateur'}
          </div>
          <div className="text-xs text-slate-500">
            {isAdmin ? 'Rôle : Propriétaire Administrateur' : 'Rôle : Utilisateur autorisé'}
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {isAdmin && (
            <button
              type="button"
              onClick={onOpenAdmin}
              className="min-h-[44px] px-4 py-2 rounded-xl bg-amber-500 text-slate-950 text-xs font-extrabold tracking-wide hover:bg-amber-400 inline-flex items-center gap-1.5"
            >
              <Shield className="h-4 w-4" />
              <span>Espace Administrateur</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => void onLogout()}
            className="min-h-[44px] px-4 py-2 rounded-xl border border-red-200 bg-red-50 text-xs font-bold text-red-700 hover:bg-red-100 inline-flex items-center gap-1.5"
          >
            <LogOut className="h-4 w-4" />
            <span>Déconnexion</span>
          </button>
        </div>
      </div>

      {/* MISE À JOUR GÉNÉRALE (reliée à /api/version) */}
      <div className="rounded-2xl bg-white cage-gold p-4 sm:p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-amber-700">
            <RefreshCw className={`h-4 w-4 ${updatingGeneral ? 'animate-spin' : ''}`} />
            <h2 className="font-display text-sm sm:text-base font-bold">
              Système de mise à jour générale
            </h2>
          </div>
          <span className="text-[11px] font-mono-tabular text-slate-500">
            Dernière sync : {formatIsoShort(settings.lastRefreshedAt)}
          </span>
        </div>

        <p className="text-xs text-slate-600 leading-relaxed">
          Vérifie auprès du serveur la dernière version publiée, actualise les interfaces et les
          quatre modules sans réinstallation manuelle, tout en préservant l’intégralité de vos
          historiques, données enregistrées et paramètres.
        </p>

        <div className="flex flex-wrap gap-2.5">
          <button
            type="button"
            disabled={updatingGeneral}
            onClick={() => void handleGeneralUpdate()}
            className="min-h-[46px] px-5 py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-yellow-400 text-slate-950 font-display text-xs sm:text-sm font-extrabold tracking-wider inline-flex items-center gap-2 hover:from-amber-400 hover:to-yellow-300 disabled:opacity-60 whitespace-nowrap shadow-sm"
          >
            <RefreshCw className={`h-4 w-4 ${updatingGeneral ? 'animate-spin' : ''}`} />
            <span>{updatingGeneral ? 'VÉRIFICATION...' : 'MISE À JOUR GÉNÉRALE'}</span>
          </button>

          <button
            type="button"
            onClick={onExportAll}
            className="min-h-[46px] px-4 py-2.5 rounded-xl border border-slate-300 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50 inline-flex items-center gap-2 whitespace-nowrap"
          >
            <Download className="h-4 w-4" />
            <span>Exporter toutes les données</span>
          </button>
        </div>

        {updateResult && (
          <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-900 space-y-1">
            <div className="flex items-center gap-1.5 font-bold">
              <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
              <span>Mise à jour confirmée — v{updateResult.info.version}</span>
            </div>
            <p>{updateResult.message}</p>
          </div>
        )}

        {updateError && (
          <p className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
            {updateError}
          </p>
        )}
      </div>

      {/* Bulle flottante NINÔ & Intégration Android native */}
      <div className="rounded-2xl bg-white cage-violet p-4 sm:p-5 space-y-3">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-purple-700">
            <Layers className="h-4 w-4" />
            <h2 className="font-display text-sm sm:text-base font-bold">
              Bulle flottante Wanted
            </h2>
          </div>
          <button
            type="button"
            onClick={() =>
              onUpdateSettings({ floatingBubbleEnabled: !settings.floatingBubbleEnabled })
            }
            className={`min-h-[42px] px-4 py-1.5 rounded-xl text-xs font-bold transition-colors whitespace-nowrap ${
              settings.floatingBubbleEnabled
                ? 'bg-purple-600 text-white'
                : 'border border-slate-300 bg-slate-50 text-slate-700'
            }`}
          >
            {settings.floatingBubbleEnabled ? 'ACTIVÉE' : 'DÉSACTIVÉE'}
          </button>
        </div>

        <p className="text-xs text-slate-600 leading-relaxed">
          Dans l'application web, la bulle violet et doré est déplaçable à l'écran et ouvre une
          fenêtre flottante avec les 4 modules complets.
        </p>

        <div className="rounded-xl bg-slate-50 border border-slate-200 p-3 flex items-start gap-2.5 text-xs text-slate-700">
          <Smartphone className="h-4 w-4 text-purple-600 shrink-0 mt-0.5" />
          <div>
            <strong>Superposition par-dessus d'autres applications Android :</strong> un navigateur
            web standard ne peut pas afficher de fenêtre en dehors du navigateur. Le conteneur
            Android natif complet (avec autorisation{' '}
            <code className="font-mono-tabular">SYSTEM_ALERT_WINDOW</code> et service{' '}
            <code className="font-mono-tabular">NinoFloatingBubbleService</code>) est inclus dans le
            dossier <code className="font-mono-tabular">/android</code> pour la compilation APK dans
            Android Studio.
          </div>
        </div>
      </div>

      {/* Redimensionnement de l'interface */}
      <div className="rounded-2xl bg-white border border-slate-200 p-4 sm:p-5 space-y-3 shadow-sm">
        <div className="flex items-center gap-2 text-slate-900">
          <Maximize2 className="h-4 w-4 text-amber-600" />
          <h2 className="font-display text-sm sm:text-base font-bold">
            Redimensionnement de l'interface
          </h2>
        </div>
        <p className="text-xs text-slate-600">
          Agrandissez ou réduisez l'affichage : les cages, textes et boutons s'adaptent automatiquement.
        </p>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          {SCALE_OPTIONS.map((opt) => {
            const active = settings.uiScale === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() => onUpdateSettings({ uiScale: opt.value })}
                className={`min-h-[44px] px-3 py-2 rounded-xl border text-xs font-semibold transition-colors whitespace-nowrap ${
                  active
                    ? 'border-amber-500 bg-amber-50 text-amber-900'
                    : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-slate-400'
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Paramètres d'affichage */}
      <div className="rounded-2xl bg-white border border-slate-200 p-4 sm:p-5 space-y-4 shadow-sm">
        <h2 className="font-display text-sm sm:text-base font-bold text-slate-900">
          Paramètres d'affichage
        </h2>

        <div className="space-y-2">
          <div className="text-xs font-medium text-slate-600">Intensité des bordures lumineuses</div>
          <div className="grid grid-cols-3 gap-2.5">
            {GLOW_OPTIONS.map((opt) => {
              const active = settings.glowIntensity === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => onUpdateSettings({ glowIntensity: opt.value })}
                  className={`min-h-[44px] px-3 py-2 rounded-xl border text-xs font-semibold transition-colors ${
                    active
                      ? 'border-purple-500 bg-purple-50 text-purple-900'
                      : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-slate-400'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex items-center justify-between gap-3 pt-2 border-t border-slate-100">
          <div>
            <div className="text-sm font-semibold text-slate-900">Safe Mode global</div>
            <div className="text-xs text-slate-600">
              Mettre en évidence les valeurs SAFE sur l'ensemble des modules.
            </div>
          </div>
          <button
            type="button"
            onClick={() => onUpdateSettings({ safeModeActive: !settings.safeModeActive })}
            className={`min-h-[44px] px-4 py-2 rounded-xl text-xs font-bold transition-colors whitespace-nowrap shrink-0 ${
              settings.safeModeActive
                ? 'bg-blue-600 text-white'
                : 'border border-slate-300 bg-slate-50 text-slate-700'
            }`}
          >
            {settings.safeModeActive ? 'ACTIVÉ' : 'DÉSACTIVÉ'}
          </button>
        </div>
      </div>

      {/* Notifications */}
      <div className="rounded-2xl bg-white border border-slate-200 p-4 sm:p-5 space-y-3 shadow-sm">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-emerald-700">
            <Bell className="h-4 w-4" />
            <h2 className="font-display text-sm sm:text-base font-bold">Notifications</h2>
          </div>
          <span className="text-xs text-slate-500">
            {notificationsSupported ? 'Disponibles' : 'Non disponibles'}
          </span>
        </div>

        <p className="text-xs text-slate-600">
          Activez ou désactivez les alertes navigateur lorsque votre appareil Android ou navigateur le
          permet.
        </p>

        <button
          type="button"
          onClick={() => void handleToggleNotifications()}
          className={`min-h-[44px] px-4 py-2 rounded-xl border text-xs font-bold transition-colors ${
            settings.notificationsEnabled
              ? 'border-emerald-300 bg-emerald-50 text-emerald-800'
              : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
          }`}
        >
          {settings.notificationsEnabled
            ? 'Désactiver les notifications'
            : 'Activer les notifications'}
        </button>

        {notifStatus && <p className="text-xs text-slate-700">{notifStatus}</p>}
      </div>

      {/* Suppression des données avec confirmation */}
      <div className="rounded-2xl bg-red-50/70 border border-red-200 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-sm font-bold text-red-800">
            Suppression générale des données
          </h2>
          <p className="text-xs text-red-700/80 mt-0.5">
            {totalRecords} enregistrement(s) conservé(s) sur l'ensemble des 4 modules.
          </p>
        </div>
        <button
          type="button"
          disabled={totalRecords === 0}
          onClick={() => setConfirmClearAll(true)}
          className="min-h-[44px] px-4 py-2 rounded-xl bg-red-600 text-xs font-bold text-white hover:bg-red-500 disabled:opacity-40 disabled:cursor-not-allowed inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0"
        >
          <Trash2 className="h-4 w-4" />
          <span>Tout supprimer</span>
        </button>
      </div>

      <ConfirmModal
        open={confirmClearAll}
        title="Confirmer la suppression générale ?"
        message="Cette action effacera définitivement les historiques de NINÔ CALCULATOR, ANALYSE VERT / DEAD, X3 MINIMUM et ANALYSE ROSE."
        confirmLabel="TOUT SUPPRIMER"
        onCancel={() => setConfirmClearAll(false)}
        onConfirm={() => {
          onClearAllData();
          setConfirmClearAll(false);
        }}
      />
    </div>
  );
};
