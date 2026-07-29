import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Search } from "lucide-react";
import { brl } from "@/lib/format";

interface MyPricesTabProps {
  query: string;
  onQueryChange: (q: string) => void;
  filteredServices: any[];
  filteredMaterials: any[];
}

export function MyPricesTab({
  query,
  onQueryChange,
  filteredServices,
  filteredMaterials,
}: MyPricesTabProps) {
  return (
    <div className="space-y-3 pt-2">
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input
          placeholder="Buscar em todos os preços de serviços e materiais..."
          value={query}
          onChange={(e) => onQueryChange(e.target.value)}
          className="pl-9"
        />
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {/* Lista de Mão de Obra / Serviços */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base flex items-center justify-between">
              <span>Mão de Obra / Serviços</span>
              <span className="text-xs text-muted-foreground font-normal">
                {filteredServices.length} itens
              </span>
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <div className="divide-y max-h-96 overflow-y-auto">
              {filteredServices.length === 0 ? (
                <p className="p-4 text-xs text-muted-foreground text-center">
                  Nenhum serviço cadastrado.
                </p>
              ) : (
                filteredServices.map((s) => (
                  <div
                    key={s.id}
                    className="p-3 flex justify-between items-center text-xs hover:bg-muted/20"
                  >
                    <div>
                      <div className="font-bold text-foreground">{s.name}</div>
                      <div className="text-[11px] text-muted-foreground">
                        {s.category || "Geral"}
                      </div>
                    </div>
                    <div className="text-right font-mono">
                      <span className="font-bold text-primary text-sm">{brl(s.price)}</span>
                      <span className="text-[10px] text-muted-foreground block">/ {s.unit}</span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </CardContent>
        </Card>

        {/* Lista de Materiais Elétricos */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base flex items-center justify-between">
              <span>Materiais Elétricos</span>
              <span className="text-xs text-muted-foreground font-normal">
                {filteredMaterials.length} itens
              </span>
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <div className="divide-y max-h-96 overflow-y-auto">
              {filteredMaterials.length === 0 ? (
                <p className="p-4 text-xs text-muted-foreground text-center">
                  Nenhum material cadastrado.
                </p>
              ) : (
                filteredMaterials.map((m) => (
                  <div
                    key={m.id}
                    className="p-3 flex justify-between items-center text-xs hover:bg-muted/20"
                  >
                    <div>
                      <div className="font-bold text-foreground">{m.name}</div>
                      <div className="text-[11px] text-muted-foreground">
                        {m.category || "Insumo"}
                      </div>
                    </div>
                    <div className="text-right font-mono">
                      <span className="font-bold text-primary text-sm">{brl(m.price)}</span>
                      <span className="text-[10px] text-muted-foreground block">/ {m.unit}</span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}