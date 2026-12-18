import { IsEmail, IsString, MinLength } from 'class-validator';

/**
 * DTO (Data Transfer Object) = bentuk data yang boleh dikirim ke API.
 * Dekorator class-validator memeriksa input secara otomatis
 * (lewat ValidationPipe di main.ts). Input salah → 400 Bad Request.
 */
export class LoginDto {
  @IsEmail({}, { message: 'Format email tidak valid' })
  email!: string;

  @IsString()
  @MinLength(6, { message: 'Password minimal 6 karakter' })
  password!: string;
}
