import { Transform, Type } from 'class-transformer';
import { IsBoolean, IsInt, IsNotEmpty, IsNumber, IsOptional, IsPositive, IsString, MaxLength, Min } from 'class-validator';

export class CreateServicoDto {
    @Transform(({ value }) => typeof value === 'string' ? value.trim() : value)
    @IsString()
    @IsNotEmpty()
    @MaxLength(191)
    nome: string;

    @Type(() => Number)
    @IsNumber({ maxDecimalPlaces: 2 })
    @IsPositive()
    preco: number;

    @IsInt()
    @Min(5)
    duracaoMin: number;

    @IsOptional()
    @IsString()
    @MaxLength(191)
    descricao?: string;

    @IsOptional()
    @IsBoolean()
    ativo?: boolean;
}
