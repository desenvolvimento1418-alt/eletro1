import { useEffect, useRef } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

/**
 * Listens to realtime UPDATEs on the professional's own budgets and
 * shows an in-app notification when a client approves or rejects.
 * Also invalidates queries so counters/lists refresh without reload.
 */
export function BudgetRealtimeNotifier() {
  const qc = useQueryClient();
  const shownRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    let channel: ReturnType<typeof supabase.channel> | null = null;
    let cancelled = false;

    (async () => {
      const { data } = await supabase.auth.getUser();
      const userId = data.user?.id;
      if (!userId || cancelled) return;

      channel = supabase
        .channel(`budgets-notify-${userId}`)
        .on(
          "postgres_changes",
          {
            event: "UPDATE",
            schema: "public",
            table: "budgets",
            filter: `user_id=eq.${userId}`,
          },
          async (payload) => {
            const oldRow = payload.old as { status?: string } | null;
            const newRow = payload.new as {
              id: string;
              status?: string;
              client_id?: string | null;
              title?: string;
            } | null;
            if (!newRow) return;

            const before = oldRow?.status;
            const after = newRow.status;
            if (before === after) return;

            const decidedNow =
              (after === "aprovado" || after === "recusado") &&
              before !== "aprovado" &&
              before !== "recusado";
            if (!decidedNow) return;

            const key = `${newRow.id}:${after}`;
            if (shownRef.current.has(key)) return;
            shownRef.current.add(key);

            let clientName = "";
            if (newRow.client_id) {
              const { data: c } = await supabase
                .from("clients")
                .select("name")
                .eq("id", newRow.client_id)
                .maybeSingle();
              clientName = c?.name ?? "";
            }
            const who = clientName || newRow.title || "sem nome";

            if (after === "aprovado") {
              toast.success(`✅ Novo orçamento aprovado`, {
                description: `O orçamento do cliente ${who} foi aprovado.`,
              });
            } else {
              toast.error(`❌ Orçamento reprovado`, {
                description: `O orçamento do cliente ${who} foi reprovado.`,
              });
            }

            qc.invalidateQueries({ queryKey: ["budgets"] });
            qc.invalidateQueries({ queryKey: ["budget", newRow.id] });
            qc.invalidateQueries({ queryKey: ["dashboard"] });
          }
        )
        .subscribe();
    })();

    return () => {
      cancelled = true;
      if (channel) supabase.removeChannel(channel);
    };
  }, [qc]);

  return null;
}
