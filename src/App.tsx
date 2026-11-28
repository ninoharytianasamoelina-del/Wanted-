import { useCallback, useEffect, useState } from 'react';
import { AdminPanelView } from './components/AdminPanelView';
import { AuthGateView } from './components/AuthGateView';
import { AviatorWelcomeView } from './components/AviatorWelcomeView';
import { BottomNav } from './components/BottomNav';
import { FloatingBubbleOverlay } from './components/FloatingBubbleOverlay';
import { GlobalHistoryView } from './components/GlobalHistoryView';
import { Header } from './components/Header';
import { HomeView } from './components/HomeView';
import { AnalyseRoseView } from './components/modules/AnalyseRoseView';
import { AnalyseVertDeadView } from './components/modules/AnalyseVertDeadView';
import { NinoCalculatorView } from './components/modules/NinoCalculatorView';
import { X3MinimumView } from './components/modules/X3MinimumView';
import { SafeModeView } from './components/SafeModeView';
import { SettingsView } from './components/SettingsView';
import {
  AnalyseRoseRecord,
  AppRoute,
  AppSettings,
  AuthSessionState,
  CalculatorRecord,
  ModuleId,
  VertDeadRecord,
  X3MinimumRecord,
} from './types';
import {
  fetchAuthStatus,
  logoutSession,
  setInMemoryToken,
  verifyServerModuleAccess,
} from './utils/api';
import {
  downloadJsonFile,
  loadAnalyseRoseHistory,
  loadCalculatorHistory,
  loadSettings,
  loadVertDeadHistory,
  loadX3MinimumHistory,
  saveAnalyseRoseHistory,
  saveCalculatorHistory,
  saveSettings,
  saveVertDeadHistory,
  saveX3MinimumHistory,
} from './utils/storage';

export default function App() {
  const [authLoading, setAuthLoading] = useState(true);
  const [authState, setAuthState] = useState<AuthSessionState>({
    authenticated: false,
    role: null,
    fullName: null,
    adminConfigured: false,
    requiresClaim: true,
  });

  const [route, setRoute] = useState<AppRoute>('home');
  const [refreshKey, setRefreshKey] = useState(0);

  const [settings, setSettings] = useState<AppSettings>(() => loadSettings());
  const [calculatorRecords, setCalculatorRecords] = useState<CalculatorRecord[]>(() =>
    loadCalculatorHistory()
  );
  const [vertDeadRecords, setVertDeadRecords] = useState<VertDeadRecord[]>(() =>
    loadVertDeadHistory()
  );
  const [x3MinimumRecords, setX3MinimumRecords] = useState<X3MinimumRecord[]>(() =>
    loadX3MinimumHistory()
  );
  const [analyseRoseRecords, setAnalyseRoseRecords] = useState<AnalyseRoseRecord[]>(() =>
    loadAnalyseRoseHistory()
  );

  const syncAuthStatus = useCallback(async () => {
    try {
      const status = await fetchAuthStatus();
      setAuthState(status);
    } catch {
      setAuthState((prev) => ({ ...prev, authenticated: false, role: null, fullName: null }));
    } finally {
      setAuthLoading(false);
    }
  }, []);

  useEffect(() => {
    void syncAuthStatus();
  }, [syncAuthStatus]);

  // Sync UI scale dynamically on root element
  useEffect(() => {
    document.documentElement.style.setProperty('--ui-scale', String(settings.uiScale));
  }, [settings.uiScale]);

  const handleAuthenticated = async () => {
    setRoute('home'); // Toujours afficher l'écran principal Aviator en premier à l'ouverture
    await syncAuthStatus();
  };

  const handleLogout = async () => {
    await logoutSession();
    setInMemoryToken(null);
    setRoute('home');
    await syncAuthStatus();
  };

  const handleNavigate = (nextRoute: AppRoute) => {
    if (nextRoute === 'admin' && authState.role !== 'admin') {
      return;
    }
    setRoute(nextRoute);
    window.scrollTo({ top: 0, behavior: 'smooth' });

    // Vérification serveur lors de l'accès aux modules protégés
    if (nextRoute !== 'home' && authState.authenticated) {
      void verifyServerModuleAccess().catch(() => {
        setInMemoryToken(null);
        void syncAuthStatus();
      });
    }
  };

  const handleEnterModulesFromAviator = async () => {
    try {
      await verifyServerModuleAccess();
      handleNavigate('modules');
    } catch {
      setInMemoryToken(null);
      await syncAuthStatus();
    }
  };

  const handleUpdateSettings = (partial: Partial<AppSettings>) => {
    setSettings((prev) => {
      const next = { ...prev, ...partial };
      saveSettings(next);
      return next;
    });
  };

  // Independent module handlers — NINÔ CALCULATOR
  const handleAddCalculator = (record: CalculatorRecord) => {
    setCalculatorRecords((prev) => {
      const next = [record, ...prev];
      saveCalculatorHistory(next);
      return next;
    });
  };

  const handleDeleteCalculator = (id: string) => {
    setCalculatorRecords((prev) => {
      const next = prev.filter((item) => item.id !== id);
      saveCalculatorHistory(next);
      return next;
    });
  };

  const handleImportCalculator = (imported: CalculatorRecord[]) => {
    setCalculatorRecords((prev) => {
      const existingIds = new Set(prev.map((item) => item.id));
      const merged = [...imported.filter((item) => !existingIds.has(item.id)), ...prev];
      saveCalculatorHistory(merged);
      return merged;
    });
  };

  // Independent module handlers — ANALYSE VERT / DEAD
  const handleAddVertDead = (record: VertDeadRecord) => {
    setVertDeadRecords((prev) => {
      const next = [record, ...prev];
      saveVertDeadHistory(next);
      return next;
    });
  };

  const handleDeleteVertDead = (id: string) => {
    setVertDeadRecords((prev) => {
      const next = prev.filter((item) => item.id !== id);
      saveVertDeadHistory(next);
      return next;
    });
  };

  // Independent module handlers — X3 MINIMUM
  const handleAddX3Minimum = (record: X3MinimumRecord) => {
    setX3MinimumRecords((prev) => {
      const next = [record, ...prev];
      saveX3MinimumHistory(next);
      return next;
    });
  };

  const handleDeleteX3Minimum = (id: string) => {
    setX3MinimumRecords((prev) => {
      const next = prev.filter((item) => item.id !== id);
      saveX3MinimumHistory(next);
      return next;
    });
  };

  // Independent module handlers — ANALYSE ROSE
  const handleAddAnalyseRose = (record: AnalyseRoseRecord) => {
    setAnalyseRoseRecords((prev) => {
      const next = [record, ...prev];
      saveAnalyseRoseHistory(next);
      return next;
    });
  };

  const handleDeleteAnalyseRose = (id: string) => {
    setAnalyseRoseRecords((prev) => {
      const next = prev.filter((item) => item.id !== id);
      saveAnalyseRoseHistory(next);
      return next;
    });
  };

  const handleClearModule = (moduleId: ModuleId) => {
    switch (moduleId) {
      case 'calculator':
        setCalculatorRecords([]);
        saveCalculatorHistory([]);
        break;
      case 'vert-dead':
        setVertDeadRecords([]);
        saveVertDeadHistory([]);
        break;
      case 'x3-minimum':
        setX3MinimumRecords([]);
        saveX3MinimumHistory([]);
        break;
      case 'analyse-rose':
        setAnalyseRoseRecords([]);
        saveAnalyseRoseHistory([]);
        break;
    }
  };

  const handleClearAll = () => {
    setCalculatorRecords([]);
    saveCalculatorHistory([]);
    setVertDeadRecords([]);
    saveVertDeadHistory([]);
    setX3MinimumRecords([]);
    saveX3MinimumHistory([]);
    setAnalyseRoseRecords([]);
    saveAnalyseRoseHistory([]);
  };

  const handleRefreshApp = () => {
    setCalculatorRecords(loadCalculatorHistory());
    setVertDeadRecords(loadVertDeadHistory());
    setX3MinimumRecords(loadX3MinimumHistory());
    setAnalyseRoseRecords(loadAnalyseRoseHistory());
    const nextSettings = {
      ...loadSettings(),
      lastRefreshedAt: new Date().toISOString(),
    };
    setSettings(nextSettings);
    saveSettings(nextSettings);
    setRefreshKey((k) => k + 1);
  };

  const handleExportAll = () => {
    downloadJsonFile('wanted-backup.json', {
      platform: 'Wanted',
      exportedAt: new Date().toISOString(),
      modules: {
        calculator: calculatorRecords,
        vertDead: vertDeadRecords,
        x3Minimum: x3MinimumRecords,
        analyseRose: analyseRoseRecords,
      },
    });
  };

  if (authLoading) {
    return (
      <div className="min-h-dvh bg-[#f8fafc] text-slate-800 flex items-center justify-center p-6">
        <div className="text-sm font-medium text-slate-600">
          Vérification de l'autorisation serveur...
        </div>
      </div>
    );
  }

  if (!authState.authenticated) {
    return (
      <AuthGateView
        authState={authState}
        onAuthenticated={handleAuthenticated}
      />
    );
  }

  const isDarkSplash = route === 'home';
  const totalRecords =
    calculatorRecords.length +
    vertDeadRecords.length +
    x3MinimumRecords.length +
    analyseRoseRecords.length;

  return (
    <div
      key={refreshKey}
      className={`min-h-dvh flex flex-col justify-between pb-20 transition-colors ${
        isDarkSplash ? 'bg-[#050608] text-slate-100' : 'bg-[#f8fafc] text-slate-900'
      }`}
    >
      <div>
        <Header
          currentRoute={route}
          safeModeActive={settings.safeModeActive}
          isDarkSplash={isDarkSplash}
          userRole={authState.role}
          userName={authState.fullName}
          onNavigate={handleNavigate}
          onLogout={handleLogout}
        />

        <main className="mx-auto max-w-6xl px-3 sm:px-6 py-4 sm:py-6">
          {route === 'home' && (
            <AviatorWelcomeView onEnterModules={() => void handleEnterModulesFromAviator()} />
          )}

          {route === 'modules' && (
            <HomeView
              glowIntensity={settings.glowIntensity}
              safeModeActive={settings.safeModeActive}
              isAdmin={authState.role === 'admin'}
              counts={{
                calculator: calculatorRecords.length,
                vertDead: vertDeadRecords.length,
                x3Minimum: x3MinimumRecords.length,
                analyseRose: analyseRoseRecords.length,
              }}
              onOpenModule={(modId) => handleNavigate(modId)}
              onBackToAviator={() => handleNavigate('home')}
              onOpenAdmin={() => handleNavigate('admin')}
            />
          )}

          {route === 'calculator' && (
            <NinoCalculatorView
              records={calculatorRecords}
              safeModeActive={settings.safeModeActive}
              glowIntensity={settings.glowIntensity}
              onAddRecord={handleAddCalculator}
              onDeleteRecord={handleDeleteCalculator}
              onImportRecords={handleImportCalculator}
              onBackHome={() => handleNavigate('modules')}
            />
          )}

          {route === 'vert-dead' && (
            <AnalyseVertDeadView
              records={vertDeadRecords}
              safeModeActive={settings.safeModeActive}
              glowIntensity={settings.glowIntensity}
              onAddRecord={handleAddVertDead}
              onDeleteRecord={handleDeleteVertDead}
              onBackHome={() => handleNavigate('modules')}
            />
          )}

          {route === 'x3-minimum' && (
            <X3MinimumView
              records={x3MinimumRecords}
              glowIntensity={settings.glowIntensity}
              onAddRecord={handleAddX3Minimum}
              onDeleteRecord={handleDeleteX3Minimum}
              onBackHome={() => handleNavigate('modules')}
            />
          )}

          {route === 'analyse-rose' && (
            <AnalyseRoseView
              records={analyseRoseRecords}
              safeModeActive={settings.safeModeActive}
              glowIntensity={settings.glowIntensity}
              onAddRecord={handleAddAnalyseRose}
              onDeleteRecord={handleDeleteAnalyseRose}
              onBackHome={() => handleNavigate('modules')}
            />
          )}

          {route === 'history' && (
            <GlobalHistoryView
              calculatorRecords={calculatorRecords}
              vertDeadRecords={vertDeadRecords}
              x3MinimumRecords={x3MinimumRecords}
              analyseRoseRecords={analyseRoseRecords}
              onDeleteCalculator={handleDeleteCalculator}
              onDeleteVertDead={handleDeleteVertDead}
              onDeleteX3Minimum={handleDeleteX3Minimum}
              onDeleteAnalyseRose={handleDeleteAnalyseRose}
              onClearModule={handleClearModule}
              onClearAll={handleClearAll}
              onOpenModule={(modId) => handleNavigate(modId)}
              onBackHome={() => handleNavigate('home')}
            />
          )}

          {route === 'safe-mode' && (
            <SafeModeView
              safeModeActive={settings.safeModeActive}
              onToggleSafeMode={(next) => handleUpdateSettings({ safeModeActive: next })}
              calculatorRecords={calculatorRecords}
              vertDeadRecords={vertDeadRecords}
              x3MinimumRecords={x3MinimumRecords}
              analyseRoseRecords={analyseRoseRecords}
              onOpenModule={(modId) => handleNavigate(modId)}
              onBackHome={() => handleNavigate('home')}
            />
          )}

          {route === 'settings' && (
            <SettingsView
              settings={settings}
              totalRecords={totalRecords}
              isAdmin={authState.role === 'admin'}
              userName={authState.fullName}
              onUpdateSettings={handleUpdateSettings}
              onRefreshApp={handleRefreshApp}
              onExportAll={handleExportAll}
              onClearAllData={handleClearAll}
              onOpenAdmin={() => handleNavigate('admin')}
              onLogout={handleLogout}
              onBackHome={() => handleNavigate('home')}
            />
          )}

          {route === 'admin' && authState.role === 'admin' && (
            <AdminPanelView
              onBackModules={() => handleNavigate('modules')}
              onLogout={handleLogout}
            />
          )}
        </main>
      </div>

      {/* Slogan inférieur exact */}
      <footer className="mx-auto max-w-6xl w-full px-4 py-4 text-center">
        <p className={`text-xs sm:text-sm italic ${isDarkSplash ? 'text-slate-400' : 'text-slate-500'}`}>
          « C'est pas facile mais on va y arriver »
        </p>
      </footer>

      <BottomNav
        currentRoute={route}
        safeModeActive={settings.safeModeActive}
        isDarkSplash={isDarkSplash}
        onNavigate={handleNavigate}
      />

      {/* Bulle flottante NINÔ active dans l'application (après entrée depuis Aviator) */}
      {!isDarkSplash && (
        <FloatingBubbleOverlay
          enabled={settings.floatingBubbleEnabled}
          safeModeActive={settings.safeModeActive}
          glowIntensity={settings.glowIntensity}
          calculatorRecords={calculatorRecords}
          vertDeadRecords={vertDeadRecords}
          x3MinimumRecords={x3MinimumRecords}
          analyseRoseRecords={analyseRoseRecords}
          onAddCalculator={handleAddCalculator}
          onDeleteCalculator={handleDeleteCalculator}
          onImportCalculator={handleImportCalculator}
          onAddVertDead={handleAddVertDead}
          onDeleteVertDead={handleDeleteVertDead}
          onAddX3Minimum={handleAddX3Minimum}
          onDeleteX3Minimum={handleDeleteX3Minimum}
          onAddAnalyseRose={handleAddAnalyseRose}
          onDeleteAnalyseRose={handleDeleteAnalyseRose}
        />
      )}
    </div>
  );
}
