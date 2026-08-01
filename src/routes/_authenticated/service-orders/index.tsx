import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ClipboardList, Search, User, MapPin, CalendarDays, Trash2 } from "lucide-react";
import { useServiceOrders } from "@/hooks/useServiceOrders";
import { OS_STATUS, osPriorityMeta, osStatusMeta } from "@/lib/service-order";
import { brl, dateBR } from "@/lib/format";

export const Route = createFileRoute("/_authenticated/service-orders/")({
  head: () => ({
    meta: [
      { title: "Ordens de Serviço — Ajuda Eletricista Pro" },
      {
        name: "description",
        content:
          "Gerencie as ordens de serviço geradas a partir dos orçamentos aprovados: status, execução, fotos e assinaturas.",
      },
      { property: "og:title", content: "Ordens de Serviço — Ajuda Eletricista Pro" },
      {
        property: "og:description",
        content: "Controle das OS: numeração sequencial, checklist de execução, fotos e assinatura digital.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: ServiceOrdersPage,
});

function ServiceOrdersPage() {
  const { list, isLoading, deleteOrder } = useServiceOrders();
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("all");

  const filtered = useMemo(() => {
    const term = q.trim().toLowerCase();
    return list.filter((o) => {
      if (status !== "all" && o.status !== status) return false;
      if (!term) return true;
      return [o.os_number, o.client?.name, o.project?.name, o.location, o.electrician]
        .filter(Boolean)
        .some((v) => String(v).toLowerCase().includes(term));
    });
  }, [list, q, status]);

  return (
    <div className="space-y-6 p-4 md:p-6">
      <header className="space-y-1">
        <h1 className="flex items-center gap-2 text-2xl font-bold">
          <ClipboardList className="h-6 w-6 text-primary" /> Ordens de Serviço
        </h1>
        <p className="text-sm text-muted-foreground">
          Cada OS é gerada a partir de um orçamento aprovado ou assinado, com numeração sequencial automática.
        </p>
      </header>

      <div className="flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            className="pl-9"
            placeholder="Buscar por número, cliente, obra ou responsável"
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
        </div>
        <Select value={status} onValueChange={setStatus}>
          <SelectTrigger className="sm:w-56">
            <SelectValue placeholder="Status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todos os status</SelectItem>
            {OS_STATUS.map((s) => (
              <SelectItem key={s.value} value={s.value}>
                {s.icon} {s.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {isLoading ? (
        <p className="text-sm text-muted-foreground">Carregando ordens de serviço...</p>
      ) : filtered.length === 0 ? (
        <Card>
          <CardContent className="space-y-2 p-8 text-center">
            <p className="font-medium">Nenhuma ordem de serviço encontrada</p>
            <p className="text-sm text-muted-foreground">
              Abra um orçamento aprovado ou assinado e use o botão “Gerar Ordem de Serviço”.
            </p>
            <Button asChild variant="outline">
              <Link to="/budgets">Ver orçamentos</Link>
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-3">
          {filtered.map((o) => {
            const st = osStatusMeta(o.status);
            const pr = osPriorityMeta(o.priority);
            return (
              <Card key={o.id} className={`border-l-4 ${st.bar} transition-shadow hover:shadow-md`}>
                <CardContent className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
                  <Link to="/service-orders/$id" params={{ id: o.id }} className="min-w-0 flex-1 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono font-bold text-primary">{o.os_number}</span>
                      <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${st.badge}`}>
                        {st.icon} {st.label}
                      </span>
                      <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${pr?.badge}`}>{pr?.label}</span>
                    </div>
                    <p className="truncate font-medium">{o.project?.name || o.budget?.title || "Obra"}</p>
                    <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
                      {o.client?.name && (
                        <span className="flex items-center gap-1">
                          <User className="h-3 w-3" /> {o.client.name}
                        </span>
                      )}
                      {o.location && (
                        <span className="flex items-center gap-1">
                          <MapPin className="h-3 w-3" /> {o.location}
                        </span>
                      )}
                      <span className="flex items-center gap-1">
                        <CalendarDays className="h-3 w-3" /> {dateBR(o.issued_at)}
                      </span>
                      {o.budget && <span>{brl(o.budget.grand_total)}</span>}
                    </div>
                  </Link>
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label={`Excluir ${o.os_number}`}
                    onClick={() => {
                      if (confirm(`Excluir a ordem de serviço ${o.os_number}?`)) deleteOrder.mutate(o.id);
                    }}
                  >
                    <Trash2 className="h-4 w-4 text-destructive" />
                  </Button>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
