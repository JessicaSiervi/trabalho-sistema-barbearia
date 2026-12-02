import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { CreateAgendamentoDto } from './dto/create-agendamento.dto.js';
import { UpdateStatusDto } from './dto/update-status.dto.js';
import { UpdateAgendamentoDto } from './dto/update-agendamento.dto.js';
import { AgendaQueryDto } from './dto/agenda-query.dto.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { EmpresasService } from '../empresas/empresas.service.js';
import { Prisma } from '../generated/prisma/client.js';
import { validarHorarioAgendamento } from './regras-agendamento.js';

const DETALHES = {
  cliente: { select: { id: true, nome: true, telefone: true, cpf: true } },
  profissional: { select: { id: true, nome: true, ativo: true } },
  servicos: {
    include: {
      servico: { select: { id: true, nome: true, duracaoMin: true, preco: true, ativo: true } },
    },
  },
};

function parseDataLocal(data: string, campo: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(data)) {
    throw new BadRequestException(`${campo} deve estar no formato AAAA-MM-DD`);
  }

  const [ano, mes, dia] = data.split('-').map(Number);
  const resultado = new Date(ano, mes - 1, dia);
  if (
    Number.isNaN(resultado.getTime())
    || resultado.getFullYear() !== ano
    || resultado.getMonth() !== mes - 1
    || resultado.getDate() !== dia
  ) {
    throw new BadRequestException(`${campo} deve ser uma data válida`);
  }

  return resultado;
}

@Injectable()
export class AgendamentosService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly empresas: EmpresasService,
  ) {}

  async create(empresaId: number, dto: CreateAgendamentoDto) {
    await this.empresas.validarEmpresaAtiva(empresaId);

    const inicio = new Date(dto.inicio);
    if (Number.isNaN(inicio.getTime()) || inicio <= new Date()) {
      throw new BadRequestException('Informe uma data e horário futuros válidos');
    }

    try {
      return await this.prisma.$transaction(async (tx) => {
        const cliente = await tx.cliente.findFirst({
          where: { id: dto.clienteId, empresaId },
        });
        if (!cliente) throw new NotFoundException('Cliente não encontrado nesta empresa');

        const profissional = await tx.profissional.findFirst({
          where: { id: dto.profissionalId, empresaId },
        });
        if (!profissional) throw new NotFoundException('Profissional não encontrado nesta empresa');
        if (!profissional.ativo) throw new BadRequestException('Profissional inativo não recebe agendamentos');

        const servicos = await tx.servico.findMany({
          where: { id: { in: dto.servicoIds }, empresaId },
        });
        if (servicos.length !== dto.servicoIds.length) {
          throw new NotFoundException('Um ou mais serviços não pertencem a esta empresa');
        }
        if (servicos.some((servico) => !servico.ativo)) {
          throw new BadRequestException('Não é possível usar um serviço inativo');
        }

        const duracaoTotal = servicos.reduce((total, servico) => total + servico.duracaoMin, 0);
        const fim = new Date(inicio.getTime() + duracaoTotal * 60_000);
        validarHorarioAgendamento(inicio, fim);
        await this.validarConflito(tx, empresaId, dto.profissionalId, inicio, fim);

        return tx.agendamento.create({
          data: {
            inicio,
            fim,
            empresaId,
            clienteId: dto.clienteId,
            profissionalId: dto.profissionalId,
            servicos: {
              create: servicos.map((servico) => ({
                servicoId: servico.id,
                precoCobrado: servico.preco,
                nomeCobrado: servico.nome,
                duracaoCobrada: servico.duracaoMin,
              })),
            },
          },
          include: DETALHES,
        });
      }, { isolationLevel: 'Serializable' });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2034') {
        throw new ConflictException('Este horário acabou de ser reservado. Escolha outro horário disponível.');
      }
      throw error;
    }
  }

  async findAll(empresaId: number, query: AgendaQueryDto) {
    await this.empresas.validarEmpresaAtiva(empresaId);

    if (query.data && (query.dataInicio || query.dataFim)) {
      throw new BadRequestException('Use data ou o intervalo dataInicio/dataFim, não ambos');
    }

    const dataInicio = query.dataInicio ?? query.data;
    const dataFim = query.dataFim ?? query.data;
    if (dataInicio && dataFim && dataInicio > dataFim) {
      throw new BadRequestException('dataInicio deve ser anterior ou igual a dataFim');
    }

    const inicio = dataInicio ? parseDataLocal(dataInicio, 'dataInicio') : undefined;
    const fim = dataFim ? parseDataLocal(dataFim, 'dataFim') : undefined;
    fim?.setHours(23, 59, 59, 999);

    return this.prisma.agendamento.findMany({
      where: {
        empresaId,
        clienteId: query.clienteId,
        profissionalId: query.profissionalId,
        status: query.status,
        ...(inicio || fim ? { inicio: { gte: inicio, lte: fim } } : {}),
      },
      include: DETALHES,
      orderBy: { inicio: 'asc' },
    });
  }

  async findOne(empresaId: number, id: number) {
    await this.empresas.validarEmpresaAtiva(empresaId);
    const agendamento = await this.prisma.agendamento.findFirst({
      where: { id, empresaId },
      include: DETALHES,
    });
    if (!agendamento) throw new NotFoundException('Agendamento não encontrado nesta empresa');
    return agendamento;
  }

  async update(empresaId: number, id: number, dto: UpdateAgendamentoDto) {
    await this.empresas.validarEmpresaAtiva(empresaId);

    try {
      return await this.prisma.$transaction(async (tx) => {
        const atual = await tx.agendamento.findFirst({
          where: { id, empresaId },
          include: { servicos: true },
        });
        if (!atual) throw new NotFoundException('Agendamento não encontrado nesta empresa');
        if (atual.status !== 'AGENDADO') {
          throw new BadRequestException('Somente agendamentos pendentes podem ser editados');
        }

        const clienteId = dto.clienteId ?? atual.clienteId;
        const profissionalId = dto.profissionalId ?? atual.profissionalId;

        const cliente = await tx.cliente.findFirst({ where: { id: clienteId, empresaId } });
        if (!cliente) throw new NotFoundException('Cliente não encontrado nesta empresa');

        const profissional = await tx.profissional.findFirst({
          where: { id: profissionalId, empresaId },
        });
        if (!profissional) throw new NotFoundException('Profissional não encontrado nesta empresa');
        if (!profissional.ativo) throw new BadRequestException('Profissional inativo não recebe agendamentos');

        let servicos;
        if (dto.servicoIds) {
          servicos = await tx.servico.findMany({
            where: { id: { in: dto.servicoIds }, empresaId },
          });
          if (servicos.length !== dto.servicoIds.length) {
            throw new NotFoundException('Um ou mais serviços não pertencem a esta empresa');
          }
          if (servicos.some((servico) => !servico.ativo)) {
            throw new BadRequestException('Não é possível usar um serviço inativo');
          }
        } else {
          servicos = await tx.servico.findMany({
            where: { id: { in: atual.servicos.map((item) => item.servicoId) }, empresaId },
          });
        }

        const inicio = dto.inicio ? new Date(dto.inicio) : atual.inicio;
        if (Number.isNaN(inicio.getTime()) || inicio <= new Date()) {
          throw new BadRequestException('Informe uma data e horário futuros válidos');
        }
        const duracaoTotal = dto.servicoIds
          ? servicos.reduce((total, servico) => total + servico.duracaoMin, 0)
          : atual.servicos.reduce((total, item) => total + item.duracaoCobrada, 0);
        const fim = new Date(inicio.getTime() + duracaoTotal * 60_000);
        validarHorarioAgendamento(inicio, fim);
        await this.validarConflito(tx, empresaId, profissionalId, inicio, fim, id);

        if (dto.servicoIds) {
          await tx.agendamentoServico.deleteMany({ where: { agendamentoId: id } });
        }

        return tx.agendamento.update({
          where: { id, empresaId },
          data: {
            clienteId,
            profissionalId,
            inicio,
            fim,
            ...(dto.servicoIds ? {
              servicos: {
                create: servicos.map((servico) => ({
                  servicoId: servico.id,
                  precoCobrado: servico.preco,
                  nomeCobrado: servico.nome,
                  duracaoCobrada: servico.duracaoMin,
                })),
              },
            } : {}),
          },
          include: DETALHES,
        });
      }, { isolationLevel: 'Serializable' });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2034') {
        throw new ConflictException('Este agendamento foi alterado durante a operação. Tente novamente.');
      }
      throw error;
    }
  }

  async atualizarStatus(empresaId: number, id: number, dto: UpdateStatusDto) {
    await this.empresas.validarEmpresaAtiva(empresaId);
    const resultado = await this.prisma.agendamento.updateMany({
      where: { id, empresaId, status: 'AGENDADO' },
      data: { status: dto.status },
    });

    if (resultado.count === 0) {
      const existe = await this.prisma.agendamento.findFirst({
        where: { id, empresaId },
        select: { id: true },
      });
      if (!existe) throw new NotFoundException('Agendamento não encontrado nesta empresa');
      throw new BadRequestException('Este agendamento já recebeu uma situação final');
    }

    const atualizado = await this.prisma.agendamento.findFirst({
      where: { id, empresaId },
      include: DETALHES,
    });
    if (!atualizado) throw new NotFoundException('Agendamento não encontrado nesta empresa');
    return atualizado;
  }

  async remove(empresaId: number, id: number) {
    return this.atualizarStatus(empresaId, id, { status: 'CANCELADO' });
  }

  async disponibilidade(empresaId: number, profissionalId: number, data: string, servicoIds: number[]) {
    await this.empresas.validarEmpresaAtiva(empresaId);
    if (!Number.isSafeInteger(profissionalId) || profissionalId <= 0) {
      throw new BadRequestException('Informe um profissional válido');
    }
    if (
      !Array.isArray(servicoIds)
      || !servicoIds.length
      || servicoIds.some((id) => !Number.isSafeInteger(id) || id <= 0)
      || new Set(servicoIds).size !== servicoIds.length
    ) {
      throw new BadRequestException('Informe uma lista válida de serviços');
    }

    const inicioDia = parseDataLocal(data, 'data');
    const hoje = new Date();
    hoje.setHours(0, 0, 0, 0);
    if (inicioDia <= hoje) {
      throw new BadRequestException('Selecione uma data futura válida');
    }

    const profissional = await this.prisma.profissional.findFirst({
      where: { id: profissionalId, empresaId },
    });
    if (!profissional) throw new NotFoundException('Profissional não encontrado nesta empresa');
    if (!profissional.ativo) throw new BadRequestException('Profissional inativo não recebe agendamentos');

    const servicos = await this.prisma.servico.findMany({
      where: { id: { in: servicoIds }, empresaId, ativo: true },
    });
    if (servicos.length !== servicoIds.length) {
      throw new NotFoundException('Um ou mais serviços estão indisponíveis nesta empresa');
    }

    const duracao = servicos.reduce((total, servico) => total + servico.duracaoMin, 0);
    inicioDia.setHours(9, 0, 0, 0);
    const fimDia = new Date(inicioDia);
    fimDia.setHours(18, 0, 0, 0);

    const ocupados = await this.prisma.agendamento.findMany({
      where: {
        empresaId,
        profissionalId,
        status: 'AGENDADO',
        inicio: { lt: fimDia },
        fim: { gt: inicioDia },
      },
      select: { inicio: true, fim: true },
      orderBy: { inicio: 'asc' },
    });

    const disponiveis: string[] = [];
    for (let inicio = inicioDia.getTime(); inicio + duracao * 60_000 <= fimDia.getTime(); inicio += 30 * 60_000) {
      const candidatoInicio = new Date(inicio);
      const candidatoFim = new Date(inicio + duracao * 60_000);
      const ocupado = ocupados.some((item) =>
        candidatoInicio < item.fim && candidatoFim > item.inicio,
      );
      if (!ocupado) disponiveis.push(candidatoInicio.toISOString());
    }

    return { duracaoMin: duracao, horarios: disponiveis };
  }

  async resumo(empresaId: number) {
    await this.empresas.validarEmpresaAtiva(empresaId);
    const inicioDia = new Date();
    inicioDia.setHours(0, 0, 0, 0);
    const fimDia = new Date();
    fimDia.setHours(23, 59, 59, 999);

    const [pendentes, doDia, concluidos, cancelados, clientes, profissionais, proximos] = await Promise.all([
      this.prisma.agendamento.count({ where: { empresaId, status: 'AGENDADO' } }),
      this.prisma.agendamento.count({ where: { empresaId, inicio: { gte: inicioDia, lte: fimDia } } }),
      this.prisma.agendamento.count({ where: { empresaId, status: 'CONCLUIDO' } }),
      this.prisma.agendamento.count({ where: { empresaId, status: 'CANCELADO' } }),
      this.prisma.cliente.count({ where: { empresaId } }),
      this.prisma.profissional.count({ where: { empresaId, ativo: true } }),
      this.prisma.agendamento.findMany({
        where: {
          empresaId,
          status: 'AGENDADO',
          inicio: { gte: new Date() },
        },
        include: DETALHES,
        orderBy: { inicio: 'asc' },
        take: 10,
      }),
    ]);

    return { pendentes, doDia, concluidos, cancelados, clientes, profissionais, proximos };
  }

  private async validarConflito(
    tx: Prisma.TransactionClient,
    empresaId: number,
    profissionalId: number,
    inicio: Date,
    fim: Date,
    excluirId?: number,
  ) {
    const conflito = await tx.agendamento.findFirst({
      where: {
        empresaId,
        profissionalId,
        status: 'AGENDADO',
        id: excluirId ? { not: excluirId } : undefined,
        inicio: { lt: fim },
        fim: { gt: inicio },
      },
      include: DETALHES,
    });
    if (conflito) {
      throw new ConflictException('Este horário acabou de ser reservado. Escolha outro horário disponível.');
    }
  }
}
