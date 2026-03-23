import {
  ExceptionFilter,
  Catch,
  ArgumentsHost,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import type { Request, Response } from 'express';
import { ERROR_CODES } from '../constants/error-codes.js';

@Catch(Prisma.PrismaClientKnownRequestError)
export class PrismaExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(PrismaExceptionFilter.name);

  catch(exception: Prisma.PrismaClientKnownRequestError, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();

    let statusCode = HttpStatus.INTERNAL_SERVER_ERROR;
    let message = 'Database error';
    let errorCode = ERROR_CODES.DATABASE_ERROR;

    switch (exception.code) {
      // Unique constraint violation
      case 'P2002': {
        statusCode = HttpStatus.CONFLICT;
        const target = (exception.meta?.target as string[])?.join(', ') || 'field';
        message = `A record with this ${target} already exists`;
        errorCode = ERROR_CODES.DUPLICATE_ENTRY;
        break;
      }

      // Record not found
      case 'P2025': {
        statusCode = HttpStatus.NOT_FOUND;
        message =
          (exception.meta?.cause as string) || 'The requested record was not found';
        errorCode = ERROR_CODES.RESOURCE_NOT_FOUND;
        break;
      }

      // Foreign key constraint violation
      case 'P2003': {
        statusCode = HttpStatus.BAD_REQUEST;
        const field = (exception.meta?.field_name as string) || 'field';
        message = `Related record not found for ${field}`;
        errorCode = ERROR_CODES.RELATED_RESOURCE_NOT_FOUND;
        break;
      }

      // Record to delete/update not found
      case 'P2001': {
        statusCode = HttpStatus.NOT_FOUND;
        message = 'The record to update or delete does not exist';
        errorCode = ERROR_CODES.RESOURCE_NOT_FOUND;
        break;
      }

      // Value too long for column
      case 'P2000': {
        statusCode = HttpStatus.BAD_REQUEST;
        message = 'The provided value is too long for the field';
        errorCode = ERROR_CODES.INVALID_INPUT;
        break;
      }

      default: {
        this.logger.error(
          `Unhandled Prisma error: ${exception.code}`,
          exception.message,
        );
        message = 'An unexpected database error occurred';
        break;
      }
    }

    response.status(statusCode).json({
      statusCode,
      errorCode,
      message,
      meta: {
        timestamp: new Date().toISOString(),
        requestId: (request as any).requestId,
        path: request.url,
      },
    });
  }
}
