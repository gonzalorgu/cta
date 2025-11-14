import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { MaintenanceService } from '../../../../services/maintenance.service/maintenance.service';
import { DressService } from '../../../../services/dress';

@Component({
  selector: 'app-maintenance-create',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './maintenance-create.html',
  styleUrls: ['./maintenance-create.scss']
})
export class MaintenanceCreate implements OnInit {
  private fb = inject(FormBuilder);
  private maintenanceService = inject(MaintenanceService);
  private dressService = inject(DressService);
  private router = inject(Router);

  maintenanceForm!: FormGroup;
  dresses = signal<any[]>([]);
  loading = signal(false);
  error = signal<string | null>(null);
  success = signal(false);

  tiposMantenimiento = [
    { value: 'lavado', label: 'Lavado' },
    { value: 'reparacion', label: 'Reparación' },
    { value: 'limpieza_profunda', label: 'Limpieza Profunda' },
    { value: 'ajuste', label: 'Ajuste' }
  ];

  estadosMantenimiento = [
    { value: 'pendiente', label: 'Pendiente' },
    { value: 'en_proceso', label: 'En Proceso' },
    { value: 'completado', label: 'Completado' },
    { value: 'cancelado', label: 'Cancelado' }
  ];

  ngOnInit(): void {
    this.initForm();
    this.loadDresses();
  }

  initForm(): void {
    this.maintenanceForm = this.fb.group({
      dressId: ['', Validators.required],
      tipo: ['lavado', Validators.required],
      estado: ['pendiente'],
      observaciones: [''],
      costo: [''],
      fechaInicio: [''],
      fechaFin: ['']
    });
  }

  loadDresses(): void {
    this.dressService.getAllDresses().subscribe({
      next: (data) => {
        this.dresses.set(data);
      },
      error: (err) => {
        console.error('Error al cargar vestidos:', err);
      }
    });
  }

  onDressChange(event: any): void {
    const dressId = event.target.value;
    const selectedDress = this.dresses().find(d => d.id === dressId);

    if (selectedDress) {
      // Autocompletar campos del vestido seleccionado si es necesario
    }
  }

onSubmit(): void {
  if (this.maintenanceForm.invalid) {
    this.error.set('Por favor complete los campos obligatorios');
    return;
  }

  this.loading.set(true);
  this.error.set(null);

  const dressId = Number(this.maintenanceForm.value.dressId);
  const selectedDress = this.dresses().find(d => d.id === dressId);

  if (!selectedDress) {
    this.error.set('Error: No se encontró el vestido seleccionado');
    this.loading.set(false);
    return;
  }

  // ✅ CAMBIAR: null → undefined
  let foto: string | undefined = undefined;

  if (selectedDress.images && Array.isArray(selectedDress.images) && selectedDress.images.length > 0) {
    foto = selectedDress.images[0];
  } else if (selectedDress.imagen) {
    foto = selectedDress.imagen;
  }

  const maintenanceData = {
    dressId: String(dressId),
    dressNombre: selectedDress.name,
    foto: foto, // ✅ Ahora es string | undefined
    tipo: this.maintenanceForm.value.tipo,
    estado: this.maintenanceForm.value.estado || 'pendiente',
    observaciones: this.maintenanceForm.value.observaciones || undefined,
    costo: this.maintenanceForm.value.costo ? parseFloat(this.maintenanceForm.value.costo) : undefined,
    fechaInicio: this.maintenanceForm.value.fechaInicio || undefined,
    fechaFin: this.maintenanceForm.value.fechaFin || undefined
  };

  this.maintenanceService.createMaintenance(maintenanceData).subscribe({
    next: () => {
      this.success.set(true);
      this.loading.set(false);
      setTimeout(() => {
        this.router.navigate(['/admin/mantenimiento']);
      }, 1500);
    },
    error: (err) => {
      this.error.set('Error al crear el mantenimiento');
      this.loading.set(false);
      console.error(err);
    }
  });
}


  cancel(): void {
    this.router.navigate(['/admin/mantenimiento']);
  }
}
