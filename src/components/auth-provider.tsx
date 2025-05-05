// src/components/auth-provider.tsx
'use client';

import React, { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { onAuthStateChanged, type FirebaseUser } from '@/lib/firebase/auth'; // Use renamed FirebaseUser
import { auth } from '@/lib/firebase/auth';
import { getUserProfile, type UserProfile } from '@/services/user-service'; // Import Firestore user profile type
import { Loading } from '@/components/ui/loading';

interface AuthContextType {
  user: FirebaseUser | null; // Firebase auth user object
  userProfile: UserProfile | null; // Firestore user profile data
  isLoading: boolean;
  isAuthenticated: boolean;
  isApproved: boolean; // New flag for approved status
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

interface AuthProviderProps {
  children: ReactNode;
}

export function AuthProvider({ children }: AuthProviderProps) {
  const [user, setUser] = useState<FirebaseUser | null>(null);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      setIsLoading(true);
      if (firebaseUser) {
        setUser(firebaseUser);
        try {
          const profile = await getUserProfile(firebaseUser.uid);
          setUserProfile(profile);
        } catch (error) {
          console.error("Failed to fetch user profile:", error);
          setUserProfile(null); // Ensure profile is null on error
        }
      } else {
        setUser(null);
        setUserProfile(null);
      }
      setIsLoading(false);
    });

    // Cleanup subscription on unmount
    return () => unsubscribe();
  }, []);

  const isAuthenticated = !!user;
  const isApproved = !!user && userProfile?.status === 'approved';

  // Show loading indicator while auth state is being determined
  // if (isLoading) {
  //   return <Loading message="Перевірка автентифікації..." />;
  // }

  return (
    <AuthContext.Provider value={{ user, userProfile, isLoading, isAuthenticated, isApproved }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
