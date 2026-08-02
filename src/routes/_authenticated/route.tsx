import { createFileRoute, Outlet, redirect, useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useQueryClient } from "@tanstack/react-query";
import { BudgetRealtimeNotifier } from "@/components/BudgetRealtimeNotifier";
import { useAppMode, clearAppMode } from "@/lib/app-mode";
import { AppBottomNav, AppTopBar } from "@/components/nav/AppBottomNav";
import { PageTransition } from "@/components/ui/page-transition";

export const Route = createFileRoute("/_authenticated")({
  beforeLoad: async () => {
    if (typeof window !== "undefined") {
      try {
        const { data, error } = await supabase.auth.getUser();
        if (error || !data.user) throw redirect({ to: "/auth" });
        return { user: data.user };
      } catch (e) {
        if (e && typeof e === "object" && "to" in e) throw e;
        throw redirect({ to: "/auth" });
      }
    }
  },
  component: Shell,
});

function Shell() {
  const navigate = useNavigate();
  const qc = useQueryClient();
  const mode = useAppMode();

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      if (!data.session) {
        navigate({ to: "/auth", replace: true });
      } else if (mode === null) {
        navigate({ to: "/mode-select", replace: true });
      }
    });
  }, [navigate, mode]);

  const signOut = async () => {
    await qc.cancelQueries();
    qc.clear();
    clearAppMode();
    await supabase.auth.signOut();
    navigate({ to: "/auth", replace: true });
  };

  const switchMode = () => {
    clearAppMode();
    navigate({ to: "/mode-select", replace: true });
  };

  return (
    <div className="flex min-h-dvh flex-col bg-background">
      <BudgetRealtimeNotifier />
      <AppTopBar mode={mode} onSwitchMode={switchMode} onSignOut={signOut} />

      <main className="mx-auto w-full max-w-7xl flex-1 p-4 pb-[calc(5.5rem+env(safe-area-inset-bottom))] md:p-6 md:pb-[calc(6rem+env(safe-area-inset-bottom))]">
        <PageTransition>
          <Outlet />
        </PageTransition>
      </main>

      <AppBottomNav />
    </div>
  );
}
