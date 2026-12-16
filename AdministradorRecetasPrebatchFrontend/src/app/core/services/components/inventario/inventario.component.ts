import { Component, EventEmitter, Input, Output, OnChanges, SimpleChanges, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { InventoryMovementRow } from '../../../../interfaces/InventoryMovementRow ';
import { InventarioDTO } from '../../../../interfaces/InventarioDTO';
import { ReporteService } from '../procesos.service';

import { Subject, takeUntil, finalize } from 'rxjs';

// PrimeNG
import { DialogModule } from 'primeng/dialog';
import { TableModule, TableLazyLoadEvent } from 'primeng/table';
import { CalendarModule } from 'primeng/calendar';
import { DropdownModule } from 'primeng/dropdown';
import { InputTextModule } from 'primeng/inputtext';
import { ButtonModule } from 'primeng/button';

@Component({
  selector: 'app-inventario',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    DialogModule,
    TableModule,
    CalendarModule,
    DropdownModule,
    InputTextModule,
    ButtonModule,
  ],
  templateUrl: './inventario.component.html',
  styleUrls: ['./inventario.component.scss'],
})
export class InventarioComponent implements OnChanges, OnDestroy {
  @Input() visible = false;
  @Output() visibleChange = new EventEmitter<boolean>();
  @Output() cerrarModal = new EventEmitter<void>();

  @Input() rows: InventoryMovementRow[] = [];

  filteredRows: InventoryMovementRow[] = [];

  entradaSalidaOptions = [
    { label: 'Entrada de almacen', value: 'Entrada de almacen' },
    { label: 'Salida por consumo', value: 'Salida por consumo' },
  ];

  loading = false;
  exporting = false;
  totalRecords = 0;

  private destroy$ = new Subject<void>();

  private appliedFilters: InventarioDTO = {};
  private lastLazyState: { first: number; rows: number; sortField?: string; sortOrder?: number } = { first: 0, rows: 15 };

  readonly form = this.fb.group({
    presentationId: [''],
    recipeReference: [''],
    comments: [''],
    expFrom: [null as Date | null],
    expTo: [null as Date | null],
  });

  constructor(
    private fb: FormBuilder,
    private reporteService: ReporteService
  ) {}

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['visible']?.currentValue === true) {
      this.appliedFilters = this.buildPayload();
      this.loadLazy({ first: 0, rows: this.lastLazyState.rows || 15 });
    } else if (changes['rows']) {
      this.filteredRows = this.rows ?? [];
      this.totalRecords = this.filteredRows.length;
    }
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  onHideDialog() {
    this.visible = false;
    this.visibleChange.emit(false);
    this.cerrarModal.emit();
  }

  consultar() {
    this.appliedFilters = this.buildPayload();
    this.loadLazy({ ...this.lastLazyState, first: 0 });
  }

  clearFilters() {
    this.form.reset({
      presentationId: '',
      recipeReference: '',
      comments: '',
      expFrom: null,
      expTo: null,
    });

    this.appliedFilters = this.buildPayload();
    this.loadLazy({ first: 0, rows: this.lastLazyState.rows ?? 15 });
  }

  //PAGINADOR
  loadLazy(event: TableLazyLoadEvent | { first: number; rows: number; sortField?: string; sortOrder?: number }) {
    const first = (event as any).first ?? 0;
    const rows = (event as any).rows ?? 15;

    const sortField = (event as any).sortField ?? this.lastLazyState.sortField;
    const sortOrder = (event as any).sortOrder ?? this.lastLazyState.sortOrder;

    if (
      this.loading &&
      first === this.lastLazyState.first &&
      rows === this.lastLazyState.rows &&
      sortField === this.lastLazyState.sortField &&
      sortOrder === this.lastLazyState.sortOrder
    ) {
      return;
    }


    this.lastLazyState = { first, rows, sortField, sortOrder };

    const payload: any = {
      ...this.appliedFilters,
      offset: first,
      limit: rows,
      sortField: sortField ?? 'update_time',
      sortOrder: sortOrder ?? -1,
    };

    this.loading = true;

    this.reporteService
      .cargaInventario(payload)
      .pipe(
        takeUntil(this.destroy$),
        finalize(() => {
          this.loading = false;
        })
      )
      .subscribe({
        next: (res: any) => {
          const data: any = res?.data;
          const list: InventoryMovementRow[] = Array.isArray(data) ? data : (data?.rows ?? []);
          const total: number = typeof data?.total === 'number' ? data.total : list.length;

          this.rows = list;
          this.filteredRows = list;
          this.totalRecords = total;
        },
        error: () => {
          this.rows = [];
          this.filteredRows = [];
          this.totalRecords = 0;
        },
      });
  }

  //GENERAR XLSX
  generarReporte() {
    if (this.exporting) {
      return;
    }

    const sortField = this.lastLazyState.sortField ?? 'update_time';
    const sortOrder = this.lastLazyState.sortOrder ?? -1;

    // IMPORTANTE: usamos exactamente el mismo offset/limit que la tabla
    const payload: any = {
      ...this.appliedFilters,
      offset: this.lastLazyState.first ?? 0,
      limit: this.lastLazyState.rows ?? 15,
      sortField,
      sortOrder,
    };

    this.exporting = true;

    this.reporteService
      .exportarInventarioXlsx(payload)
      .pipe(
        takeUntil(this.destroy$),
        finalize(() => (this.exporting = false))
      )
      .subscribe({
        next: (blob: Blob) => {
          this.descargarBlob(blob, 'inventario.xlsx');
        },
        error: (err) => {
          console.error('Error al generar XLSX', err);
        },
      });
  }


  private descargarBlob(blob: Blob, fileName: string) {
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName;
    a.click();
    window.URL.revokeObjectURL(url);
  }

  formatExpiration(exp: string | null | undefined): string {
    const d = this.parseExpirationYYMMDD(exp);
    if (!d) return exp ?? '-';
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const dd = String(d.getDate()).padStart(2, '0');
    return `${yyyy}-${mm}-${dd}`;
  }

  private parseExpirationYYMMDD(exp?: string | null): Date | null {
    const s = (exp ?? '').trim();
    if (!/^\d{6}$/.test(s)) return null;
    const yy = Number(s.slice(0, 2));
    const mm = Number(s.slice(2, 4));
    const dd = Number(s.slice(4, 6));
    const year = 2000 + yy;
    const d = new Date(year, mm - 1, dd);
    if (d.getFullYear() !== year || d.getMonth() !== mm - 1 || d.getDate() !== dd) return null;
    return d;
  }

  private toPgDate(d: Date): string {
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const dd = String(d.getDate()).padStart(2, '0');
    return `${yyyy}-${mm}-${dd}`;
  }

  buildPayload(): InventarioDTO {
    const f = this.form.getRawValue();

    return {
      presentationId: (f.presentationId ?? '').trim() || null,
      recipeReference: (f.recipeReference ?? '').trim() || null,
      comentarios: (f.comments ?? '').trim() || null,

      expFrom: f.expFrom ? this.toPgDate(f.expFrom) : null,
      expTo: f.expTo ? this.toPgDate(f.expTo) : null,

      fechaInicio: null as any,
      fechaFin: null as any,
    };
  }
}
