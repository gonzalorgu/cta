import { Component, signal } from '@angular/core';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';

@Component({
  selector: 'app-confections-f-s',
  imports: [ReactiveFormsModule,],
  templateUrl: './confections-f-s.html',
  styleUrl: './confections-f-s.scss'
})
export class ConfectionsFS {

 mgUrl = signal('assets/tu-imagen.jpg'); // Cambia la ruta a tu foto
  submitting = signal(false);
  orderForm: FormGroup;
  selectedFile: File | null = null;

  constructor(private fb: FormBuilder) {
    this.orderForm = this.fb.group({
      nombre: ['', Validators.required],
      correo: ['', [Validators.required, Validators.email]],
      celular: ['', [Validators.required, Validators.pattern('^[0-9\\s\\-+()]{7,15}$')]],
      mensaje: [''],
    });
  }

  hasError(field: string): boolean {
    const control = this.orderForm.get(field);
    return !!(control && control.invalid && (control.dirty || control.touched));
  }

  onFileSelected(event: any) {
    const file = event.target.files[0];
    this.selectedFile = file || null;
  }

  submitOrder() {
    if (this.orderForm.invalid) return;
    this.submitting.set(true);
    setTimeout(() => {
      this.submitting.set(false);
      alert('Formulario enviado correctamente');
      this.orderForm.reset();
      this.selectedFile = null;
    }, 1300);
  }
}