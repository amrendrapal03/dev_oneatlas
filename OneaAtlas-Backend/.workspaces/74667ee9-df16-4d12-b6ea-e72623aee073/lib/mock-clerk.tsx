import * as React from 'react';

export function ClerkProvider({ children }: any) {
  return <>{children}</>;
}

export function SignIn() {
  return <div>Sign In Mock</div>;
}

export function SignOut() {
  return <div>Sign Out Mock</div>;
}

export function UserButton() {
  return <div className="w-8 h-8 rounded-full bg-slate-200 flex items-center justify-center text-xs">U</div>;
}

export function useUser() {
  return {
    isSignedIn: true,
    user: {
      id: 'mock-user-id',
      fullName: 'Demo User',
      primaryEmailAddress: { emailAddress: 'user@example.com' },
    },
  };
}

export function useAuth() {
  return {
    isSignedIn: true,
    userId: 'mock-user-id',
    signOut: () => {},
  };
}

export function useClerk() {
  return {
    signOut: () => {},
  };
}
