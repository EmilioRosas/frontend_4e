import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';

export interface ArchivoResponse {
  idArchivo: number;
  nombreOriginal: string;
  hashSha256: string;
  tamano: number;
  tipoMime: string;
  fechaSubida: string;
}

export interface ArchivoListItem {
  idArchivo: number;
  nombreOriginal: string;
  nombreAlmacenado: string;
  hashSha256: string;
  tamano: number;
  tipoMime: string;
  fechaSubida: string;
  idUsuario: number;
}

export interface VerificacionResponse {
  idArchivo: number;
  nombreOriginal: string;
  hashRegistrado: string;
  hashActual: string;
  integro: boolean;
}

@Injectable({
  providedIn: 'root'
})
export class ArchivoService {

  constructor(private http: HttpClient) {}

  subirArchivo(file: File): Observable<ArchivoResponse> {
    const formData = new FormData();
    formData.append('file', file);

    return this.http.post<ArchivoResponse>(
      `${environment.apiUrl}/archivos/subir`,
      formData,
      { withCredentials: true }
    );
  }

  listarMisArchivos(): Observable<ArchivoListItem[]> {
    return this.http.get<ArchivoListItem[]>(
      `${environment.apiUrl}/archivos/mis-archivos`,
      { withCredentials: true }
    );
  }

  verificarIntegridad(idArchivo: number): Observable<VerificacionResponse> {
    return this.http.get<VerificacionResponse>(
      `${environment.apiUrl}/archivos/verificar/${idArchivo}`,
      { withCredentials: true }
    );
  }
}
