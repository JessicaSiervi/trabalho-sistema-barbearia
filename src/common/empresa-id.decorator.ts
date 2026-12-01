import { BadRequestException, ExecutionContext, createParamDecorator } from '@nestjs/common';
import type { Request } from 'express';

export function parseEmpresaId(header: Request['headers']['x-empresa-id']): number {
    if (header === undefined) {
        throw new BadRequestException('Header x-empresa-id é obrigatório');
    }
    if (typeof header !== 'string' || !/^[1-9]\d*$/.test(header)) {
        throw new BadRequestException('Header x-empresa-id deve conter um identificador inteiro positivo');
    }

    const id = Number(header);
    if (!Number.isSafeInteger(id)) {
        throw new BadRequestException('Header x-empresa-id deve conter um identificador válido');
    }

    return id;
}

export const EmpresaId = createParamDecorator(
    (_data: unknown, ctx: ExecutionContext): number => {
        const request = ctx.switchToHttp().getRequest<Request>();
        return parseEmpresaId(request.headers['x-empresa-id']);
    });