import { ArgumentsHost, Catch, ExceptionFilter, HttpStatus } from '@nestjs/common';
import { Response } from 'express';
import { Prisma } from '../../generated/prisma/client.js';

/**
 * Exception filter = penangkap error.
 * Error dari Prisma (kode P2xxx) diubah menjadi respons HTTP yang jelas,
 * sehingga detail internal database tidak bocor ke pengguna.
 */
@Catch(Prisma.PrismaClientKnownRequestError)
export class PrismaExceptionFilter implements ExceptionFilter {
  catch(exception: Prisma.PrismaClientKnownRequestError, host: ArgumentsHost) {
    const res = host.switchToHttp().getResponse<Response>();

    const map: Record<string, [number, string]> = {
      P2002: [HttpStatus.CONFLICT, 'Data sudah ada (duplikat)'],
      P2003: [HttpStatus.BAD_REQUEST, 'Data terkait tidak ditemukan'],
      P2025: [HttpStatus.NOT_FOUND, 'Data tidak ditemukan'],
    };
    const [statusCode, message] = map[exception.code] ?? [HttpStatus.INTERNAL_SERVER_ERROR, 'Terjadi kesalahan pada database'];

    res.status(statusCode).json({ statusCode, message });
  }
}
