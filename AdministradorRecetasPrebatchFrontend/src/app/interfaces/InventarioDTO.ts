export interface InventarioDTO {
  presentationId?: string | null;
  recipeReference?: string | null;
  comentarios?: string | null;

  expFrom?: string | null;
  expTo?: string | null;

  fechaInicio?: string | null;
  fechaFin?: string | null;
}