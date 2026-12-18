import { IsString, Matches, MaxLength, MinLength } from 'class-validator';

/** Aturan password: minimal 8 karakter, mengandung huruf dan angka. */
export const PASSWORD_RULE = /^(?=.*[A-Za-z])(?=.*\d).{8,72}$/;
export const PASSWORD_MESSAGE = 'Password minimal 8 karakter dan harus mengandung huruf dan angka';

export class UpdateProfileDto {
  @IsString()
  @MinLength(2, { message: 'Nama minimal 2 karakter' })
  @MaxLength(100)
  name!: string;
}

export class ChangePasswordDto {
  @IsString()
  @MinLength(1, { message: 'Password lama wajib diisi' })
  currentPassword!: string;

  @IsString()
  @Matches(PASSWORD_RULE, { message: PASSWORD_MESSAGE })
  newPassword!: string;
}
