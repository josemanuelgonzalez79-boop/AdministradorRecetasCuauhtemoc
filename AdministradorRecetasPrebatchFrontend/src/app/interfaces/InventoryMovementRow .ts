export interface InventoryMovementRow {
  presentation_id: string;
  presentation_batch: number;
  presentation_expiration: string;
  presentation_serial: number;
  comments: string;
  update_time: string; 

  presentation_name?: string;
  recipe_reference?: string;
  units?: number;

  c01_id?: string;
  c02_id?: string;
  c03_id?: string;
  c04_id?: string;
  c05_id?: string;
}