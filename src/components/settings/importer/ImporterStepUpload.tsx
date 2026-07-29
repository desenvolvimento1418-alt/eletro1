import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Upload, FileSpreadsheet } from "lucide-react";

interface ImporterStepUploadProps {
  onFileChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onCancel: () => void;
}

export function ImporterStepUpload({ onFileChange, onCancel }: ImporterStepUploadProps) {
  return (
    <Card className="border-dashed border-2">
      <CardHeader>
        <CardTitle className="text-base flex items-center gap-2">
          <FileSpreadsheet className="h-5 w-5 text-primary" /> Selecione a Planilha de Preços
        </CardTitle>
        <CardDescription>
          Aceita arquivos de tabela no formato <b>.xlsx</b>, <b>.xls</b> ou <b>.csv</b>
        </CardDescription>
      </CardHeader>
      <CardContent className="p-8 text-center space-y-4">
        <div className="max-w-md mx-auto flex flex-col items-center justify-center border-2 border-dashed border-muted-foreground/30 rounded-xl p-8 hover:bg-muted/30 transition cursor-pointer relative">
          <Upload className="h-10 w-10 text-primary mb-2" />
          <p className="font-semibold text-sm">Clique para buscar ou arraste o arquivo aqui</p>
          <p className="text-xs text-muted-foreground mt-1">.XLSX, .XLS ou .CSV de qualquer layout de colunas</p>
          <input
            type="file"
            accept=".xlsx,.xls,.csv"
            onChange={onFileChange}
            className="absolute inset-0 opacity-0 cursor-pointer"
          />
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <Button variant="outline" onClick={onCancel}>Cancelar</Button>
        </div>
      </CardContent>
    </Card>
  );
}