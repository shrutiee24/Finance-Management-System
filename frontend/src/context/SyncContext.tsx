import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { syncApi, accountsApi, formatINR } from '../api/client';
import { useAuth } from './AuthContext';

interface SyncNotification {
  id: string;
  message: string;
  type: 'success' | 'info' | 'warning';
  timestamp: Date;
}

interface SyncContextType {
  isSimulatorOnline: boolean;
  isSyncing: boolean;
  lastSyncTime: Date | null;
  syncAllAccounts: () => Promise<void>;
  notifications: SyncNotification[];
  dismissNotification: (id: string) => void;
  triggerSyncNotification: (message: string, type?: 'success' | 'info' | 'warning') => void;
}

const SyncContext = createContext<SyncContextType | undefined>(undefined);

export const SyncProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { isAuthenticated } = useAuth();
  const [isSimulatorOnline, setIsSimulatorOnline] = useState<boolean>(false);
  const [isSyncing, setIsSyncing] = useState<boolean>(false);
  const [lastSyncTime, setLastSyncTime] = useState<Date | null>(null);
  const [notifications, setNotifications] = useState<SyncNotification[]>([]);

  const triggerSyncNotification = (message: string, type: 'success' | 'info' | 'warning' = 'success') => {
    const newNotif: SyncNotification = {
      id: Math.random().toString(36).substring(7),
      message,
      type,
      timestamp: new Date(),
    };
    setNotifications((prev) => [newNotif, ...prev.slice(0, 4)]);

    // Auto dismiss after 6 seconds
    setTimeout(() => {
      dismissNotification(newNotif.id);
    }, 6000);
  };

  const dismissNotification = (id: string) => {
    setNotifications((prev) => prev.filter((n) => n.id !== id));
  };

  const checkSimulatorHealth = useCallback(async () => {
    try {
      const res = await syncApi.getStatus();
      setIsSimulatorOnline(res.data.online);
    } catch {
      setIsSimulatorOnline(false);
    }
  }, []);

  const syncAllAccounts = useCallback(async () => {
    if (!isAuthenticated || isSyncing) return;
    setIsSyncing(true);
    try {
      const accRes = await accountsApi.getAccounts();
      const accounts = accRes.data;
      let totalInserted = 0;

      for (const acc of accounts) {
        if (acc.bank_account_id) {
          try {
            const syncRes = await syncApi.pollAccount(acc.id);
            if (syncRes.data.inserted_count > 0) {
              totalInserted += syncRes.data.inserted_count;
            }
          } catch {
            // individual account sync error handled gracefully
          }
        }
      }

      setLastSyncTime(new Date());

      if (totalInserted > 0) {
        triggerSyncNotification(
          `⚡ Synchronized ${totalInserted} new transaction${totalInserted > 1 ? 's' : ''} from Banking Simulator!`,
          'success'
        );
      }
    } catch {
      // ignore general failure
    } finally {
      setIsSyncing(false);
    }
  }, [isAuthenticated, isSyncing]);

  useEffect(() => {
    checkSimulatorHealth();
    const healthInterval = setInterval(checkSimulatorHealth, 8000);
    return () => clearInterval(healthInterval);
  }, [checkSimulatorHealth]);

  // Periodic automatic sync check every 12 seconds when authenticated
  useEffect(() => {
    if (!isAuthenticated) return;
    const syncInterval = setInterval(() => {
      syncAllAccounts();
    }, 12000);
    return () => clearInterval(syncInterval);
  }, [isAuthenticated, syncAllAccounts]);

  return (
    <SyncContext.Provider
      value={{
        isSimulatorOnline,
        isSyncing,
        lastSyncTime,
        syncAllAccounts,
        notifications,
        dismissNotification,
        triggerSyncNotification,
      }}
    >
      {children}
    </SyncContext.Provider>
  );
};

export const useSync = () => {
  const context = useContext(SyncContext);
  if (!context) {
    throw new Error('useSync must be used within a SyncProvider');
  }
  return context;
};
