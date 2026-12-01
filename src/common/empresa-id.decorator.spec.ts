import { BadRequestException } from '@nestjs/common';
import { parseEmpresaId } from './empresa-id.decorator.js';

describe('parseEmpresaId', () => {
  it('aceita somente identificador inteiro positivo seguro', () => {
    expect(parseEmpresaId('27')).toBe(27);
    expect(() => parseEmpresaId(undefined)).toThrow(BadRequestException);
    expect(() => parseEmpresaId('0x1')).toThrow(BadRequestException);
    expect(() => parseEmpresaId('1.5')).toThrow(BadRequestException);
    expect(() => parseEmpresaId('9007199254740992')).toThrow(BadRequestException);
    expect(() => parseEmpresaId(['27', '83'])).toThrow(BadRequestException);
  });
});
