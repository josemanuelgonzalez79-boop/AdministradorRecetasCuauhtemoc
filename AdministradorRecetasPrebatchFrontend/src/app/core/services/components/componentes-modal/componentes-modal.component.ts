import { Component, EventEmitter, Output, HostListener, ViewChild, OnInit, OnDestroy, inject } from '@angular/core';
import { NgForm, FormsModule } from '@angular/forms';
import { CommonModule, DatePipe } from '@angular/common';
import { Componentes, ComponentsService } from '../../components.service';
import { DropdownModule } from 'primeng/dropdown';
import { ConfirmationService, MessageService } from 'primeng/api';
import { ConfirmDialogModule } from 'primeng/confirmdialog';
import { ToastModule } from 'primeng/toast';
import { DialogModule } from 'primeng/dialog';
import { InputTextModule } from 'primeng/inputtext';
import { ButtonModule } from 'primeng/button';
import { GuardaComponente } from '../../../../interfaces/GuardaComponente';
import { Observable } from 'rxjs';
import { concatMap, finalize } from 'rxjs/operators';
import { ApiResponseDTO } from '../../../../interfaces/ApiResponse';
import { AuthService } from '../../auth.service';

type Origen = 'tanque' | 'tanque02' | 'tanque03' | 'bayoneta' | 'tub' | '';

@Component({
  selector: 'app-componentes-modal',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    DropdownModule,
    ToastModule,
    ConfirmDialogModule,
    DialogModule,
    InputTextModule,
    ButtonModule
  ],
  templateUrl: './componentes-modal.component.html',
  styleUrls: ['./componentes-modal.component.scss'],
  providers: [DatePipe, ConfirmationService]
})
export class ComponentesModalComponent implements OnInit, OnDestroy {
  @Output() cerrarModal = new EventEmitter<void>();
  @ViewChild('componenteForm') componenteForm!: NgForm;

  private recetasService = inject(ComponentsService);
  private toast = inject(MessageService);

  constructor(
    private datePipe: DatePipe,
    private confirmationService: ConfirmationService,
    private messageService: MessageService,
    private auth: AuthService
  ) {}

  public componentes: { label: string; value: string }[] = [];

  public mass: number = 0;
  public water: number = 0;
  public temp: number = 0;
  public type: number = 0;
  public version: number = 0;

  public agitacionHora: number = 0;
  public agitacionMinuto: number = 0;
  public agitacionSegundo: number = 0;

  public tipo: number = 0;

  public comments: string = '';
  public componenteSeleccionado: string = '';
  public id: string = '';
  public name: string = '';
  public recipeReference: string = '';
  public agitacionDuracion: string = '';
  public updateTimeFormateado: string = '';
  public comentarios: string = '';

  public origen: Origen = '';

  public idNuevoComponente: string = '';
  public nombreNuevoComponente: string = '';
  public referenciaNuevoComponente: string = '';
  public tipoNuevoComponente: string = '';
  public idValidaNoObsoleto: string = '';
  public idValidaObsoleto: string = '';

  public obsolete: boolean = false;
  public hard: boolean = false;
  public circulate: boolean = false;
  public noInventoryValidation: boolean = false;
  public liquidsTank: boolean = false;
  public directWaterLoad: boolean = false;

  public banderaUltimoCambio: boolean = false;
  public banderaIdentificador: boolean = false;
  public banderaNombre: boolean = false;
  public banderaTipo: boolean = false;
  public banderaRecircular: boolean = false;
  public banderaDisolucionDificil: boolean = false;
  public banderaMasa: boolean = false;
  public banderaAgua: boolean = false;
  public banderaAutomatica: boolean = false;
  public banderaHora: boolean = false;
  public banderaMinuto: boolean = false;
  public banderaSegundo: boolean = false;
  public banderaComentarios: boolean = false;
  public banderaGuardar: boolean = false;
  public banderaEliminar: boolean = false;
  public banderaReferencia: boolean = false;
  public banderaCargaDirecta: boolean = false;

  public banderaTanque: boolean = false;
  public banderaTanque02: boolean = false;
  public banderaTanque03: boolean = false;
  public banderaBayoneta: boolean = false;
  public banderaTub: boolean = false;

  public banderaInventario: boolean = false;

  public recircular: boolean = false;
  public dificilDisolucion: boolean = false;

  public tanque: boolean = false;
  public tanque02: boolean = false;
  public tanque03: boolean = false;
  public bayoneta: boolean = false;
  public tub: boolean = false;

  public agitacionAutomatica: boolean = false;
  public cargaDirecta: boolean = false;
  public inventario: boolean = false;

  public banderaMostrarDialogo: boolean = false;
  public isSaving: boolean = false;
  public soloLectura: boolean = false;

  private readonly TANK_ORIGINS = new Set<Origen>(['tanque', 'tanque02', 'tanque03']);

  // Detectar tecla Escape
  @HostListener('document:keydown.escape')
  onEscPressed() {
    this.intentarCerrar();
  }

  tipos = [
    { label: '-', value: 0 },
    { label: 'Sólido', value: 1 },
    { label: 'Líquido', value: 2 }
  ];

  // -----------------------------
  // Helpers base
  // -----------------------------
  private normalizeTipo(v: any): number {
    const n = Number(v);
    return Number.isFinite(n) ? n : 0;
  }

  private setOrigen(val: Origen): void {
    this.origen = val;
    this.onOrigenChange(val);
  }

  private isOrigenAllowedForTipo(origen: Origen, tipo: number): boolean {
    if (!origen) return false;
    if (tipo === 2) return true;
    if (tipo === 1) return this.TANK_ORIGINS.has(origen);
    return false;
  }

  private applyTipoRules(opts?: { resetOrigen?: boolean; resetSolidFields?: boolean }): void {
    const t = this.normalizeTipo(this.tipo);
    const resetOrigen = !!opts?.resetOrigen;
    const resetSolidFields = !!opts?.resetSolidFields;

    this.banderaTanque   = t !== 0;
    this.banderaTanque02 = t !== 0;
    this.banderaTanque03 = t !== 0;

    this.banderaBayoneta = t === 2;
    this.banderaTub     = t === 2;

    if (resetOrigen) {
      this.setOrigen('');
    } else {
      if (!this.isOrigenAllowedForTipo(this.origen, t)) {
        this.setOrigen('');
      }
    }

    if (t === 1) {
      this.banderaRecircular = true;
      this.banderaDisolucionDificil = true;
      this.banderaAutomatica = true;

      this.banderaCargaDirecta = !!this.dificilDisolucion;

      if (resetSolidFields) {
        this.recircular = false;
        this.dificilDisolucion = false;
        this.cargaDirecta = false;

        this.agitacionAutomatica = false;
        this.agitacionHora = 0;
        this.agitacionMinuto = 0;
        this.agitacionSegundo = 0;

        this.banderaCargaDirecta = false;
      }

      if (this.recircular) {
        this.banderaDisolucionDificil = false;
        this.dificilDisolucion = false;

        this.banderaCargaDirecta = false;
        this.cargaDirecta = false;
      } else if (this.dificilDisolucion) {
        this.banderaRecircular = false;
        this.banderaCargaDirecta = true;
      } else {
        this.banderaRecircular = true;
        this.banderaDisolucionDificil = true;
        this.banderaCargaDirecta = false;
        this.cargaDirecta = false;
      }

    } else {
      this.banderaRecircular = false;
      this.banderaDisolucionDificil = false;
      this.banderaCargaDirecta = false;
      this.banderaAutomatica = false;

      if (resetSolidFields) {
        this.recircular = false;
        this.dificilDisolucion = false;
        this.cargaDirecta = false;

        this.agitacionAutomatica = false;
        this.agitacionHora = 0;
        this.agitacionMinuto = 0;
        this.agitacionSegundo = 0;
      } else {
        this.recircular = false;
        this.dificilDisolucion = false;
        this.cargaDirecta = false;
      }
    }

    if (t === 0) {
      this.setOrigen('');
    }
  }

  // -----------------------------
  // UI Events
  // -----------------------------
  onOrigenChange(val: Origen): void {
    this.origen = val;

    this.tanque = (val === 'tanque');
    this.tanque02 = (val === 'tanque02');
    this.tanque03 = (val === 'tanque03');
    this.bayoneta = (val === 'bayoneta');
    this.tub = (val === 'tub');
  }

  onComponenteSeleccionado(event: any): void {
    const valorSeleccionado = event.value;
    this.id = valorSeleccionado;

    this.obtenerComponentesCompleto();
    this.validaEliminar();
  }

  onTipoAutomaticaChange(value: any): void {
    const prev = this.normalizeTipo(this.tipo);
    const t = this.normalizeTipo(value);
    const changed = t !== prev;

    this.tipo = t;

    this.applyTipoRules({
      resetOrigen: changed,
      resetSolidFields: changed  
    });
  }

  onRecircularChange(value: boolean): void {
    this.recircular = !!value;

    this.applyTipoRules({ resetOrigen: false, resetSolidFields: false });
  }

  onDisolucionChange(value: boolean): void {
    this.dificilDisolucion = !!value;

    this.applyTipoRules({ resetOrigen: false, resetSolidFields: false });
  }

  onAgitacionAutomaticaChange(value: boolean): void {
    this.agitacionAutomatica = !!value;

    if (!this.agitacionAutomatica) {
      this.agitacionHora = 0;
      this.agitacionMinuto = 0;
      this.agitacionSegundo = 0;
    }
  }

  onlyNumberAndPoint(event: KeyboardEvent): void {
    const input = event.target as HTMLInputElement;

    if (['Backspace', 'ArrowLeft', 'ArrowRight', 'Tab'].includes(event.key)) return;

    if (!/[0-9.]/.test(event.key)) {
      event.preventDefault();
      return;
    }

    if (event.key === '.' && input.value.includes('.')) {
      event.preventDefault();
      return;
    }
  }

  onlyInteger(event: KeyboardEvent): void {
    const input = event.target as HTMLInputElement;

    if (['Backspace', 'ArrowLeft', 'ArrowRight', 'Tab'].includes(event.key)) return;

    if (!/[0-9]/.test(event.key)) {
      event.preventDefault();
      return;
    }
  }

  // -----------------------------
  // Lifecycle
  // -----------------------------
  ngOnInit(): void {
    this.soloLectura = this.auth.isOperador();
    document.body.style.overflow = 'hidden';

    this.recetasService.obtenerComponentes().subscribe({
      next: (response: any) => {
        const data: Componentes[] = response.data;
        this.componentes = data.map((item) => ({ label: item.componentes, value: item.id }));
      },
      error: (err) => console.error('Error al obtener componentes', err)
    });
  }

  ngOnDestroy(): void {
    document.body.style.overflow = '';
  }

  // -----------------------------
  // Data load
  // -----------------------------
  public obtenerComponentesCompleto(): void {
    this.recetasService.obtenerComponentesCompleto(this.id).subscribe({
      next: (response: any) => {
        this.banderaNombre = true;
        this.banderaTipo = true;
        this.banderaReferencia = true;
        this.banderaMasa = true;
        this.banderaAgua = true;
        this.banderaInventario = true;
        this.banderaComentarios = true;
        this.banderaGuardar = true;

        const agDur = response.data.agitationDuration ?? '';
        const match = agDur.match(/PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/);
        this.agitacionHora = match?.[1] ? parseInt(match[1], 10) : 0;
        this.agitacionMinuto = match?.[2] ? parseInt(match[2], 10) : 0;
        this.agitacionSegundo = match?.[3] ? parseInt(match[3], 10) : 0;

        const raw = new Date(response.data.updateTime);
        this.updateTimeFormateado = this.datePipe.transform(raw, 'dd/MM/yyyy hh:mm:ss a') ?? '';

        this.agitacionDuracion = agDur;
        this.name = response.data.name;
        this.recipeReference = response.data.recipeReference;
        this.mass = response.data.mass;
        this.water = response.data.water;

        this.cargaDirecta = !!response.data.directWaterLoad;
        this.recircular = !!response.data.circulate;
        this.dificilDisolucion = !!response.data.hard;

        const backendTipo = this.normalizeTipo(response.data.type ?? 0);
        this.tipo = backendTipo;

        this.origen = this.resolveOrigenFromBackend(response.data);

        this.agitacionAutomatica = !!response.data.agitationAutomatic;

        this.comentarios = response.data.comments;
        this.inventario = !!response.data.noInventoryValidation;
        this.version = response.data.version;

        this.applyTipoRules({ resetOrigen: false, resetSolidFields: false });

        this.onOrigenChange(this.origen);
      }
    });
  }

  private resolveOrigenFromBackend(d: any): Origen {
    if (d?.bayonet) return 'bayoneta';
    if (d?.tub) return 'tub';

    if (d?.liquidsTank) return 'tanque';
    if (d?.liquidsTank02) return 'tanque02';
    if (d?.liquidsTank03) return 'tanque03';

    return '';
  }

  // -----------------------------
  // Delete / dialogs
  // -----------------------------
  public validaEliminar(): void {
    this.recetasService.validaBtnEliminar(this.id).subscribe({
      next: (response: any) => {
        this.banderaEliminar = (response.data == null);
      }
    });
  }

  public eliminar(): void {
    this.confirmationService.confirm({
      message: '¿Realmente desea eliminar el componente?\nEsta función actualizará el listado de elementos.',
      header: 'Confirmación',
      icon: 'pi pi-exclamation-triangle',
      acceptLabel: 'Sí, eliminar',
      rejectLabel: 'Cancelar',
      acceptIcon: 'pi pi-check',
      rejectIcon: 'pi pi-times',
      acceptButtonStyleClass: 'p-button p-button-sm p-button-danger p-button-outlined',
      rejectButtonStyleClass: 'p-button p-button-sm p-button-secondary p-button-text',
      accept: () => {
        this.recetasService.eliminar(this.id).subscribe({
          next: () => {
            this.toast.add({
              severity: 'success',
              summary: 'Componente eliminado',
              detail: 'El componente ha sido eliminado correctamente.'
            });
            this.inicializaComponentes();
            this.recetasService.obtenerComponentes().subscribe({
              next: (response: any) => {
                const data: Componentes[] = response.data;
                this.componentes = data.map((item) => ({ label: item.componentes, value: item.id }));
              },
              error: (err) => console.error('Error al obtener componentes', err)
            });
          },
          error: () => {
            this.messageService.add({
              severity: 'error',
              summary: 'Error',
              detail: 'No se pudo eliminar el componente.'
            });
          }
        });
      }
    });
  }

  // -----------------------------
  // Form navigation
  // -----------------------------
  intentarCerrar() {
    if (this.componenteForm?.dirty) {
      const confirmar = confirm('Tienes cambios sin guardar. ¿Deseas salir sin guardar?');
      if (!confirmar) return;
    }
    this.cerrar();
  }

  cerrar() {
    this.cerrarModal.emit();
  }

  // -----------------------------
  // Nuevo componente
  // -----------------------------
  get nuevaIdValida()     { return this.idNuevoComponente.trim().length > 0; }
  get nuevaNombreValida() { return this.nombreNuevoComponente.trim().length > 0; }
  get nuevaRefValida()    { return this.referenciaNuevoComponente.trim().length > 0; }
  get nuevoTipoValido()   { return !!this.tipoNuevoComponente && this.tipoNuevoComponente !== '-'; }

  get puedeCrearNueva() {
    return this.nuevaIdValida && this.nuevaNombreValida && this.nuevaRefValida && this.tipoNuevoComponente;
  }

  public async validaNoObsoleto(): Promise<void> {
    const response = await this.recetasService.validaNoObsoleto(this.idNuevoComponente).toPromise();
    this.idValidaNoObsoleto = response?.data;

    if (this.idValidaNoObsoleto == null) {
      await this.validaObsoleto();

      if (this.idValidaObsoleto != '') {
        this.confirmationService.confirm({
          message: 'Identificador existente como obsoleto. ¿Desea restablecer el registro para realizar modificaciones?',
          header: 'Confirmación',
          icon: 'pi pi-question-circle',
          acceptLabel: 'Sí',
          rejectLabel: 'No',
          acceptButtonStyleClass: 'p-button-success',
          rejectButtonStyleClass: 'p-button-secondary',
          accept: () => {
            this.actualizaComponente();
          }
        });
      } else {
        this.creaComponente();
      }
    } else {
      this.messageService.add({
        severity: 'info',
        summary: 'Crear',
        detail: 'Identificador existente. Verifique la información e intente nuevamente.',
        life: 3000
      });
    }
  }

  public async validaObsoleto(): Promise<void> {
    const response = await this.recetasService.validaObsoleto(this.idNuevoComponente).toPromise();
    this.idValidaObsoleto = response?.data || '';
  }

  public creaComponente(): void {
    this.recetasService.creaComponente(
      this.idNuevoComponente,
      this.nombreNuevoComponente,
      this.referenciaNuevoComponente,
      this.tipoNuevoComponente
    ).subscribe({
      next: () => {
        this.toast.add({
          severity: 'success',
          summary: 'Componente creado',
          detail: 'El componente fue creado exitosamente.'
        });

        this.limpiaCreaComponente();
        this.ngOnInit();
      },
      error: (error) => {
        console.error('Error al crear componente: ', error);
        this.messageService.add({
          severity: 'error',
          summary: 'Error',
          detail: 'No se pudo crear el componente.',
          life: 3000
        });
      }
    });
  }

  public actualizaComponente(): void {
    this.recetasService.actualizaComponente(this.idNuevoComponente).subscribe({
      next: () => {
        this.toast.add({
          severity: 'success',
          summary: 'Crear',
          detail: 'Componente Actualizado'
        });
        this.limpiaCreaComponente();
        this.ngOnInit();
      }
    });
  }

  public limpiaCreaComponente(): void {
    this.idNuevoComponente = '';
    this.nombreNuevoComponente = '';
    this.referenciaNuevoComponente = '';
    this.tipoNuevoComponente = '';
    this.banderaMostrarDialogo = false;
  }

  // -----------------------------
  // Guardado
  // -----------------------------
  private buildIsoDuration(h: number, m: number, s: number): string {
    const parts: string[] = [];
    if (h > 0) parts.push(`${h}H`);
    if (m > 0) parts.push(`${m}M`);
    if (s > 0) parts.push(`${s}S`);
    return parts.length ? `PT${parts.join('')}` : 'PT0S';
  }

  private buildComponentePayload(): GuardaComponente {
    const h = Number(this.agitacionHora) || 0;
    const m = Number(this.agitacionMinuto) || 0;
    const s = Number(this.agitacionSegundo) || 0;

    const mm = (m % 60 + 60) % 60;
    const ss = (s % 60 + 60) % 60;
    const hh = (h || 0) + Math.floor(m / 60) + Math.floor(s / 3600);

    const isoAgitation = this.agitacionAutomatica ? this.buildIsoDuration(hh, mm, ss) : 'PT0S';

    const unit = this.origen;

    const tank1 = unit === 'tanque';
    const tank2 = unit === 'tanque02';
    const tank3 = unit === 'tanque03';
    const bayonet = unit === 'bayoneta';
    const tub = unit === 'tub';

    return {
      id: this.id,
      name: this.name,
      recipeReference: this.recipeReference,
      mass: this.mass,
      water: this.water,
      temp: this.temp,
      obsolete: this.obsolete,
      comments: this.comentarios,
      type: this.normalizeTipo(this.tipo),
      version: (Number(this.version) || 0) + 1,

      bayonet: bayonet,
      tub: tub,

      hard: this.dificilDisolucion,
      agitationAutomatic: !!this.agitacionAutomatica,
      agitationDuration: isoAgitation,
      circulate: this.recircular,
      noInventoryValidation: this.inventario,

      liquidsTank: tank1,
      liquidsTank02: tank2,
      liquidsTank03: tank3,

      directWaterLoad: this.cargaDirecta
    };
  }

  private guardarComponente$(): Observable<ApiResponseDTO> {
    const componente = this.buildComponentePayload();
    return this.recetasService.guardaComponente(componente);
  }

  private validarUnidadAntesDeGuardar(): boolean {
    const t = this.normalizeTipo(this.tipo);

    if (!this.origen || this.origen.trim() === '') {
      this.toast.add({
        severity: 'warn',
        summary: 'Unidad requerida',
        detail: 'Necesitas seleccionar una unidad de procesamiento obligatoriamente.',
        life: 3500
      });
      return false;
    }

    if (t === 1 && !this.TANK_ORIGINS.has(this.origen)) {
      this.toast.add({
        severity: 'warn',
        summary: 'Unidad inválida',
        detail: 'Para sólidos solo puedes seleccionar T01, T02 o T03.',
        life: 3500
      });
      return false;
    }

    return true;
  }

  private actualizarLuegoGuardar(): void {
    if (!this.validarUnidadAntesDeGuardar()) return;
    if (this.isSaving) return;

    this.isSaving = true;

    this.recetasService.actualizaGuardadoComponente(this.id).pipe(
      concatMap(() => this.guardarComponente$()),
      finalize(() => (this.isSaving = false))
    ).subscribe({
      next: () => {
        this.toast.add({
          severity: 'success',
          summary: 'Componentes',
          detail: 'Actualizado y guardado con éxito'
        });
        this.inicializaComponentes();
        setTimeout(() => this.cerrar(), 0);
      },
      error: (err) => {
        console.error('Error en actualizar→guardar:', err);
        this.messageService.add({
          severity: 'error',
          summary: 'Error',
          detail: 'No se pudo completar el guardado',
          life: 4000
        });
      }
    });
  }

  public guardado(): void {
    if (!this.validarUnidadAntesDeGuardar()) return;

    this.confirmationService.confirm({
      message: '¿Está seguro de guardar el componente? Esta función actualizará el listado de elementos.',
      header: 'Guardar',
      icon: 'pi pi-question-circle',
      acceptLabel: 'Sí',
      rejectLabel: 'No',
      acceptButtonStyleClass: 'p-button-success',
      rejectButtonStyleClass: 'p-button-secondary',
      accept: () => this.actualizarLuegoGuardar()
    });
  }

  // -----------------------------
  // Reset
  // -----------------------------
  inicializaComponentes(): void {
    this.mass = 0;
    this.water = 0;
    this.temp = 0;
    this.type = 0;
    this.version = 0;

    this.agitacionHora = 0;
    this.agitacionMinuto = 0;
    this.agitacionSegundo = 0;

    this.tipo = 0;
    this.comments = '';
    this.componenteSeleccionado = '';
    this.id = '';
    this.name = '';
    this.recipeReference = '';
    this.agitacionDuracion = '';
    this.updateTimeFormateado = '';
    this.comentarios = '';

    this.setOrigen('');

    this.obsolete = false;
    this.hard = false;
    this.circulate = false;
    this.noInventoryValidation = false;
    this.liquidsTank = false;
    this.directWaterLoad = false;

    this.banderaUltimoCambio = false;
    this.banderaIdentificador = false;
    this.banderaNombre = false;
    this.banderaTipo = false;
    this.banderaRecircular = false;
    this.banderaDisolucionDificil = false;
    this.banderaMasa = false;
    this.banderaAgua = false;
    this.banderaAutomatica = false;
    this.banderaHora = false;
    this.banderaMinuto = false;
    this.banderaSegundo = false;
    this.banderaComentarios = false;
    this.banderaGuardar = false;
    this.banderaEliminar = false;
    this.banderaReferencia = false;
    this.banderaCargaDirecta = false;

    this.banderaTanque = false;
    this.banderaTanque02 = false;
    this.banderaTanque03 = false;
    this.banderaBayoneta = false;
    this.banderaTub = false;

    this.banderaInventario = false;

    this.recircular = false;
    this.dificilDisolucion = false;

    this.tanque = false;
    this.tanque02 = false;
    this.tanque03 = false;
    this.bayoneta = false;
    this.tub = false;

    this.agitacionAutomatica = false;
    this.cargaDirecta = false;
    this.inventario = false;
  }
}