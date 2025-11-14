import { Component } from '@angular/core';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';

@Component({
  selector: 'app-confections-nv',
  imports: [ReactiveFormsModule,],
  templateUrl: './confections-nv.html',
  styleUrl: './confections-nv.scss'
})
export class ConfectionsNv {
 imgUrl = 'assets/novia.jpg'; // Cambia la ruta a tu imagen real
  loading = false;

  presupuestos = ['1000 a 1500', '1500 a 2000', '2000 a 3000', 'Más de 3000'];
  relacionesNovia = ['Mamá', 'Papá', 'Hermana', 'Amiga', 'Otra'];

  weddingForm: FormGroup;
  selectedFile: File | null = null;

  constructor(private fb: FormBuilder) {
    this.weddingForm = this.fb.group({
      nombre: ['', Validators.required],
      celular: ['', Validators.required],
      direccion: ['', Validators.required],
      fechaEvento: ['', Validators.required],
      presupuesto: ['', Validators.required],
      relacionNovia: ['', Validators.required],
      infoAdicional: ['']
    });
  }

  hasError(field: string): boolean {
    const control = this.weddingForm.get(field);
    return !!(control && control.invalid && (control.dirty || control.touched));
  }

  onFileSelected(event: any) {
    const file = event.target.files[0];
    this.selectedFile = file || null;
  }

  submitWeddingForm() {
    if (this.weddingForm.invalid) return;
    this.loading = true;
    setTimeout(() => {
      this.loading = false;
      alert('Formulario enviado correctamente');
      this.weddingForm.reset();
      this.selectedFile = null;
    }, 1400);
  }
}
