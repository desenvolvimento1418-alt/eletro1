import { createFileRoute, redirect } from "@tanstack/react-router";
import { Zap } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/")({
  beforeLoad: async () => {
    if (typeof window !== "undefined") {
      try {
        const { data } = await supabase.auth.getSession();
        if (data?.session) {
          throw redirect({ to: "/mode-select" });
        } else {
          throw redirect({ to: "/auth" });
        }
      } catch (e) {
        if (e && typeof e === "object" && "to" in e) throw e;
        throw redirect({ to: "/auth" });
      }
    }
  },
  component: Index,
});

function Index() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background">
      <div className="flex items-center gap-3 text-primary">
        <Zap className="h-8 w-8 fill-accent text-accent" />
        <span className="text-lg font-semibold">Ajuda Eletricista Pro</span>
      </div>
    </div>
  );
}