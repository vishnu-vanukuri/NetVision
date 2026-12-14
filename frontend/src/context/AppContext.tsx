import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { api } from '../api/client';
import type { ModuleId, UserPreferences } from '../types';

export const LEARNING_MODULES: Array<{ id: ModuleId; label: string; short: string }> = [
  { id: 'topology', label: 'Network Topology', short: 'M1' },
  { id: 'osi', label: 'OSI 7-Layer Model', short: 'M2' },
  { id: 'tcp-udp', label: 'TCP vs UDP', short: 'M3' },
  { id: 'subnetting', label: 'IP & Subnetting', short: 'M4' },
  { id: 'monitoring', label: 'Network Monitoring', short: 'M5' },
  { id: 'dns-dhcp', label: 'DNS & DHCP', short: 'M6' },
  { id: 'security', label: 'Network Security', short: 'M7' },
  { id: 'lab', label: 'Practical Lab', short: 'M8' },
];

interface AppContextValue {
  prefs: UserPreferences;
  activeModule: ModuleId;
  setActiveModule: (mod: ModuleId) => void;
  toggleTheme: () => void;
  markModuleCompleted: (mod: ModuleId) => void;
  refreshPreferences: () => Promise<void>;
  resetProgress: () => Promise<void>;
  backendConnected: boolean;
}

const defaultPrefs: UserPreferences = {
  theme: 'dark',
  active_module: 'overview',
  completed_modules: [],
  quiz_best_score: 0,
  quiz_attempts: 0,
};

const AppContext = createContext<AppContextValue | undefined>(undefined);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [prefs, setPrefs] = useState<UserPreferences>(defaultPrefs);
  const [activeModule, setActiveModuleState] = useState<ModuleId>('overview');
  const [backendConnected, setBackendConnected] = useState(true);

  const applyThemeClass = useCallback((theme: 'dark' | 'light') => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, []);

  const refreshPreferences = useCallback(async () => {
    try {
      const data = await api.getPreferences();
      setPrefs(data);
      setActiveModuleState((data.active_module as ModuleId) || 'overview');
      applyThemeClass(data.theme);
      setBackendConnected(true);
    } catch {
      setBackendConnected(false);
      applyThemeClass('dark');
    }
  }, [applyThemeClass]);

  useEffect(() => {
    void refreshPreferences();
  }, [refreshPreferences]);

  const setActiveModule = useCallback(
    (mod: ModuleId) => {
      setActiveModuleState(mod);
      api
        .updatePreferences({ active_module: mod })
        .then((updated) => setPrefs(updated))
        .catch(() => {});
    },
    []
  );

  const toggleTheme = useCallback(() => {
    const nextTheme = prefs.theme === 'dark' ? 'light' : 'dark';
    applyThemeClass(nextTheme);
    setPrefs((prev) => ({ ...prev, theme: nextTheme }));
    api
      .updatePreferences({ theme: nextTheme })
      .then((updated) => setPrefs(updated))
      .catch(() => {});
  }, [prefs.theme, applyThemeClass]);

  const markModuleCompleted = useCallback((mod: ModuleId) => {
    if (mod === 'overview' || mod === 'learning') return;
    api
      .updatePreferences({ completed_module: mod })
      .then((updated) => setPrefs(updated))
      .catch(() => {});
  }, []);

  const resetProgress = useCallback(async () => {
    const updated = await api.resetProgress();
    setPrefs(updated);
  }, []);

  return (
    <AppContext.Provider
      value={{
        prefs,
        activeModule,
        setActiveModule,
        toggleTheme,
        markModuleCompleted,
        refreshPreferences,
        resetProgress,
        backendConnected,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export const useApp = (): AppContextValue => {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
};
