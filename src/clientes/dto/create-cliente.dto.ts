import { Transform } from 'class-transformer';
import { IsNotEmpty, IsOptional, IsString, Matches, MaxLength } from 'class-validator';

export class CreateClienteDto {
    @Transform(({ value }) => typeof value === 'string' ? value.trim() : value)
    @IsString()
    @IsNotEmpty()
    @MaxLength(191)
    nome: string;

    @IsString()
    @Matches(/^\d{10,11}$/, {
        message: 'Telefone deve ter DDD + Número, só dígitos (10 ou 11)'
    })
    telefone: string;

    @IsOptional()
    @IsString()
    @Matches(/^\d{11}$/, { message: 'CPF deve conter 11 dígitos' })
    cpf?: string;
}
