import { Component, OnInit, ChangeDetectorRef, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { DialogRef, DIALOG_DATA } from '@angular/cdk/dialog';
import { Vestido } from '../vestidos.store/vestidos.store';
import { UploadService } from '../../../../services/upload';

@Component({
  selector: 'app-vestidos-form',
  imports: [CommonModule, ReactiveFormsModule, FormsModule],
  templateUrl: './vestidos.form.html',
  styleUrls: ['./vestidos.form.scss']
})
export class VestidosForm implements OnInit {
  vestidoForm!: FormGroup;

  // ✅ USO DEL NUEVO SISTEMA DE INYECCIÓN
  private fb = inject(FormBuilder);
  private uploadService = inject(UploadService);
  private cdr = inject(ChangeDetectorRef);
  public dialogRef = inject(DialogRef<Partial<Vestido> | undefined>, { optional: true });
  public data = inject(DIALOG_DATA, { optional: true }) as { vestido: Vestido | null };

  tallas = ['XS', 'S', 'M', 'L', 'XL', 'XXL'];
  tallasSeleccionadas: string[] = [];

  categorias = [
    'Casual',
    'Formal',
    'Fiesta',
    'Cóctel',
    'Novia',
    'Quinceañera',
    'Elegante'
  ];

  colorOptions = [
    { nombre: 'Negro', value: '#000000' },
    { nombre: 'Blanco', value: '#FFFFFF' },
    { nombre: 'Rojo', value: '#E53935' },
    { nombre: 'Rosa', value: '#EC407A' },
    { nombre: 'Púrpura', value: '#8E24AA' },
    { nombre: 'Azul Oscuro', value: '#1565C0' },
    { nombre: 'Azul Claro', value: '#0097A7' },
    { nombre: 'Verde', value: '#00796B' },
    { nombre: 'Verde Claro', value: '#43A047' },
    { nombre: 'Amarillo', value: '#FBC02D' },
    { nombre: 'Naranja', value: '#F57C00' },
    { nombre: 'Marrón', value: '#6D4C41' },
    { nombre: 'Gris Oscuro', value: '#424242' },
    { nombre: 'Gris', value: '#757575' },
    { nombre: 'Gris Claro', value: '#BDBDBD' },
    { nombre: 'Dorado', value: '#C4A747' },
    { nombre: 'Plata', value: '#C0C0C0' },
    { nombre: 'Beige', value: '#D7CCC8' },
    { nombre: 'Coral', value: '#FF7043' },
    { nombre: 'Turquesa', value: '#26C6DA' },
  ];

  coloresPersonalizados: string[] = [];
  nuevoColorPersonalizado = '';

  imagenPreview: string | null = null;
  archivoImagen: File | null = null;
  uploadingImage = false;

  ngOnInit(): void {
    this.initForm();

    if (this.data?.vestido) {
      this.vestidoForm.patchValue({
        nombre: this.data.vestido.name,
        categoria: this.data.vestido.categoria,
        descripcion: this.data.vestido.description,
        color: this.data.vestido.color && this.data.vestido.color !== ''
          ? this.data.vestido.color
          : '#1a1a1a',
        precio: this.data.vestido.rental_price,
        cantidad: this.data.vestido.quantity || 1,
        imagen: this.data.vestido.imagen
      });

      if (this.data.vestido.size && Array.isArray(this.data.vestido.size)) {
        this.tallasSeleccionadas = [...this.data.vestido.size];
      }

      if (this.data.vestido.colors && Array.isArray(this.data.vestido.colors)) {
        const colorPrincipal = this.data.vestido.color;
        this.coloresPersonalizados = this.data.vestido.colors.filter(c => c !== colorPrincipal);
      }

      if (this.data.vestido.imagen) {
        this.imagenPreview = `http://localhost:3000${this.data.vestido.imagen}`;
      }
    }
  }

  initForm(): void {
    this.vestidoForm = this.fb.group({
      nombre: ['', Validators.required],
      categoria: ['', Validators.required],
      descripcion: [''],
      color: ['#1a1a1a', Validators.required],
      precio: [0, [Validators.required, Validators.min(0)]],
      cantidad: [1, [Validators.required, Validators.min(1)]],
      imagen: ['']
    });
  }

  getAllColors(): { nombre: string; value: string; custom?: boolean }[] {
    const coloresConCustom = this.coloresPersonalizados.map(color => ({
      nombre: color,
      value: color,
      custom: true
    }));
    return [...this.colorOptions, ...coloresConCustom];
  }

  getColorName(colorValue: string): string {
    const color = this.getAllColors().find(c => c.value === colorValue);
    return color ? color.nombre : colorValue || 'Sin color';
  }

  selectColor(colorValue: string): void {
    this.vestidoForm.patchValue({ color: colorValue });
  }

  addColorPersonalizado(): void {
    if (!this.nuevoColorPersonalizado || this.nuevoColorPersonalizado.trim() === '') {
      alert('⚠️ Por favor selecciona un color válido');
      return;
    }

    const hexRegex = /^#([A-Fa-f0-9]{6}|[A-Fa-f0-9]{3})$/;
    if (!hexRegex.test(this.nuevoColorPersonalizado)) {
      alert('⚠️ El color debe ser un código hexadecimal válido (#RRGGBB)');
      return;
    }

    if (this.coloresPersonalizados.length >= 3) {
      alert('⚠️ Máximo 3 colores personalizados permitidos');
      return;
    }

    if (this.coloresPersonalizados.includes(this.nuevoColorPersonalizado)) {
      alert('⚠️ Este color ya está agregado');
      return;
    }

    this.coloresPersonalizados.push(this.nuevoColorPersonalizado);
    console.log('✅ Color agregado:', this.nuevoColorPersonalizado);
    this.nuevoColorPersonalizado = '';
    this.cdr.detectChanges();
  }

  removeColorPersonalizado(index: number): void {
    this.coloresPersonalizados.splice(index, 1);
    console.log('🗑️ Color removido');
    this.cdr.detectChanges();
  }

  onFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;

    if (input.files && input.files[0]) {
      const file = input.files[0];

      if (!file.type.startsWith('image/')) {
        alert('❌ Por favor selecciona una imagen válida');
        return;
      }

      if (file.size > 10 * 1024 * 1024) {
        alert('❌ La imagen no debe superar 10MB');
        return;
      }

      console.log('📤 Subiendo archivo:', {
        name: file.name,
        type: file.type,
        size: file.size
      });

      this.archivoImagen = file;
      this.uploadingImage = true;

      const reader = new FileReader();
      reader.onload = (e) => {
        this.imagenPreview = e.target?.result as string;
        this.cdr.detectChanges();
      };
      reader.readAsDataURL(file);

      const formData = new FormData();
      formData.append('file', file, file.name);

      this.uploadService.uploadImage(formData).subscribe({
        next: (response) => {
          console.log('✅ Imagen subida exitosamente:', response);
          this.imagenPreview = `http://localhost:3000${response.url}`;
          this.vestidoForm.patchValue({ imagen: response.url });
          this.uploadingImage = false;
          this.cdr.detectChanges();
        },
        error: (err) => {
          console.error('❌ Error al subir imagen:', err);
          alert(`Error al subir la imagen: ${err.error?.message || 'Error desconocido'}`);
          this.imagenPreview = null;
          this.uploadingImage = false;
          this.cdr.detectChanges();
        }
      });
    }
  }

  removeImage(event: Event): void {
    event.stopPropagation();
    this.imagenPreview = null;
    this.archivoImagen = null;
    this.vestidoForm.patchValue({ imagen: '' });
  }

  onTallaChange(event: any, talla: string): void {
    if (event.target.checked) {
      if (!this.tallasSeleccionadas.includes(talla)) {
        this.tallasSeleccionadas.push(talla);
      }
    } else {
      const index = this.tallasSeleccionadas.indexOf(talla);
      if (index > -1) {
        this.tallasSeleccionadas.splice(index, 1);
      }
    }
  }

  onSubmit(): void {
    if (this.vestidoForm.valid && this.tallasSeleccionadas.length > 0) {
      const color = this.vestidoForm.value.color;

      if (!color || color.trim() === '') {
        alert('⚠️ Por favor selecciona un color para el vestido');
        return;
      }

      const todosLosColores: string[] = [];

      if (color && color.trim() !== '') {
        todosLosColores.push(color);
      }

      if (this.coloresPersonalizados && Array.isArray(this.coloresPersonalizados)) {
        for (const colorPersonalizado of this.coloresPersonalizados) {
          if (colorPersonalizado && colorPersonalizado.trim() !== '' && !todosLosColores.includes(colorPersonalizado)) {
            todosLosColores.push(colorPersonalizado);
          }
        }
      }

      const formData: any = {
        nombre: this.vestidoForm.value.nombre,
        categoria: this.vestidoForm.value.categoria,
        descripcion: this.vestidoForm.value.descripcion,
        color: color,
        colors: todosLosColores,
        precio: this.vestidoForm.value.precio,
        cantidad: this.vestidoForm.value.cantidad,
        imagen: this.vestidoForm.value.imagen,
        size: this.tallasSeleccionadas
      };

      console.log('📦 FormData COMPLETO:', formData);

      this.dialogRef?.close(formData);
    } else {
      alert('❌ Debes seleccionar al menos una talla');
    }
  }

  onCancel(): void {
    this.dialogRef?.close(undefined);
  }

  get f() {
    return this.vestidoForm.controls;
  }

  get isEditMode(): boolean {
    return !!this.data?.vestido;
  }
}
