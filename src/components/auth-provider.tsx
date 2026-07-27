import { createContext, useContext, useEffect, useState, ReactNode } from "react";
import { User, Session } from "@supabase/supabase-js";
import { supabase } from "@/lib/supabase";
import { toast } from "sonner";

type AuthContextType = {
  session: Session | null;
  user: User | null;
  license: { role: "admin" | "user"; status: "active" | "expired" | "trial" | "blocked"; expires_at: string | null } | null;
  signOut: () => Promise<void>;
  isLoading: boolean;
};

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [license, setLicense] = useState<AuthContextType["license"] | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const fetchLicense = async (currentUser: User | null) => {
    if (!currentUser) {
      setLicense(null);
      return;
    }
    const { data } = await supabase
      .from("user_licenses")
      .select("role, status, expires_at")
      .eq("user_id", currentUser.id)
      .maybeSingle();
    
    if (data) {
      setLicense(data as any);
    } else {
      setLicense(null);
    }
  };

  useEffect(() => {
    // Buscar a sessão atual
    supabase.auth.getSession().then(async ({ data: { session } }) => {
      setSession(session);
      setUser(session?.user ?? null);
      await fetchLicense(session?.user ?? null);
      setIsLoading(false);
    });

    // Escutar por mudanças (login, logout)
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(async (_event, session) => {
      setSession(session);
      setUser(session?.user ?? null);
      await fetchLicense(session?.user ?? null);
      setIsLoading(false);
    });

    return () => {
      subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    let interval: number;

    const checkSession = async (currentUser: User) => {
      if (window.location.pathname === "/login") return;

      const localToken = localStorage.getItem("zapflow.session");
      if (!localToken) return;

      const { data } = await supabase
        .from("user_sessions")
        .select("session_token")
        .eq("user_id", currentUser.id)
        .maybeSingle();
      if (data && data.session_token !== localToken) {
        toast.error("Sua conta foi acessada em outro dispositivo. Você foi desconectado.");
        await supabase.auth.signOut();
        localStorage.removeItem("zapflow.session");
        window.location.href = "/login";
      }
    };

    if (user) {
      checkSession(user);
      interval = window.setInterval(() => checkSession(user), 30000);
    }

    return () => {
      if (interval) window.clearInterval(interval);
    };
  }, [user]);

  const signOut = async () => {
    await supabase.auth.signOut();
    localStorage.removeItem("zapflow.session");
  };

  const value = {
    session,
    user,
    license,
    signOut,
    isLoading,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
