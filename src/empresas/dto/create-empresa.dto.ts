import { Transform } from 'class-transformer'
import { IsNotEmpty, IsOptional, IsString, Matches, MaxLength } from 'class-validator'

const normalizarCnpj = ({ value }: { value: unknown }) => {
    return typeof value === 'string' ? value.trim().replace(/[./-]/g, '').toUpperCase() : value
}

export class CreateEmpresaDto {
    @Transform(({ value }) => typeof value === 'string' ? value.trim() : value)
    @IsString()
    @IsNotEmpty()
    @MaxLength(191)
    nome: string;

    @Transform(normalizarCnpj)
    @IsString()
    @Matches(/^[A-Z0-9]{12}\d{2}$/, {
        message: "CNPJ deve ter 12 letras ou números seguidos de 2 dígitos"
    })
    @MaxLength(14)
    cnpj: string;

    @IsOptional()
    @IsString()
    @MaxLength(191)
    telefone?: string;

    @IsOptional()
    @IsString()
    @MaxLength(191)
    endereco?: string;
}
