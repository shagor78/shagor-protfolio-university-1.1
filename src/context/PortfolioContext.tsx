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
  checkUserIsAdmin,
  fetchPortfolioContent,
  seedDefaultPortfolioToFirestore,
} from '../services/portfolioService';

interface PortfolioContextValue {
  content: PortfolioContent;
  publicContent: PortfolioContent;
  isLoading: boolean;
  isSeeded: boolean;
  authReady: boolean;
  user: User | null;
  isAdmin: boolean;
  authError: string | null;
  signInAdmin: () => Promise<void>;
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
  const [isAdmin, setIsAdmin] = useState<boolean>(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const loadContent = useCallback(async (adminFlag: boolean) => {
    setIsLoading(true);
    try {
      const result = await fetchPortfolioContent(adminFlag);
      setContent(result.content);
      setIsSeeded(result.isSeeded);
      return result;
    } catch (error) {
      console.error('Failed to load portfolio content:', error);
      return null;
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      setAuthError(null);
      if (nextUser) {
        const adminStatus = await checkUserIsAdmin(nextUser);
        setIsAdmin(adminStatus);
        if (!adminStatus) {
          setAuthError(
            `Signed in as ${nextUser.email || 'unknown account'}, which does not have admin access.`,
          );
        }
        setAuthReady(true);
        await loadContent(adminStatus);
      } else {
        setIsAdmin(false);
        setAuthReady(true);
        await loadContent(false);
      }
    });

    return () => unsubscribe();
  }, [loadContent]);

  const signInAdmin = useCallback(async () => {
    setAuthError(null);
    try {
      await signInWithPopup(auth, googleAuthProvider);
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Google Sign-In failed.';
      setAuthError(msg);
      throw error;
    }
  }, []);

  const signOutAdmin = useCallback(async () => {
    await signOut(auth);
    setAuthError(null);
  }, []);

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
      isAdmin,
      authError,
      signInAdmin,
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
      isAdmin,
      authError,
      signInAdmin,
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
