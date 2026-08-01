import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  fetchNotifications,
  NOTIFICATION_META,
  BUDGET_STATUS_LABELS,
  eventCategory,
  isAwaitingAnswer,
  type NotificationFilter,
} from "@/lib/notifications";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Bell, RefreshCw } from "lucide-react";

export const Route = createFileRoute("/_authenticated/notifications")({
  head: () => ({
    meta: [
      { title: "Notificações — Ajuda Eletricista Pro" },
      {
        name: "description",
        content:
          "Histórico de visualizações, aprovações e recusas dos orçamentos enviados aos clientes.",
      },
      { property: "og:title", content: "Notificações — Ajuda Eletricista Pro" },
      {
        property: "og:description",
        content: "Acompanhe as interações dos clientes com seus orçamentos.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: NotificationsPage,
});

const TABS: { key: NotificationFilter; label: string }[] = [
  { key: "todos", label: "Todos" },
  { key: "aprovados", label: "Aprovados" },
  { key: "assinados", label: "Assinados" },
  { key: "alteracoes", label: "Alterações" },
  { key: "reprovados", label: "Reprovados" },
  { key: "visualizados", label: "Visualizados" },
  { key: "pendentes", label: "Pendentes" },
];

function statusVariant(status: string): "default" | "secondary" | "destructive" | "outline" {
  if (status === "aprovado" || status === "finalizado") return "default";
  if (status === "recusado" || status === "cancelado") return "destructive";
  if (status === "enviado" || status === "visualizado") return "secondary";
  return "outline";
}

function NotificationsPage() {
  const q = useQuery({ queryKey: ["notifications"], queryFn: fetchNotifications });
  const [tab, setTab] = useState<NotificationFilter>("todos");
  const [client, setClient] = useState("all");
  const [project, setProject] = useState("all");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");

  const all = q.data ?? [];

  const clients = useMemo(
    () => Array.from(new Set(all.map((e) => e.clientName))).sort(),
    [all]
  );
  const projects = useMemo(
    () => Array.from(new Set(all.map((e) => e.projectName))).sort(),
    [all]
  );

  const list = useMemo(() => {
    return all.filter((e) => {
      if (tab !== "todos") {
        if (tab === "pendentes") {
          if (!isAwaitingAnswer(e)) return false;
        } else if (eventCategory(e) !== tab) return false;
      }
      if (client !== "all" && e.clientName !== client) return false;
      if (project !== "all" && e.projectName !== project) return false;
      const t = new Date(e.createdAt).getTime();
      if (from && t < new Date(`${from}T00:00:00`).getTime()) return false;
      if (to && t > new Date(`${to}T23:59:59`).getTime()) return false;
      return true;
    });
  }, [all, tab, client, project, from, to]);

  const counts = useMemo(
    () => ({
      todos: all.length,
      aprovados: all.filter((e) => eventCategory(e) === "aprovados").length,
      assinados: all.filter((e) => eventCategory(e) === "assinados").length,
      alteracoes: all.filter((e) => eventCategory(e) === "alteracoes").length,
      reprovados: all.filter((e) => eventCategory(e) === "reprovados").length,
      visualizados: all.filter((e) => eventCategory(e) === "visualizados").length,
      pendentes: all.filter((e) => isAwaitingAnswer(e)).length,
    }),
    [all]
  );

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Bell className="h-5 w-5 text-primary" />
          <h1 className="text-xl font-bold">Notificações</h1>
        </div>
        <Button variant="outline" size="sm" onClick={() => q.refetch()} disabled={q.isFetching}>
          <RefreshCw className={`h-4 w-4 mr-1.5 ${q.isFetching ? "animate-spin" : ""}`} />
          Atualizar
        </Button>
      </div>
      <p className="text-sm text-muted-foreground -mt-2">
        Histórico permanente das interações dos clientes com os orçamentos enviados.
      </p>

      <div className="flex flex-wrap gap-2">
        {TABS.map((t) => (
          <Button
            key={t.key}
            size="sm"
            variant={tab === t.key ? "default" : "outline"}
            onClick={() => setTab(t.key)}
          >
            {t.label}
            <span className="ml-1.5 text-xs opacity-70">{counts[t.key]}</span>
          </Button>
        ))}
      </div>

      <Card>
        <CardContent className="p-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label className="text-xs text-muted-foreground">Cliente</label>
            <select
              className="w-full h-9 rounded-md border border-input bg-background px-2 text-sm"
              value={client}
              onChange={(e) => setClient(e.target.value)}
            >
              <option value="all">Todos os clientes</option>
              {clients.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="text-xs text-muted-foreground">Projeto</label>
            <select
              className="w-full h-9 rounded-md border border-input bg-background px-2 text-sm"
              value={project}
              onChange={(e) => setProject(e.target.value)}
            >
              <option value="all">Todos os projetos</option>
              {projects.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="text-xs text-muted-foreground">De</label>
            <Input type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
          </div>
          <div>
            <label className="text-xs text-muted-foreground">Até</label>
            <Input type="date" value={to} onChange={(e) => setTo(e.target.value)} />
          </div>
        </CardContent>
      </Card>

      {q.isLoading ? (
        <p className="text-sm text-muted-foreground">Carregando notificações…</p>
      ) : list.length === 0 ? (
        <Card>
          <CardContent className="p-8 text-center text-sm text-muted-foreground">
            Nenhuma notificação encontrada com os filtros atuais.
          </CardContent>
        </Card>
      ) : (
        <ul className="space-y-2">
          {list.map((e) => {
            const meta = NOTIFICATION_META[e.eventType] ?? {
              icon: "🔔",
              label: e.eventType,
            };
            return (
              <li key={e.id}>
                <Card>
                  <CardContent className="p-4 space-y-1.5">
                    <div className="flex items-start justify-between gap-3">
                      <div className="font-medium text-sm">
                        <span className="mr-1.5">{meta.icon}</span>
                        {meta.label}
                      </div>
                      <div className="text-xs text-muted-foreground shrink-0">
                        {new Date(e.createdAt).toLocaleString("pt-BR")}
                      </div>
                    </div>
                    <div className="text-sm">
                      <span className="text-muted-foreground">Cliente: </span>
                      {e.clientName}
                    </div>
                    <div className="text-sm">
                      <span className="text-muted-foreground">Projeto: </span>
                      {e.projectName}
                    </div>
                    {e.note && (
                      <div className="text-sm italic bg-muted/50 rounded-md px-3 py-2">
                        “{e.note}”
                      </div>
                    )}
                    <div className="flex items-center justify-between gap-2 pt-1">
                      <Badge variant={statusVariant(e.budgetStatus)}>
                        {BUDGET_STATUS_LABELS[e.budgetStatus] ?? e.budgetStatus}
                        {isAwaitingAnswer(e) ? " • aguardando resposta" : ""}
                      </Badge>
                      <Button asChild size="sm" variant="ghost">
                        <Link to="/budgets/$id" params={{ id: e.budgetId }}>
                          Ver orçamento
                        </Link>
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
