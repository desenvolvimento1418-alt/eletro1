import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";
import { Zap } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Ajuda Eletricista Pro — Orçamentos e Projetos Elétricos" },
      {
        name: "description",
        content:
          "Levantamento em campo, dimensionamento de circuitos, materiais e orçamento profissional para eletricistas.",
      },
      { property: "og:title", content: "Ajuda Eletricista Pro" },
      {
        property: "og:description",
        content:
          "Levantamento em campo, dimensionamento de circuitos, materiais e orçamento profissional para eletricistas.",
      },
    ],
  }),
  component: Index,
});

function Index() {
  const navigate = useNavigate();

  useEffect(() => {
    let active = true;
    supabase.auth
      .getSession()
      .then(({ data }) => {
        if (!active) return;
        navigate({ to: data?.session ? "/mode-select" : "/auth", replace: true });
      })
      .catch(() => {
        if (active) navigate({ to: "/auth", replace: true });
      });
    return () => {
      active = false;
    };
  }, [navigate]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-background">
      <div className="flex animate-pulse items-center gap-3 text-primary">
        <Zap className="h-8 w-8 fill-accent text-accent" />
        <span className="text-lg font-semibold">Ajuda Eletricista Pro</span>
      </div>
    </div>
  );
}
