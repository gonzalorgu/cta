import { Component, OnInit, signal, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import {
  ReportesService,
  DashboardResponse,
  MonthlyIncomeResponse,
  PaymentMethodsResponse,
  TopCustomersResponse,
  SummaryResponse,
  LateReservation,
  LateReportSummary,
} from '../../../services/reportes.service/reportes.service';
import { PrintService } from '../../../services/print.service/print.service';
import { RentalService, Rental } from '../../../services/rental.service/rental.service';

@Component({
  selector: 'app-reportes',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './reportes.html',
  styleUrl: './reportes.scss',
})
export class Reportes implements OnInit {
  private reportesService = inject(ReportesService);
  private printService = inject(PrintService);
  private rentalService = inject(RentalService);

  // ✅ Constante de penalización
  private readonly PENALIZACION_POR_DIA = 10;

  dashboard = signal<DashboardResponse | null>(null);
  monthlyIncome = signal<MonthlyIncomeResponse | null>(null);
  paymentMethods = signal<PaymentMethodsResponse | null>(null);
  topCustomers = signal<TopCustomersResponse | null>(null);
  summary = signal<SummaryResponse | null>(null);

  // ✅ NUEVAS PROPIEDADES PARA ATRASOS
  lateReservations = signal<LateReservation[]>([]);
  lateReportSummary = signal<LateReportSummary | null>(null);

  // ✅ ADICIONALES PARA ESTADÍSTICAS
  totalAtrasos = signal<number>(0);
  montoMoras = signal<number>(0);
  promedioDias = signal<number>(0);
  alquileresRetrasados = signal<Rental[]>([]);

  loading = signal(true);
  selectedYear = signal(new Date().getFullYear());
  startDate = signal('');
  endDate = signal('');

  ngOnInit(): void {
    this.cargarDatos();
    this.calcularEstadisticasRetrasos();

    // ✅ Actualizar cada 5 minutos
    setInterval(() => {
      this.calcularEstadisticasRetrasos();
    }, 5 * 60 * 1000);
  }

  cargarDatos(): void {
    this.loading.set(true);

    this.reportesService
      .getDashboard(this.startDate() || undefined, this.endDate() || undefined)
      .subscribe(
        (data) => {
          this.dashboard.set(data);
          this.loading.set(false);
        },
        (error) => {
          console.error('Error cargando dashboard:', error);
          this.loading.set(false);
        },
      );

    this.reportesService.getMonthlyIncome(this.selectedYear()).subscribe(
      (data) => {
        this.monthlyIncome.set(data);
      },
      (error) => {
        console.error('Error cargando ingresos mensuales:', error);
      },
    );

    this.reportesService
      .getPaymentMethods(
        this.startDate() || undefined,
        this.endDate() || undefined,
      )
      .subscribe(
        (data) => {
          this.paymentMethods.set(data);
        },
        (error) => {
          console.error('Error cargando métodos de pago:', error);
        },
      );

    this.reportesService
      .getTopCustomers(5, this.startDate() || undefined, this.endDate() || undefined)
      .subscribe(
        (data) => {
          this.topCustomers.set(data);
        },
        (error) => {
          console.error('Error cargando clientes:', error);
        },
      );

    this.reportesService
      .getSummary(this.startDate() || undefined, this.endDate() || undefined)
      .subscribe(
        (data) => {
          this.summary.set(data);
        },
        (error) => {
          console.error('Error cargando resumen:', error);
        },
      );

    // ✅ NUEVAS LLAMADAS PARA ATRASOS
    this.cargarReporteAtrasos();
  }

  // ✅ NUEVO MÉTODO PARA CARGAR ATRASOS (CON SERVICIO EXISTENTE)
  cargarReporteAtrasos(): void {
    this.reportesService.getLateReservations().subscribe(
      (data) => {
        this.lateReservations.set(data);
        console.log('✅ Atrasos cargados:', data);
      },
      (error) => {
        console.error('❌ Error cargando atrasos:', error);
      }
    );

    this.reportesService.getLateReportSummary().subscribe(
      (data) => {
        this.lateReportSummary.set(data);
        console.log('✅ Resumen de atrasos cargado:', data);
      },
      (error) => {
        console.error('❌ Error cargando resumen de atrasos:', error);
      }
    );
  }

  // ✅ VERIFICAR SI ESTÁ RETRASADO
  estaRetrasado(alquiler: Rental): boolean {
    if (!alquiler.hasta) return false;

    const hoy = new Date();
    hoy.setHours(0, 0, 0, 0);

    const fechaHasta = new Date(alquiler.hasta);
    fechaHasta.setHours(0, 0, 0, 0);

    return fechaHasta < hoy &&
           (alquiler.estado === 'activo' ||
            alquiler.estado === 'retrasado' ||
            alquiler.estado === 'pendiente');
  }

  // ✅ CALCULAR DÍAS DE RETRASO
  calcularDiasRetraso(fechaHasta: string): number {
    if (!fechaHasta) return 0;

    const hoy = new Date();
    hoy.setHours(0, 0, 0, 0);

    const hasta = new Date(fechaHasta);
    hasta.setHours(0, 0, 0, 0);

    if (hasta >= hoy) return 0;

    const diferencia = Math.floor((hoy.getTime() - hasta.getTime()) / (1000 * 60 * 60 * 24));
    return diferencia > 0 ? diferencia : 0;
  }

  // ✅ CALCULAR ESTADÍSTICAS DE RETRASOS
  calcularEstadisticasRetrasos(): void {
    console.log('🔄 Calculando estadísticas de retrasos...');

    this.rentalService.getAllAdmin().subscribe({
      next: (alquileres: Rental[]) => {
        console.log('📊 Total alquileres:', alquileres.length);

        const retrasados = alquileres.filter(a => this.estaRetrasado(a));
        console.log('🔴 Alquileres retrasados:', retrasados.length);

        // Calcular penalizaciones
        retrasados.forEach(r => {
          r.diasRetraso = this.calcularDiasRetraso(r.hasta!);
          r.penalizacion = r.diasRetraso * this.PENALIZACION_POR_DIA;
          console.log(`  - ${r.cliente}: ${r.diasRetraso} días = S/ ${r.penalizacion}`);
        });

        // Actualizar estadísticas
        this.totalAtrasos.set(retrasados.length);

        const totalPenalizacion = retrasados.reduce((sum, r) =>
          sum + (r.penalizacion || 0), 0
        );
        this.montoMoras.set(totalPenalizacion);

        const promedioDias = retrasados.length > 0
          ? Math.round(
              retrasados.reduce((sum, r) => sum + (r.diasRetraso || 0), 0) /
              retrasados.length
            )
          : 0;
        this.promedioDias.set(promedioDias);

        this.alquileresRetrasados.set(retrasados);

        console.log('✅ Estadísticas actualizadas:', {
          total: this.totalAtrasos(),
          monto: this.montoMoras(),
          promedio: this.promedioDias()
        });
      },
      error: (err) => {
        console.error('❌ Error al cargar estadísticas:', err);
      }
    });
  }

  // ✅ NUEVO MÉTODO PARA OBTENER URL DE IMAGEN
  getImageUrl(imagen: string | null | undefined): string {
    if (!imagen) return '';
    if (imagen.startsWith('http://') || imagen.startsWith('https://')) {
      return imagen;
    }
    if (imagen.startsWith('/')) {
      return `http://localhost:3000${imagen}`;
    }
    return `http://localhost:3000/${imagen}`;
  }

  // ✅ NUEVO MÉTODO PARA ERROR DE IMAGEN
  onImageError(event: any): void {
    console.warn('❌ Error al cargar imagen:', event.target.src);
    event.target.style.display = 'none';
  }

  // ✅ NUEVO MÉTODO PARA CLASIFICAR DÍAS DE ATRASO
  getDaysLateClass(days: number): string {
    if (days > 7) return 'severe';
    if (days > 3) return 'moderate';
    return 'minor';
  }

  cambiarAño(año: number): void {
    this.selectedYear.set(año);
    this.cargarDatos();
  }

  imprimirReporte(): void {
    console.log('🖨️ Generando reporte para imprimir...');
    if (
      this.dashboard() &&
      this.topCustomers() &&
      this.monthlyIncome() &&
      this.paymentMethods()
    ) {
      const html = this.printService.generateReportHTML(
        this.dashboard(),
        this.topCustomers(),
        this.monthlyIncome(),
        this.paymentMethods(),
      );
      this.printService.imprimirReporte(html);
    } else {
      console.error('❌ Datos no disponibles para imprimir');
    }
  }

  descargarReporteHTML(): void {
    console.log('📥 Generando reporte para descargar...');
    if (
      this.dashboard() &&
      this.topCustomers() &&
      this.monthlyIncome() &&
      this.paymentMethods()
    ) {
      const html = this.printService.generateReportHTML(
        this.dashboard(),
        this.topCustomers(),
        this.monthlyIncome(),
        this.paymentMethods(),
      );
      this.printService.descargarReporte(html);
    } else {
      console.error('❌ Datos no disponibles para descargar');
    }
  }

  formatearMoneda(valor: number): string {
    return new Intl.NumberFormat('es-ES', {
      style: 'currency',
      currency: 'PEN',
    }).format(valor);
  }

  formatearPorcentaje(valor: number): string {
    return valor.toFixed(2) + '%';
  }
}
