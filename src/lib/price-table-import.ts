import * as XLSX from "xlsx";

export type PriceTableKind = "services" | "materials" | "both" | "reference";

export type ColumnMapping = {
  nameCol: string;
  priceCol: string;
  avgPriceCol: string;
  minPriceCol: string;
  maxPriceCol: string;
  categoryCol: string;
  unitCol: string;
};

export type ParsedRow = {
  raw: Record<string, any>;
  name: string;
  category: string;
  unit: string;
  rawPrice: number;
  avgPrice: number | null;
  minPrice: number | null;
  maxPrice: number | null;
  calculatedPrice: number;
  kind: "material" | "service";
  matchedExistingId?: string;
  matchedPrevPrice?: number;
  action: "create" | "update" | "ignore";
};

export type RoundingRule = "none" | "1" | "5" | "10" | "50";

export function applyRounding(value: number, rule: RoundingRule): number {
  if (isNaN(value) || value <= 0) return 0;
  if (rule === "none") return Math.round(value * 100) / 100;

  const step = Number(rule);
  if (isNaN(step) || step <= 0) return Math.round(value * 100) / 100;

  return Math.round(value / step) * step;
}

export function autoDetectColumns(headers: string[]): ColumnMapping {
  const norm = headers.map((h) => ({ original: h, clean: h.toLowerCase().trim() }));

  const find = (...keywords: string[]) => {
    for (const kw of keywords) {
      const found = norm.find((h) => h.clean.includes(kw));
      if (found) return found.original;
    }
    return "";
  };

  return {
    nameCol: find("serviço", "servico", "descri", "item", "produto", "nome", "material"),
    priceCol: find("valor unit", "valor", "preço", "preco", "unitario", "unitário", "valor r$"),
    avgPriceCol: find("médio", "medio", "méd", "med"),
    minPriceCol: find("mínimo", "minimo", "mín", "min"),
    maxPriceCol: find("máximo", "maximo", "máx", "max"),
    categoryCol: find("categoria", "tipo", "grupo", "setor"),
    unitCol: find("unidade", "unid", "un"),
  };
}

export async function parseSpreadsheetFile(file: File): Promise<{ headers: string[]; rows: Record<string, any>[] }> {
  const data = await file.arrayBuffer();
  const workbook = XLSX.read(data, { type: "array" });
  const firstSheetName = workbook.SheetNames[0];
  const sheet = workbook.Sheets[firstSheetName];

  const rows = XLSX.utils.sheet_to_json<Record<string, any>>(sheet, { defval: "" });
  if (rows.length === 0) return { headers: [], rows: [] };

  const headers = Object.keys(rows[0]);
  return { headers, rows };
}

export function processRowsWithMapping(
  rawRows: Record<string, any>[],
  mapping: ColumnMapping,
  tableKind: PriceTableKind,
  roundingRule: RoundingRule,
  existingMaterials: any[],
  existingServices: any[]
): ParsedRow[] {
  return rawRows
    .map((row): ParsedRow | null => {
      const name = String(row[mapping.nameCol] || "").trim();
      if (!name) return null;

      const parseNum = (colName: string) => {
        if (!colName || !row[colName]) return null;
        const val = String(row[colName])
          .replace("R$", "")
          .replace(/\./g, "")
          .replace(",", ".")
          .trim();
        const n = parseFloat(val);
        return isNaN(n) ? null : n;
      };

      const rawPrice = parseNum(mapping.priceCol) || 0;
      const avgPrice = parseNum(mapping.avgPriceCol);
      const minPrice = parseNum(mapping.minPriceCol);
      const maxPrice = parseNum(mapping.maxPriceCol);
      const category = String(row[mapping.categoryCol] || "").trim() || "Geral";
      const unit = String(row[mapping.unitCol] || "").trim() || "un";

      const basePrice = avgPrice !== null && avgPrice > 0 ? avgPrice : rawPrice;
      const calculatedPrice = applyRounding(basePrice, roundingRule);

      let kind: "material" | "service" = "service";
      if (tableKind === "materials") kind = "material";
      else if (tableKind === "services") kind = "service";
      else {
        const lowerCat = category.toLowerCase();
        const lowerName = name.toLowerCase();
        if (
          lowerCat.includes("mat") ||
          lowerCat.includes("cabo") ||
          lowerCat.includes("fio") ||
          lowerName.includes("cabo") ||
          lowerName.includes("tomada") ||
          lowerName.includes("caixa")
        ) {
          kind = "material";
        } else {
          kind = "service";
        }
      }

      const targetCatalog = kind === "material" ? existingMaterials : existingServices;
      const matched = targetCatalog.find(
        (x) => x.name.toLowerCase().trim() === name.toLowerCase()
      );

      const action: "create" | "update" | "ignore" = matched ? "update" : "create";

      return {
        raw: row,
        name,
        category,
        unit,
        rawPrice,
        avgPrice,
        minPrice,
        maxPrice,
        calculatedPrice,
        kind,
        matchedExistingId: matched?.id,
        matchedPrevPrice: matched ? Number(matched.price) : undefined,
        action,
      };
    })
    .filter((r): r is ParsedRow => r !== null);
}
