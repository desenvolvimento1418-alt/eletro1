import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Bell, CheckCircle2, XCircle, Eye } from "lucide-react";
import { dateBR } from "@/lib/format";

export function NotificationLogsList() {
  const { data: logs = [], isLoading } = useQuery({
    queryKey: ["notification-logs"],
    queryFn: async () => {
      try {
        const { data, error } = await (supabase as any)
          .from("notification_logs")
          .select("*")
          .order("created_at", { ascending: false })
          .limit(20);

        if (error) return [];
        return data ?? [];
      } catch {
        return [];
      }
    },
  });

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base flex items-center gap-2">
          <Bell className="h-4 w-4 text-primary" /> Histórico de Notificações Enviadas
        </CardTitle>
        <CardDescription>
          Registro dos últimos alertas de clientes disparados via Webhook/Sistema
        </CardDescription>
      </CardHeader>

      <CardContent className="p-0">
        {isLoading ? (
          <p className="p-4 text-xs text-muted-foreground text-center">Carregando histórico...</p>
        ) : logs.length === 0 ? (
          <p className="p-6 text-xs text-muted-foreground text-center">
            Nenhuma notificação registrada ainda.
          </p>
        ) : (
          <div className="divide-y max-h-80 overflow-y-auto">
            {logs.map((log: any) => {
              const evt = log.event_type;
              const isApproved = evt === "approved";
              const isRejected = evt === "rejected";

              return (
                <div key={log.id} className="p-3 flex items-center justify-between gap-3 text-xs hover:bg-muted/20">
                  <div className="flex items-center gap-2 min-w-0">
                    {isApproved ? (
                      <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0" />
                    ) : isRejected ? (
                      <XCircle className="h-5 w-5 text-red-600 shrink-0" />
                    ) : (
                      <Eye className="h-5 w-5 text-blue-600 shrink-0" />
                    )}

                    <div className="min-w-0">
                      <div className="font-bold text-foreground truncate">
                        {log.recipient || "Cliente"} — {evt === "approved" ? "Proposta Aprovada" : evt === "rejected" ? "Proposta Reprovada" : "Proposta Visualizada"}
                      </div>
                      <div className="text-[11px] text-muted-foreground">
                        Canal: <b>{log.channel}</b> · Status: <span className="font-semibold">{log.status}</span>
                      </div>
                    </div>
                  </div>

                  <span className="text-[10px] text-muted-foreground font-mono shrink-0">
                    {dateBR(log.created_at)} {new Date(log.created_at).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </CardContent>
    </Card>
  );
}