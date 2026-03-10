import { Component, OnInit } from '@angular/core';
import { ArchivoService, ArchivoListItem, VerificacionResponse } from '../../core/services/archivo.service';

@Component({
  selector: 'app-archivos',
  templateUrl: './archivos.component.html',
  styleUrls: ['./archivos.component.scss']
})
export class ArchivosComponent implements OnInit {

  archivos: ArchivoListItem[] = [];
  loading = false;
  uploading = false;
  mensaje = '';
  mensajeError = '';
  ultimoHash = '';
  verificacion: VerificacionResponse | null = null;

  constructor(private archivoService: ArchivoService) {}

  ngOnInit(): void {
    this.cargarArchivos();
  }

  cargarArchivos(): void {
    this.loading = true;
    this.archivoService.listarMisArchivos().subscribe({
      next: (data: ArchivoListItem[]) => {
        this.archivos = data;
        this.loading = false;
      },
      error: () => {
        this.mensajeError = 'Error al cargar archivos';
        this.loading = false;
      }
    });
  }

  onFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (!input.files || input.files.length === 0) return;

    const file = input.files[0];
    this.subirArchivo(file);
    input.value = '';
  }

  subirArchivo(file: File): void {
    this.uploading = true;
    this.mensaje = '';
    this.mensajeError = '';
    this.ultimoHash = '';

    this.archivoService.subirArchivo(file).subscribe({
      next: (response: any) => {
        this.mensaje = `Archivo "${response.nombreOriginal}" subido correctamente`;
        this.ultimoHash = response.hashSha256;
        this.uploading = false;
        this.cargarArchivos();
      },
      error: (err: any) => {
        this.mensajeError = err.error?.error || 'Error al subir el archivo';
        this.uploading = false;
      }
    });
  }

  verificarIntegridad(idArchivo: number): void {
    this.verificacion = null;
    this.archivoService.verificarIntegridad(idArchivo).subscribe({
      next: (result: VerificacionResponse) => {
        this.verificacion = result;
      },
      error: (err: any) => {
        this.mensajeError = err.error?.error || 'Error al verificar integridad';
      }
    });
  }

  formatSize(bytes: number): string {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(2) + ' MB';
  }
}
