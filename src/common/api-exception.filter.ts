import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import type { Request, Response } from 'express';
import { Prisma } from '../generated/prisma/client.js';

@Catch()
export class ApiExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(ApiExceptionFilter.name);

  catch(exception: unknown, host: ArgumentsHost) {
    const context = host.switchToHttp();
    const response = context.getResponse<Response>();
    const request = context.getRequest<Request>();
    const prismaError = exception instanceof Prisma.PrismaClientKnownRequestError
      ? this.mapPrismaError(exception)
      : undefined;
    const status = prismaError?.status ?? (
      exception instanceof HttpException
        ? exception.getStatus()
        : HttpStatus.INTERNAL_SERVER_ERROR
    );
    const exceptionResponse = exception instanceof HttpException
      ? exception.getResponse()
      : null;
    const exceptionMessage = typeof exceptionResponse === 'object' && exceptionResponse !== null
      ? (exceptionResponse as { message?: string | string[] }).message
      : typeof exceptionResponse === 'string'
        ? exceptionResponse
        : undefined;
    const message = status >= HttpStatus.INTERNAL_SERVER_ERROR
      ? 'Erro interno do servidor'
      : prismaError?.message
        ?? exceptionMessage
        ?? 'Não foi possível concluir a operação';

    if (status >= HttpStatus.INTERNAL_SERVER_ERROR) {
      const detail = exception instanceof Error
        ? exception.stack ?? exception.message
        : String(exception);
      this.logger.error(`${request.method} ${request.originalUrl}`, detail);
    }

    response.status(status).json({
      statusCode: status,
      error: status >= HttpStatus.INTERNAL_SERVER_ERROR
        ? 'Erro interno do servidor'
        : 'Não foi possível concluir a operação',
      message,
      path: request.originalUrl,
    });
  }

  private mapPrismaError(error: Prisma.PrismaClientKnownRequestError) {
    switch (error.code) {
      case 'P2002':
        return { status: HttpStatus.CONFLICT, message: 'Já existe um registro com esses dados.' };
      case 'P2003':
      case 'P2014':
        return { status: HttpStatus.CONFLICT, message: 'A operação conflita com registros relacionados.' };
      case 'P2025':
        return { status: HttpStatus.NOT_FOUND, message: 'O registro solicitado não foi encontrado.' };
      case 'P2034':
        return { status: HttpStatus.CONFLICT, message: 'Os dados foram alterados durante a operação. Tente novamente.' };
      default:
        return undefined;
    }
  }
}
