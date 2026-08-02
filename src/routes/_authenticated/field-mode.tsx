import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Zap,
  Camera,
  FileText,
  ChevronRight,
  ArrowLeft,
  CalendarDays,
  PlayCircle,
  Users,
  Search,
  Phone,
  MessageCircle,
  Clock,
  MapPin,
} from "lucide-react";
import { brl, dateBR, STATUS_LABELS } from "@/lib/format";
import { FieldSurveyWizard } from "@/components/field/FieldSurveyWizard";
import { WorkPhotosSection } from "@/components/photos/WorkPhotosSection";
import { useWorkSchedules } from "@/hooks/useWorkSchedules";
import { todayISO, workStatusMeta, timeRange } from "@/lib/work-schedule";
import { statusMeta } from "@/lib/budget-lifecycle";

export const Route = createFileRoute("/_authenticated/field-mode")({
  head: () => ({
    meta: [
      { title: "Modo Campo — Ajuda Eletricista Pro" },
      {
        name: "description",
        content:
          "Modo Campo: levantamento rápido, agenda do dia, fotos da obra, clientes e orçamentos na palma da mão.",
      },
      { property: "og:title", content: "Modo Campo — Ajuda Eletricista Pro" },
      {
        property: "og:description",
        content: "Fluxo ultra-rápido de visita técnica: levantamento, fotos, clientes e orçamentos pelo celular.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: FieldModePage,
});

type Screen = "home" | "survey" | "today" | "continue" | "photos" | "clients" | "budgets";

const SCREEN_TITLES: Record<Screen, string> = {
  home: "Modo Campo",
  survey: "Novo Levantamento",
  today: "Agenda de Hoje",
  continue: "Continuar Obra",
  photos: "Fotos",
  clients: "Clientes",
  budgets: "Orçamentos",
};

function FieldModePage() {
  const [screen, setScreen] = useState<Screen>("home");

  return (
    <div className="w-full max-w-xl mx-auto overflow-x-hidden pb-24">
      {/* App-like top bar */}
      <div className="sticky top-0 z-20 -mx-3 sm:mx-0 mb-4 bg-background/95 backdrop-blur px-3 py-3 border-b sm:rounded-2xl sm:border">
        <div className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-2">
          {screen === "home" ? (
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-2xl bg-primary/10">
              <Zap className="h-5 w-5 text-amber-500 fill-amber-500" />
            </span>
          ) : (
            <Button
              variant="secondary"
              size="icon"
              className="h-10 w-10 shrink-0 rounded-2xl"
              onClick={() => setScreen("home")}
              aria-label="Voltar"
            >
              <ArrowLeft className="h-5 w-5" />
            </Button>
          )}
          <div className="min-w-0">
            <h1 className="truncate text-lg font-black tracking-tight">{SCREEN_TITLES[screen]}</h1>
            <p className="truncate text-[11px] text-muted-foreground">
              {screen === "home" ? "Tudo que você precisa na obra" : "Modo Campo"}
            </p>
          </div>
        </div>
      </div>

      {screen === "home" && <FieldHome go={setScreen} />}
      {screen === "survey" && <FieldSurveyWizard initialStep={1} />}
      {screen === "today" && <TodayScreen />}
      {screen === "continue" && <ContinueScreen />}
      {screen === "photos" && (
        <WorkPhotosSection
          showAll
          allowUpload
          title="Fotos da Obra"
          description="Registre e consulte fotos das visitas."
        />
      )}
      {screen === "clients" && <ClientsScreen />}
      {screen === "budgets" && <BudgetsScreen />}
    </div>
  );
}

/* ---------------- Home ---------------- */

function FieldHome({ go }: { go: (s: Screen) => void }) {
  const { list } = useWorkSchedules();
  const today = todayISO();
  const todayCount = list.filter((w) => w.scheduled_date === today).length;
  const runningCount = list.filter((w) => w.status === "em_andamento").length;

  return (
    <div className="space-y-4">
      <button
        type="button"
        onClick={() => go("survey")}
        className="flex w-full items-center gap-4 rounded-3xl bg-gradient-to-br from-primary to-primary/70 p-5 text-left text-primary-foreground shadow-lg shadow-primary/25 active:scale-[0.99] transition min-h-[88px]"
      >
        <span className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-background/20">
          <Zap className="h-7 w-7 fill-current" />
        </span>
        <span className="min-w-0">
          <span className="block text-lg font-black leading-tight">Novo Levantamento</span>
          <span className="block truncate text-xs opacity-90">Comece a visita agora</span>
        </span>
      </button>

      <div className="grid grid-cols-2 gap-3">
        <BigTile
          icon={<CalendarDays className="h-7 w-7 text-primary" />}
          label="Agenda de Hoje"
          badge={todayCount ? String(todayCount) : undefined}
          onClick={() => go("today")}
        />
        <BigTile
          icon={<PlayCircle className="h-7 w-7 text-warning" />}
          label="Continuar Obra"
          badge={runningCount ? String(runningCount) : undefined}
          onClick={() => go("continue")}
        />
        <BigTile icon={<Camera className="h-7 w-7 text-primary" />} label="Fotos" onClick={() => go("photos")} />
        <BigTile icon={<Users className="h-7 w-7 text-success" />} label="Clientes" onClick={() => go("clients")} />
        <div className="col-span-2">
          <BigTile
            icon={<FileText className="h-7 w-7 text-amber-600" />}
            label="Orçamentos"
            onClick={() => go("budgets")}
            wide
          />
        </div>
      </div>
    </div>
  );
}

function BigTile({
  icon,
  label,
  badge,
  onClick,
  wide,
}: {
  icon: React.ReactNode;
  label: string;
  badge?: string;
  onClick: () => void;
  wide?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`relative w-full rounded-3xl border-2 bg-card p-4 shadow-xs transition active:scale-[0.98] hover:border-primary ${
        wide ? "flex items-center gap-3 min-h-[76px]" : "flex flex-col items-center justify-center gap-2 min-h-[110px]"
      }`}
    >
      <span className="shrink-0">{icon}</span>
      <span className="min-w-0 truncate text-sm font-extrabold">{label}</span>
      {badge && (
        <span className="absolute right-3 top-3 rounded-full bg-primary px-2 py-0.5 text-[10px] font-black text-primary-foreground">
          {badge}
        </span>
      )}
    </button>
  );
}

/* ---------------- Agenda de hoje ---------------- */

function TodayScreen() {
  const navigate = useNavigate();
  const { list, isLoading } = useWorkSchedules();
  const today = todayISO();
  const works = useMemo(
    () =>
      list
        .filter((w) => w.scheduled_date === today)
        .sort((a, b) => (a.start_time ?? "").localeCompare(b.start_time ?? "")),
    [list, today]
  );

  if (isLoading) return <Loading />;
  if (!works.length) return <Empty text="Nenhuma obra agendada para hoje." />;

  return (
    <div className="space-y-3">
      {works.map((w) => {
        const meta = workStatusMeta(w.status);
        return (
          <Card
            key={w.id}
            onClick={() => w.project_id && navigate({ to: "/work-hub/$id", params: { id: w.project_id }, search: { kind: "project" as const } })}
            className="cursor-pointer rounded-2xl active:scale-[0.99] transition"
          >
            <CardContent className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 p-4">
              <div className="min-w-0">
                <div className="truncate text-base font-bold">{w.client?.name || w.title}</div>
                <div className="mt-1 flex items-center gap-2 text-xs text-muted-foreground">
                  <Clock className="h-3.5 w-3.5 shrink-0" />
                  <span className="truncate">{timeRange(w.start_time, w.end_time) || "Sem horário"}</span>
                </div>
                {w.address && (
                  <div className="mt-0.5 flex items-center gap-2 text-xs text-muted-foreground">
                    <MapPin className="h-3.5 w-3.5 shrink-0" />
                    <span className="truncate">{w.address}</span>
                  </div>
                )}
              </div>
              <span className={`shrink-0 rounded-full px-2.5 py-1 text-[10px] font-black ${meta.badge}`}>
                {meta.label}
              </span>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}

/* ---------------- Continuar obra ---------------- */

function ContinueScreen() {
  const navigate = useNavigate();
  const projects = useQuery({
    queryKey: ["field-continue-projects"],
    queryFn: async () => {
      const { data } = await supabase
        .from("projects")
        .select("id,name,status,created_at, clients(name)")
        .order("created_at", { ascending: false })
        .limit(20);
      return data ?? [];
    },
  });

  if (projects.isLoading) return <Loading />;
  const list = (projects.data ?? []) as any[];
  if (!list.length) return <Empty text="Nenhuma obra encontrada." />;

  return (
    <div className="space-y-3">
      {list.map((p) => (
        <Card
          key={p.id}
          onClick={() => navigate({ to: "/work-hub/$id", params: { id: p.id }, search: { kind: "project" as const } })}
          className="cursor-pointer rounded-2xl active:scale-[0.99] transition"
        >
          <CardContent className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 p-4">
            <div className="min-w-0">
              <div className="truncate text-base font-bold">{p.name}</div>
              <div className="truncate text-xs text-muted-foreground">
                {p.clients?.name || "Sem cliente"} · {dateBR(p.created_at)}
              </div>
            </div>
            <div className="flex shrink-0 items-center gap-1">
              <span className="rounded-full bg-secondary px-2.5 py-1 text-[10px] font-black">
                {STATUS_LABELS[p.status] ?? p.status}
              </span>
              <ChevronRight className="h-4 w-4 text-muted-foreground" />
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}

/* ---------------- Clientes ---------------- */

function ClientsScreen() {
  const [q, setQ] = useState("");
  const clients = useQuery({
    queryKey: ["field-clients"],
    queryFn: async () => {
      const { data } = await supabase
        .from("clients")
        .select("id,name,phone,whatsapp,address,city")
        .order("name");
      return data ?? [];
    },
  });

  const list = (clients.data ?? []).filter((c: any) => {
    const query = q.trim().toLowerCase();
    if (!query) return true;
    return `${c.name} ${c.phone ?? ""} ${c.whatsapp ?? ""} ${c.address ?? ""} ${c.city ?? ""}`
      .toLowerCase()
      .includes(query);
  });

  return (
    <div className="space-y-3">
      <div className="relative">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Buscar cliente"
          className="h-12 rounded-2xl pl-9 text-base"
        />
      </div>

      {clients.isLoading ? (
        <Loading />
      ) : !list.length ? (
        <Empty text="Nenhum cliente encontrado." />
      ) : (
        list.map((c: any) => {
          const num = (c.whatsapp || c.phone || "").replace(/\D/g, "");
          return (
            <Card key={c.id} className="rounded-2xl">
              <CardContent className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 p-4">
                <div className="min-w-0">
                  <div className="truncate text-base font-bold">{c.name}</div>
                  <div className="truncate text-xs text-muted-foreground">
                    {c.phone || c.whatsapp || "Sem telefone"}
                  </div>
                  {c.address && <div className="truncate text-xs text-muted-foreground">{c.address}</div>}
                </div>
                <div className="flex shrink-0 gap-2">
                  {num && (
                    <>
                      <Button asChild size="icon" variant="secondary" className="h-11 w-11 rounded-2xl">
                        <a href={`tel:${num}`} aria-label="Ligar">
                          <Phone className="h-5 w-5" />
                        </a>
                      </Button>
                      <Button asChild size="icon" variant="secondary" className="h-11 w-11 rounded-2xl">
                        <a
                          href={`https://wa.me/55${num}`}
                          target="_blank"
                          rel="noreferrer"
                          aria-label="WhatsApp"
                        >
                          <MessageCircle className="h-5 w-5" />
                        </a>
                      </Button>
                    </>
                  )}
                </div>
              </CardContent>
            </Card>
          );
        })
      )}
    </div>
  );
}

/* ---------------- Orçamentos ---------------- */

function BudgetsScreen() {
  const navigate = useNavigate();
  const budgets = useQuery({
    queryKey: ["field-budgets"],
    queryFn: async () => {
      const { data } = await supabase
        .from("budgets")
        .select("id,title,status,grand_total,created_at, clients(name)")
        .order("created_at", { ascending: false })
        .limit(30);
      return data ?? [];
    },
  });

  if (budgets.isLoading) return <Loading />;
  const list = (budgets.data ?? []) as any[];
  if (!list.length) return <Empty text="Nenhum orçamento criado." />;

  return (
    <div className="space-y-3">
      {list.map((b) => {
        const meta = statusMeta(b.status);
        return (
          <Card
            key={b.id}
            onClick={() => navigate({ to: "/budgets/$id", params: { id: b.id } })}
            className="cursor-pointer rounded-2xl active:scale-[0.99] transition"
          >
            <CardContent className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 p-4">
              <div className="min-w-0">
                <div className="truncate text-base font-bold">{b.title}</div>
                <div className="truncate text-xs text-muted-foreground">
                  {b.clients?.name || "Sem cliente"} · {dateBR(b.created_at)}
                </div>
              </div>
              <div className="shrink-0 text-right">
                <div className="text-sm font-black">{brl(b.grand_total)}</div>
                <div className="text-[10px] font-bold text-muted-foreground">
                  {meta?.label ?? STATUS_LABELS[b.status] ?? b.status}
                </div>
              </div>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}

/* ---------------- helpers ---------------- */

function Loading() {
  return <div className="py-10 text-center text-sm text-muted-foreground">Carregando…</div>;
}

function Empty({ text }: { text: string }) {
  return (
    <Card className="rounded-2xl">
      <CardContent className="p-8 text-center text-sm text-muted-foreground">{text}</CardContent>
    </Card>
  );
}
