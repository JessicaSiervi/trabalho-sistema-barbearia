import { BadRequestException, Controller, Get, Post, Body, Patch, Param, Delete, Query, ParseIntPipe } from '@nestjs/common';
import { AgendamentosService } from './agendamentos.service.js';
import { CreateAgendamentoDto } from './dto/create-agendamento.dto.js';
import { EmpresaId } from '../common/empresa-id.decorator.js';
import { UpdateStatusDto } from './dto/update-status.dto.js';
import { UpdateAgendamentoDto } from './dto/update-agendamento.dto.js';
import { AgendaQueryDto } from './dto/agenda-query.dto.js';

@Controller('agendamentos')
export class AgendamentosController {
  constructor(private readonly agendamentosService: AgendamentosService) { }

  @Post()
  create(@EmpresaId() empresaId: number, @Body() dto: CreateAgendamentoDto) {
    return this.agendamentosService.create(empresaId, dto);
  }

  @Get('resumo')
  resumo(@EmpresaId() empresaId: number) {
    return this.agendamentosService.resumo(empresaId);
  }

  @Get('disponibilidade')
  disponibilidade(
    @EmpresaId() empresaId: number,
    @Query('profissionalId', ParseIntPipe) profissionalId: number,
    @Query('data') data: string,
    @Query('servicoIds') servicoIds: string,
  ) {
    if (typeof data !== 'string' || !data) {
      throw new BadRequestException('Informe a data no formato AAAA-MM-DD');
    }
    if (typeof servicoIds !== 'string' || !servicoIds) {
      throw new BadRequestException('Informe ao menos um serviço');
    }

    const valores = servicoIds.split(',');
    const ids = valores.map(Number);
    if (valores.some((valor, index) => !/^[1-9]\d*$/.test(valor) || !Number.isSafeInteger(ids[index]))) {
      throw new BadRequestException('servicoIds deve conter identificadores inteiros positivos separados por vírgula');
    }

    return this.agendamentosService.disponibilidade(empresaId, profissionalId, data, ids);
  }

  @Get()
  findAll(@EmpresaId() empresaId: number, @Query() query: AgendaQueryDto) {
    return this.agendamentosService.findAll(empresaId, query);
  }

  @Get(':id')
  findOne(@EmpresaId() empresaId: number, @Param('id', ParseIntPipe) id: number) {
    return this.agendamentosService.findOne(empresaId, id);
  }

  @Patch(':id')
  update(
    @EmpresaId() empresaId: number,
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateAgendamentoDto
  ) {
    return this.agendamentosService.update(empresaId, id, dto);
  }

  @Patch(':id/status')
  atualizarStatus(
    @EmpresaId() empresaId: number,
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateStatusDto
  ) {
    return this.agendamentosService.atualizarStatus(empresaId, id, dto);
  }

  @Delete(':id')
  remove(@EmpresaId() empresaId: number, @Param('id', ParseIntPipe) id: number) {
    return this.agendamentosService.remove(empresaId, id);
  }
}
