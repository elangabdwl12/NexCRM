import { IsEmail, IsString, MaxLength, MinLength } from 'class-validator';

/**
 * DTO (Data Transfer Object) = bentuk data yang boleh dikirim ke API.
 * Dekorator class-validator memeriksa input secara otomatis
 * (lewat ValidationPipe di main.ts). Input salah → 400 Bad Request.
 */
export class LoginDto {
  @IsEmail({}, { message: 'Format email tidak valid' })
  @MaxLength(254)
  email!: string;

  @IsString()
  @MinLength(6, { message: 'Password minimal 6 karakter' })
  @MaxLength(128) // bcrypt hanya membaca 72 byte; batasi agar input raksasa tidak membebani server
  password!: string;
}
