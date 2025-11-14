import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Dialog } from '@angular/cdk/dialog';
import { VestidosForm } from '../vestidos.form/vestidos.form';
import { VestidosList } from '../vestidos.list/vestidos.list';
import { VestidosStore, Vestido } from '../vestidos.store/vestidos.store';
import { DressService } from '../../../../services/dress';

@Component({
  selector: 'app-vestidos-page',
  imports: [CommonModule, VestidosList],
  templateUrl: './vestidos.page.html',
  styleUrls: ['./vestidos.page.scss']
})
export class VestidosPage implements OnInit {
  private store = inject(VestidosStore);
  private dialog = inject(Dialog);
  private dressService = inject(DressService);

  vestidos = this.store.vestidos;
  loading = this.store.loading;

  ngOnInit(): void {
    this.loadVestidos();
  }

  loadVestidos(): void {
    this.store.setLoading(true);

    this.dressService.getAll().subscribe({
      next: (backendVestidos: any[]) => {
        const vestidos: Vestido[] = backendVestidos.map(dress => ({
          id: dress.id,
          name: dress.name,
          size: Array.isArray(dress.size) ? dress.size : [dress.size || 'M'],
          color: dress.color || '#000000',
          colors: Array.isArray(dress.colors) ? dress.colors : [],
          rental_price: Number(dress.rental_price),
          description: dress.description || '',
          imagen: dress.imagen || '',
          quantity: dress.quantity || 0, // ✅ ACTUALIZADO
          isActive: dress.isActive !== undefined ? dress.isActive : true, // ✅ NUEVO
          status: dress.status || 'available',
          catalog_id: dress.catalog_id,
          disponible: dress.status === 'available',
          categoria: 'Elegante'
        }));

        this.store.setVestidos(vestidos);
        console.log('✅ Vestidos cargados:', vestidos);
      },
      error: (err) => {
        console.error('❌ Error al cargar vestidos:', err);
        this.store.setLoading(false);
      }
    });
  }

  abrirModalNuevo(): void {
    const dialogRef = this.dialog.open<Partial<Vestido> | undefined>(VestidosForm, {
      width: '700px',
      maxWidth: '90vw',
      panelClass: 'vestido-modal',
      data: { vestido: null }
    });

    dialogRef.closed.subscribe((result: any) => {
      if (result && result.nombre && result.precio) {
        this.store.setLoading(true);

        const dressData = {
          name: result.nombre,
          size: Array.isArray(result.size) ? result.size : [result.size || 'M'],
          color: result.color || '#000000',
          colors: Array.isArray(result.colors) ? result.colors : [],
          status: 'available',
          rental_price: Number(result.precio),
          imagen: result.imagen || '',
          description: result.descripcion || '',
          quantity: result.cantidad || 1
        };

        console.log('📤 Enviando datos al backend:', dressData);

        this.dressService.create(dressData).subscribe({
          next: () => {
            console.log('✅ Vestido creado');
            this.loadVestidos();
          },
          error: (err) => {
            console.error('❌ Error al crear:', err);
            alert('Error al crear el vestido');
            this.store.setLoading(false);
          }
        });
      }
    });
  }

  onEditVestido(vestido: Vestido): void {
    const dialogRef = this.dialog.open<Partial<Vestido> | undefined>(VestidosForm, {
      width: '700px',
      maxWidth: '90vw',
      panelClass: 'vestido-modal',
      data: { vestido }
    });

    dialogRef.closed.subscribe((result: any) => {
      if (result && result.nombre && result.precio) {
        this.store.setLoading(true);

        const dressData = {
          name: result.nombre,
          size: Array.isArray(result.size) ? result.size : [result.size],
          color: result.color,
          colors: Array.isArray(result.colors) ? result.colors : [],
          rental_price: Number(result.precio),
          imagen: result.imagen,
          description: result.descripcion,
          quantity: result.cantidad || 1
        };

        console.log('📝 Actualizando con datos:', dressData);

        this.dressService.update(vestido.id!, dressData).subscribe({
          next: () => {
            console.log('✅ Vestido actualizado');
            this.loadVestidos();
          },
          error: (err) => {
            console.error('❌ Error al actualizar:', err);
            alert('Error al actualizar el vestido');
            this.store.setLoading(false);
          }
        });
      }
    });
  }

  onDeleteVestido(id: number): void {
    if (confirm('¿Estás seguro de eliminar este vestido?')) {
      this.dressService.delete(id).subscribe({
        next: () => {
          console.log('✅ Vestido eliminado');
          this.store.removeVestido(id);
        },
        error: (err) => {
          console.error('❌ Error al eliminar:', err);
          alert('Error al eliminar el vestido');
        }
      });
    }
  }

  onToggleDisponible(vestido: Vestido): void {
    const newStatus = !vestido.disponible ? 'available' : 'rented';

    this.dressService.update(vestido.id!, { status: newStatus }).subscribe({
      next: () => {
        console.log('✅ Disponibilidad actualizada');
        this.store.updateVestido(vestido.id!, {
          status: newStatus,
          disponible: newStatus === 'available'
        });
      },
      error: (err) => {
        console.error('❌ Error:', err);
        alert('Error al cambiar disponibilidad');
      }
    });
  }
}
