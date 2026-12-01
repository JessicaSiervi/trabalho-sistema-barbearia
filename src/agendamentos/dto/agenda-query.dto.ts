import { Type } from "class-transformer";
import { IsInt, IsOptional, Matches } from "class-validator";

export class AgendaQueryDto {
    @Type(() => Number)
    @IsOptional()
    @IsInt()
    profissionalId?: number;

    @IsOptional()
    @Matches(/^\d{4}-\d{2}-\d{2}$/, {
        message: "data deve estar no formato AAAA-MM-DD",
    })
    data?: string;

    @IsOptional()
    @IsInt()
    @Type(() => Number)
    clienteId?: number;

    @IsOptional()
    @Matches(/^(AGENDADO|CONCLUIDO|CANCELADO|FALTOU)$/, {
        message: "status deve ser AGENDADO, CONCLUIDO, CANCELADO ou FALTOU",
    })
    status?: 'AGENDADO' | 'CONCLUIDO' | 'CANCELADO' | 'FALTOU';

    @IsOptional()
    @Matches(/^\d{4}-\d{2}-\d{2}$/, { message: "dataInicio deve estar no formato AAAA-MM-DD" })
    dataInicio?: string;

    @IsOptional()
    @Matches(/^\d{4}-\d{2}-\d{2}$/, { message: "dataFim deve estar no formato AAAA-MM-DD" })
    dataFim?: string;
}