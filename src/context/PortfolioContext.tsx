import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, User } from 'firebase/auth';
import {
  DEFAULT_PORTFOLIO_CONTENT,
  PortfolioContent,
} from '../data/resumeData';
import { auth, googleAuthProvider } from '../firebase';
import {
  AdminAuthStatus,
  checkUserIsAdmin,
  clearMemoryAdminSession,
  fetchAdminAuthStatus,
  fetchPortfolioContent,
  mapFirebaseAuthError,
  seedDefaultPortfolioToFirestore,
  setupInitialAdminCredentials,
  signInAdminWithPassword,
  syncLocalAndCloudPortfolio,
  updateAdminCredentials,
} from '../services/portfolioService';

export type AdminAuthMethod = 'password' | 'firebase-google' | 'firebase-password' | null;

interface PortfolioContextValue {
  content: PortfolioContent;
  publicContent: PortfolioContent;
  isLoading: boolean;
  isSeeded: boolean;
  authReady: boolean;
  user: User | null;
  expressUsername: string | null;
  isAdmin: boolean;
  authMethod: AdminAuthMethod;
  authStatus: AdminAuthStatus;
  authError: string | null;
  loadWarning: string | null;
  signInAdmin: () => Promise<void>;
  signInWithCredentials: (username: string, password: string) => Promise<void>;
  setupFirstAdminCredentials: (username: string, password: string) => Promise<void>;
  changeAdminCredentials: (input: {
    currentPassword?: string;
    newUsername: string;
    newPassword: string;
  }) => Promise<{ note: string; username: string }>;
  refreshAuthStatus: () => Promise<void>;
  signOutAdmin: () => Promise<void>;
  refreshContent: () => Promise<void>;
  initializeSeedData: () => Promise<void>;
}

const PortfolioContext = createContext<PortfolioContextValue | null>(null);

export function PortfolioProvider({ children }: { children: React.ReactNode }) {
  const [content, setContent] = useState<PortfolioContent>(DEFAULT_PORTFOLIO_CONTENT);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isSeeded, setIsSeeded] = useState<boolean>(true);
  const [authReady, setAuthReady] = useState<boolean>(false);
  const [user, setUser] = useState<User | null>(null);
  const [firebaseAdmin, setFirebaseAdmin] = useState<boolean>(false);
  const [expressUsername, setExpressUsername] = useState<string | null>(null);
  const [authStatus, setAuthStatus] = useState<AdminAuthStatus>({
    backend: 'firebase',
    hasCustomCredentials: true,
    envConfigured: false,
  });
  const [authError, setAuthError] = useState<string | null>(null);
  const [loadWarning, setLoadWarning] = useState<string | null>(null);

  const isAdmin = Boolean(expressUsername) || firebaseAdmin;

  const authMethod: AdminAuthMethod = useMemo(() => {
    if (expressUsername) return 'password';
    if (firebaseAdmin && user) {
      const hasPassword = user.providerData?.some((p) => p.providerId === 'password');
      const hasGoogle = user.providerData?.some((p) => p.providerId === 'google.com');
      if (hasPassword && !hasGoogle) return 'firebase-password';
      return 'firebase-google';
    }
    return null;
  }, [expressUsername, firebaseAdmin, user]);

  const loadContent = useCallback(async (adminFlag: boolean) => {
    setIsLoading(true);
    try {
      const result = await fetchPortfolioContent(adminFlag);
      setContent(result.content);
      setIsSeeded(result.isSeeded);
      setLoadWarning(result.loadWarning || null);
      return result;
    } catch (error) {
      console.error('Failed to load portfolio content:', error);
      return null;
    } finally {
      setIsLoading(false);
    }
  }, []);

  const refreshAuthStatus = useCallback(async () => {
    try {
      const status = await fetchAdminAuthStatus();
      setAuthStatus(status);
    } catch {
      // Keep current status
    }
  }, []);

  useEffect(() => {
    void refreshAuthStatus();
  }, [refreshAuthStatus]);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      setAuthError(null);
      if (nextUser) {
        const adminStatus = await checkUserIsAdmin(nextUser);
        setFirebaseAdmin(adminStatus);
        if (!adminStatus && !expressUsername) {
          setAuthError(
            `Signed in as ${nextUser.email || 'unknown account'}, which does not have admin access.`,
          );
        }
        setAuthReady(true);
        await loadContent(adminStatus || Boolean(expressUsername));
      } else {
        setFirebaseAdmin(false);
        setAuthReady(true);
        await loadContent(Boolean(expressUsername));
      }
    });

    return () => unsubscribe();
  }, [expressUsername, loadContent]);

  const signInAdmin = useCallback(async () => {
    setAuthError(null);
    try {
      const cred = await signInWithPopup(auth, googleAuthProvider);
      const adminStatus = await checkUserIsAdmin(cred.user);
      if (adminStatus && authStatus.backend === 'express') {
        await syncLocalAndCloudPortfolio().catch(() => {});
        await loadContent(true);
      }
    } catch (error) {
      const msg = mapFirebaseAuthError(error, 'Google Sign-In failed.');
      setAuthError(msg);
      throw error;
    }
  }, [authStatus.backend, loadContent]);

  const signInWithCredentials = useCallback(
    async (username: string, password: string) => {
      setAuthError(null);
      try {
        const result = await signInAdminWithPassword(username, password);
        if (result.mode === 'express' || result.mode === 'vercel') {
          setExpressUsername(result.username);
          await loadContent(true);
        }
      } catch (error) {
        const msg = error instanceof Error ? error.message : 'Sign-in failed.';
        setAuthError(msg);
        throw error;
      }
    },
    [loadContent],
  );

  const setupFirstAdminCredentials = useCallback(
    async (username: string, password: string) => {
      setAuthError(null);
      try {
        const result = await setupInitialAdminCredentials(username, password);
        setExpressUsername(result.username);
        await refreshAuthStatus();
        await loadContent(true);
      } catch (error) {
        const msg = error instanceof Error ? error.message : 'Failed to create admin login.';
        setAuthError(msg);
        throw error;
      }
    },
    [loadContent, refreshAuthStatus],
  );

  const changeAdminCredentials = useCallback(
    async (input: {
      currentPassword?: string;
      newUsername: string;
      newPassword: string;
    }) => {
      const res = await updateAdminCredentials(input);
      if (res.mode === 'express') {
        setExpressUsername(res.username);
      }
      await refreshAuthStatus();
      return { note: res.note, username: res.username };
    },
    [refreshAuthStatus],
  );

  const signOutAdmin = useCallback(async () => {
    clearMemoryAdminSession();
    setExpressUsername(null);
    setFirebaseAdmin(false);
    setAuthError(null);
    if (auth.currentUser) {
      await signOut(auth);
    }
    await loadContent(false);
  }, [loadContent]);

  const refreshContent = useCallback(async () => {
    await loadContent(isAdmin);
  }, [isAdmin, loadContent]);

  const initializeSeedData = useCallback(async () => {
    await seedDefaultPortfolioToFirestore();
    await loadContent(isAdmin);
  }, [isAdmin, loadContent]);

  const publicContent = useMemo<PortfolioContent>(() => {
    return {
      settings: content.settings,
      navItems: content.navItems.filter((item) => item.visibility !== 'draft'),
      heroStats: content.heroStats.filter((item) => item.visibility !== 'draft'),
      heroStackTiles: content.heroStackTiles.filter((item) => item.visibility !== 'draft'),
      educationItems: content.educationItems.filter((item) => item.visibility !== 'draft'),
      trainingCourses: content.trainingCourses.filter((item) => item.visibility !== 'draft'),
      experiences: content.experiences.filter((item) => item.visibility !== 'draft'),
      projects: content.projects.filter((item) => item.visibility !== 'draft'),
      skillCategories: content.skillCategories.filter((item) => item.visibility !== 'draft'),
      blogPosts: content.blogPosts.filter((item) => item.visibility !== 'draft'),
    };
  }, [content]);

  const value = useMemo<PortfolioContextValue>(
    () => ({
      content,
      publicContent,
      isLoading,
      isSeeded,
      authReady,
      user,
      expressUsername,
      isAdmin,
      authMethod,
      authStatus,
      authError,
      loadWarning,
      signInAdmin,
      signInWithCredentials,
      setupFirstAdminCredentials,
      changeAdminCredentials,
      refreshAuthStatus,
      signOutAdmin,
      refreshContent,
      initializeSeedData,
    }),
    [
      content,
      publicContent,
      isLoading,
      isSeeded,
      authReady,
      user,
      expressUsername,
      isAdmin,
      authMethod,
      authStatus,
      authError,
      loadWarning,
      signInAdmin,
      signInWithCredentials,
      setupFirstAdminCredentials,
      changeAdminCredentials,
      refreshAuthStatus,
      signOutAdmin,
      refreshContent,
      initializeSeedData,
    ],
  );

  return <PortfolioContext.Provider value={value}>{children}</PortfolioContext.Provider>;
}

export function usePortfolio(): PortfolioContextValue {
  const ctx = useContext(PortfolioContext);
  if (!ctx) {
    throw new Error('usePortfolio must be used within a PortfolioProvider');
  }
  return ctx;
}

