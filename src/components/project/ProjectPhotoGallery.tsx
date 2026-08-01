import { WorkPhotosSection } from "@/components/photos/WorkPhotosSection";
export type { WorkPhoto as ProjectPhoto } from "@/lib/photo-categories";

interface ProjectPhotoGalleryProps {
  projectId?: string;
  clientId?: string;
  budgetId?: string;
  draftKey?: string;
  roomOptions?: { id: string; name: string }[];
  roomId?: string;
  stepKey?: string;
  title?: string;
  description?: string;
}

/**
 * Thin wrapper kept for backwards compatibility with the survey/checklist/execution
 * screens. All behaviour lives in WorkPhotosSection.
 */
export function ProjectPhotoGallery({
  projectId,
  clientId,
  budgetId,
  draftKey,
  roomOptions,
  roomId,
  stepKey,
  title = "Registro Fotográfico da Obra",
  description = "Anexe fotos de evidência, problemas identificados e o comparativo Antes x Depois.",
}: ProjectPhotoGalleryProps) {
  return (
    <WorkPhotosSection
      projectId={projectId}
      clientId={clientId}
      budgetId={budgetId}
      draftKey={draftKey}
      roomOptions={roomOptions}
      roomId={roomId}
      stepKey={stepKey}
      title={title}
      description={description}
    />
  );
}
