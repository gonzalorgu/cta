import { Component, Inject, OnInit, Optional, signal, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { DialogRef, DIALOG_DATA } from '@angular/cdk/dialog';
import { RentalService } from '../../../../services/rental';
import { UserService } from '../../../../services/user.service/user.service';

@Component({
  selector: 'app-pagos-form',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './pagos-form.html',
  styleUrls: ['./pagos-form.scss']
})
export class PagosForm implements OnInit {
  private rentalService = inject(RentalService);
  private userService = inject(UserService);

  clientes = signal<any[]>([]);
  alquileres = signal<any[]>([]);
  loadingData = signal(true);
  imagenPreview = signal<string | null>(null);

  pago: any = {
    amount: 0,
    payment_date: new Date().toISOString().split('T')[0],
    payment_method: 'efectivo',
    rental_id: null,
    user_id: 0,
    reference: '',
    status: 'Pendiente',
    receipt_image: null
  };

  constructor(
    @Optional() public dialogRef: DialogRef<any>,
    @Optional() @Inject(DIALOG_DATA) public data: any
  ) {}

  ngOnInit(): void {
    this.cargarDatos();
  }

  cargarDatos(): void {
    this.userService.getAll().subscribe({
      next: (usuarios: any[]) => {
        console.log('✅ USUARIOS CARGADOS:', usuarios);
        this.clientes.set(usuarios);
      },
      error: (err: any) => {
        console.error('❌ Error al cargar clientes:', err);
      }
    });

    this.rentalService.getAll().subscribe({
      next: (alquileres: any[]) => {
        console.log('✅ ALQUILERES CARGADOS:', alquileres);
        this.alquileres.set(alquileres);
        this.loadingData.set(false);
      },
      error: (err: any) => {
        console.error('❌ Error al cargar alquileres:', err);
        this.loadingData.set(false);
      }
    });
  }

  onClienteChange(event: any): void {
    const clienteId = Number(event.target.value);
    console.log('👤 Cliente seleccionado:', clienteId);
    this.pago.user_id = clienteId;
  }

  onAlquilerChange(event: any): void {
    const alquilerId = event.target.value;
    console.log('📦 Alquiler seleccionado:', alquilerId);
    this.pago.rental_id = alquilerId;
  }

  // 🔥 MÉTODO PARA MOSTRAR NOMBRE DEL VESTIDO
  getAlquilerDisplay(alquiler: any): string {
    const nombre = alquiler.dressNombre || 'Vestido sin nombre';
    const id = alquiler.id.substring(0, 8);
    return `${nombre} (${id}...)`;
  }

  onImagenSeleccionada(event: any): void {
    const file = event.target.files[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      alert('❌ Solo se permiten imágenes');
      return;
    }

    const maxSize = 5 * 1024 * 1024;
    if (file.size > maxSize) {
      alert('❌ La imagen no debe exceder 5MB');
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      this.pago.receipt_image = reader.result as string;
      this.imagenPreview.set(reader.result as string);
    };
    reader.readAsDataURL(file);
  }

  eliminarImagen(): void {
    this.pago.receipt_image = null;
    this.imagenPreview.set(null);
    const fileInput = document.querySelector('input[type="file"]') as HTMLInputElement;
    if (fileInput) fileInput.value = '';
  }

  onSubmit(): void {
    if (this.pago.amount <= 0) {
      alert('❌ El monto debe ser mayor a 0');
      return;
    }

    if (this.pago.user_id === 0) {
      alert('❌ Selecciona un cliente válido');
      return;
    }

    if (!this.pago.rental_id) {
      alert('❌ Selecciona un alquiler válido');
      return;
    }

    // 🔥 OBJETO LIMPIO PARA BACKEND
    const pagoFinal: any = {
      amount: this.pago.amount,
      payment_date: this.pago.payment_date,
      payment_method: this.pago.payment_method,
      user_id: this.pago.user_id,
      reference: this.pago.reference,
      status: this.pago.status,
      receipt_image: this.pago.receipt_image,
      rental_id: String(this.pago.rental_id) // ✅ Convertir a string
    };

    console.log('💾 Guardando pago:', pagoFinal);
    this.dialogRef?.close(pagoFinal);
  }

  onCancel(): void {
    this.dialogRef?.close(undefined);
  }
}
