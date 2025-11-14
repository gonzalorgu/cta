import { Component, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { MaintenanceService, Maintenance } from '../../../../services/maintenance.service/maintenance.service';

// ✅ Definir el tipo de estado
type MaintenanceStatus = 'pendiente' | 'en_proceso' | 'completado' | 'cancelado';

@Component({
  selector: 'app-maintenance-list',
  imports: [CommonModule],
  templateUrl: './maintenance-list.html',
  styleUrls: ['./maintenance-list.scss']
})
export class MaintenanceList implements OnInit {
  maintenanceList = signal<Maintenance[]>([]);
  loading = signal<boolean>(false);
  error = signal<string | null>(null);

  constructor(
    private maintenanceService: MaintenanceService,
    private router: Router
  ) {}

  ngOnInit(): void {
    this.loadMaintenance();
  }

  loadMaintenance(): void {
    this.loading.set(true);
    this.maintenanceService.getAllMaintenance().subscribe({
      next: (data) => {
        this.maintenanceList.set(data);
        this.loading.set(false);
        console.log('✅ Mantenimientos cargados:', data);
      },
      error: (err) => {
        this.error.set('Error al cargar los mantenimientos');
        this.loading.set(false);
        console.error('❌ Error:', err);
      }
    });
  }

  getImageUrl(foto: string | null | undefined): string {
    if (!foto) {
      return '';
    }

    if (foto.startsWith('http://') || foto.startsWith('https://')) {
      return foto;
    }

    if (foto.startsWith('/')) {
      return `http://localhost:3000${foto}`;
    }

    return `http://localhost:3000/${foto}`;
  }

  onImageError(event: any): void {
    console.warn('❌ Error al cargar imagen:', event.target.src);
    event.target.style.display = 'none';
  }

  getTipoBadgeClass(tipo: string): string {
    const classes: { [key: string]: string } = {
      'limpieza_profunda': 'badge-primary',
      'reparacion_menor': 'badge-info',
      'reparacion_mayor': 'badge-warning',
      'mantenimiento_preventivo': 'badge-success'
    };
    return classes[tipo] || 'badge-info';
  }

  getEstadoBadgeClass(estado: string): string {
    const classes: { [key: string]: string } = {
      'pendiente': 'badge-warning',
      'en_proceso': 'badge-info',
      'completado': 'badge-success',
      'cancelado': 'badge-danger'
    };
    return classes[estado] || 'badge-info';
  }

  // ✅ SOLUCIÓN: Hacer casting del string a MaintenanceStatus
  updateStatus(id: string, newStatus: string): void {
    // Validar que el estado es válido
    const validStatuses: MaintenanceStatus[] = ['pendiente', 'en_proceso', 'completado', 'cancelado'];

    if (!validStatuses.includes(newStatus as MaintenanceStatus)) {
      console.error('❌ Estado inválido:', newStatus);
      return;
    }

    this.maintenanceService.updateMaintenanceStatus(id, newStatus as MaintenanceStatus).subscribe({
      next: () => {
        console.log('✅ Estado actualizado');
        this.loadMaintenance();
      },
      error: (err) => {
        console.error('❌ Error al actualizar:', err);
        alert('Error al actualizar el estado');
      }
    });
  }

  deleteMaintenance(id: string): void {
    if (confirm('¿Estás seguro de eliminar este mantenimiento?')) {
      this.maintenanceService.deleteMaintenance(id).subscribe({
        next: () => {
          console.log('✅ Mantenimiento eliminado');
          this.loadMaintenance();
        },
        error: (err) => {
          console.error('❌ Error al eliminar:', err);
          alert('Error al eliminar el mantenimiento');
        }
      });
    }
  }

  goToCreate(): void {
    this.router.navigate(['/admin/mantenimiento/create']);
  }
}
