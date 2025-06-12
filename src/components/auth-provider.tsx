// src/components/auth-provider.tsx
'use client';

import React, { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { onAuthStateChanged, type FirebaseUser } from '@/lib/firebase/auth'; // Use renamed FirebaseUser
import { GoogleAuthProvider } from 'firebase/auth'; // Import GoogleAuthProvider directly
import { auth } from '@/lib/firebase/auth';
import { getUserProfile, type UserProfile } from '@/services/user-service'; // Import Firestore user profile type
import { Loading } from '@/components/ui/loading';

interface AuthContextType {
  user: FirebaseUser | null; // Firebase auth user object
  userProfile: UserProfile | null; // Firestore user profile data
  isLoading: boolean;
  isAuthenticated: boolean;
  isApproved: boolean; // Flag for approved status from Firestore
  isEmailVerified: boolean; // New flag specifically for email verification status
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

interface AuthProviderProps {
  children: ReactNode;
}

export function AuthProvider({ children }: AuthProviderProps) {
  const [user, setUser] = useState<FirebaseUser | null>(null);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [isLoading, setIsLoading] = useState(true); // Start loading true
  const [isEmailVerifiedState, setIsEmailVerifiedState] = useState(false);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      setIsLoading(true); // Set loading true at the start of processing auth state change
      if (firebaseUser) {
        await firebaseUser.reload(); // Ensure the user object has the latest state (e.g., emailVerified)
        setUser(firebaseUser);
        setIsEmailVerifiedState(firebaseUser.emailVerified || firebaseUser.providerData.some(p => p.providerId === GoogleAuthProvider.PROVIDER_ID));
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
        setIsEmailVerifiedState(false);
      }
      setIsLoading(false); // Set loading false after all async operations for this auth state change are done
    });

    // Cleanup subscription on unmount
    return () => unsubscribe();
  }, []);

  const isAuthenticated = !!user;
  // isApproved only depends on the Firestore profile status
  const isApproved = !!user && !!userProfile && userProfile.status === 'approved';


  return (
    <AuthContext.Provider value={{ user, userProfile, isLoading, isAuthenticated, isApproved, isEmailVerified: isEmailVerifiedState }}>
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
