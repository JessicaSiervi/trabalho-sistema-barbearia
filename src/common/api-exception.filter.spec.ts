import { ArgumentsHost, HttpException, Logger } from '@nestjs/common';
import type { Request, Response } from 'express';
import { ApiExceptionFilter } from './api-exception.filter.js';

describe('ApiExceptionFilter', () => {
  function createHost() {
    const response = {
      status: vi.fn().mockReturnThis(),
      json: vi.fn(),
    };
    const request = { method: 'GET', originalUrl: '/clientes' };
    const host = {
      switchToHttp: () => ({
        getResponse: () => response,
        getRequest: () => request,
      }),
    } as unknown as ArgumentsHost;

    return { host, request: request as Request, response: response as unknown as Response };
  }

  it('does not expose internal error details in server responses', () => {
    const logger = vi.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);
    const { host, response } = createHost();
    const filter = new ApiExceptionFilter();

    filter.catch(new Error('database password should not be exposed'), host);

    expect(response.status).toHaveBeenCalledWith(500);
    expect(response.json).toHaveBeenCalledWith(expect.objectContaining({
      statusCode: 500,
      message: 'Erro interno do servidor',
      path: '/clientes',
    }));
    expect(logger).toHaveBeenCalledOnce();
    logger.mockRestore();
  });

  it('preserves client-facing messages for HTTP exceptions', () => {
    const { host, response } = createHost();
    const filter = new ApiExceptionFilter();

    filter.catch(new HttpException({ message: ['Campo inválido'] }, 400), host);

    expect(response.status).toHaveBeenCalledWith(400);
    expect(response.json).toHaveBeenCalledWith(expect.objectContaining({
      statusCode: 400,
      message: ['Campo inválido'],
    }));
  });
});
