import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../environments/environment';

/**
 * Servicio de cifrado híbrido RSA + AES para proteger credenciales en tránsito.
 *
 * Flujo (Escenario 1 — IV independiente por sesión):
 * 1. Obtiene la clave pública RSA del auth server
 * 2. Genera una clave AES-256 aleatoria y un IV de 16 bytes (únicos por sesión de login)
 * 3. Cifra la contraseña con AES-CBC
 * 4. Cifra la clave AES con RSA-OAEP (SHA-256)
 * 5. Envía: { correo, encryptedPassword, encryptedKey, iv } (todo en Base64)
 */
@Injectable({
  providedIn: 'root'
})
export class CryptoService {

  private rsaPublicKey: CryptoKey | null = null;

  constructor(private http: HttpClient) {}

  /**
   * Obtiene la clave pública RSA del auth server y la importa para uso con Web Crypto API.
   */
  async loadPublicKey(): Promise<void> {
    const response = await this.http.get<{ publicKey: string }>(
      `${environment.authUrl}/api/auth/public-key`
    ).toPromise();

    const publicKeyBase64 = response!.publicKey;
    const publicKeyBytes = this.base64ToArrayBuffer(publicKeyBase64);

    this.rsaPublicKey = await crypto.subtle.importKey(
      'spki',
      publicKeyBytes,
      { name: 'RSA-OAEP', hash: 'SHA-256' },
      false,
      ['encrypt']
    );
  }

  /**
   * Cifra la contraseña con esquema híbrido RSA+AES.
   * Genera clave AES e IV aleatorios por cada llamada (por sesión de login).
   *
   * @returns { encryptedPassword, encryptedKey, iv } en Base64
   */
  async encryptPassword(password: string): Promise<{
    encryptedPassword: string;
    encryptedKey: string;
    iv: string;
  }> {
    if (!this.rsaPublicKey) {
      await this.loadPublicKey();
    }

    // 1. Generar clave AES-256 aleatoria (por sesión)
    const aesKey = await crypto.subtle.generateKey(
      { name: 'AES-CBC', length: 256 },
      true,
      ['encrypt']
    );

    // 2. Generar IV aleatorio de 16 bytes (por sesión)
    const iv = crypto.getRandomValues(new Uint8Array(16));

    // 3. Cifrar contraseña con AES-CBC
    const encodedPassword = new TextEncoder().encode(password);
    const encryptedPasswordBuffer = await crypto.subtle.encrypt(
      { name: 'AES-CBC', iv },
      aesKey,
      encodedPassword
    );

    // 4. Exportar clave AES en raw y cifrarla con RSA-OAEP
    const rawAesKey = await crypto.subtle.exportKey('raw', aesKey);
    const encryptedKeyBuffer = await crypto.subtle.encrypt(
      { name: 'RSA-OAEP' },
      this.rsaPublicKey!,
      rawAesKey
    );

    // 5. Convertir todo a Base64
    return {
      encryptedPassword: this.arrayBufferToBase64(encryptedPasswordBuffer),
      encryptedKey: this.arrayBufferToBase64(encryptedKeyBuffer),
      iv: this.arrayBufferToBase64(iv.buffer)
    };
  }

  private base64ToArrayBuffer(base64: string): ArrayBuffer {
    const binary = atob(base64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    return bytes.buffer;
  }

  private arrayBufferToBase64(buffer: ArrayBuffer): string {
    const bytes = new Uint8Array(buffer);
    let binary = '';
    for (let i = 0; i < bytes.length; i++) {
      binary += String.fromCharCode(bytes[i]);
    }
    return btoa(binary);
  }
}
