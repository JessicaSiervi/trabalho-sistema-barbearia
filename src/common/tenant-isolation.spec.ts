import { NotFoundException } from '@nestjs/common';
import { AgendamentosService } from '../agendamentos/agendamentos.service.js';
import { ClientesService } from '../clientes/clientes.service.js';
import { EmpresasService } from '../empresas/empresas.service.js';
import { ProfissionaisService } from '../profissionais/profissionais.service.js';
import { ServicosService } from '../servicos/servicos.service.js';
import { PrismaService } from '../prisma/prisma.service.js';

const EMPRESA_ID = 27;
const OUTRA_EMPRESA_ID = 83;

function criarEmpresasService() {
  return {
    validarEmpresaAtiva: vi.fn().mockResolvedValue({ id: EMPRESA_ID }),
  } as unknown as EmpresasService;
}

describe('isolamento por empresa nos serviços', () => {
  it('inclui empresaId nas consultas de listas', async () => {
    const prisma = {
      cliente: { findMany: vi.fn().mockResolvedValue([]) },
      profissional: { findMany: vi.fn().mockResolvedValue([]) },
      servico: { findMany: vi.fn().mockResolvedValue([]) },
      agendamento: { findMany: vi.fn().mockResolvedValue([]) },
    } as unknown as PrismaService;
    const empresas = criarEmpresasService();

    await new ClientesService(prisma, empresas).findAll(EMPRESA_ID);
    await new ProfissionaisService(prisma, empresas).findAll(EMPRESA_ID, false);
    await new ServicosService(prisma, empresas).findAll(EMPRESA_ID);
    await new AgendamentosService(prisma, empresas).findAll(EMPRESA_ID, {});

    expect(prisma.cliente.findMany).toHaveBeenCalledWith(expect.objectContaining({
      where: expect.objectContaining({ empresaId: EMPRESA_ID }),
    }));
    expect(prisma.profissional.findMany).toHaveBeenCalledWith(expect.objectContaining({
      where: expect.objectContaining({ empresaId: EMPRESA_ID }),
    }));
    expect(prisma.servico.findMany).toHaveBeenCalledWith(expect.objectContaining({
      where: expect.objectContaining({ empresaId: EMPRESA_ID }),
    }));
    expect(prisma.agendamento.findMany).toHaveBeenCalledWith(expect.objectContaining({
      where: expect.objectContaining({ empresaId: EMPRESA_ID }),
    }));
  });

  it('não encontra registros de outra empresa por identificador', async () => {
    const prisma = {
      cliente: { findFirst: vi.fn().mockResolvedValue(null) },
      profissional: { findUnique: vi.fn().mockResolvedValue(null) },
      servico: { findUnique: vi.fn().mockResolvedValue(null) },
      agendamento: { findFirst: vi.fn().mockResolvedValue(null) },
    } as unknown as PrismaService;
    const empresas = criarEmpresasService();

    await expect(new ClientesService(prisma, empresas).findOne({
      id: 14,
      empresaId: OUTRA_EMPRESA_ID,
    })).rejects.toBeInstanceOf(NotFoundException);
    await expect(new ProfissionaisService(prisma, empresas).findOne(OUTRA_EMPRESA_ID, 14))
      .rejects.toBeInstanceOf(NotFoundException);
    await expect(new ServicosService(prisma, empresas).findOne(OUTRA_EMPRESA_ID, 14))
      .rejects.toBeInstanceOf(NotFoundException);
    await expect(new AgendamentosService(prisma, empresas).findOne(OUTRA_EMPRESA_ID, 14))
      .rejects.toBeInstanceOf(NotFoundException);

    expect(prisma.cliente.findFirst).toHaveBeenCalledWith({
      where: { id: 14, empresaId: OUTRA_EMPRESA_ID },
    });
    expect(prisma.profissional.findUnique).toHaveBeenCalledWith({
      where: { empresaId: OUTRA_EMPRESA_ID, id: 14 },
    });
    expect(prisma.servico.findUnique).toHaveBeenCalledWith({
      where: { empresaId: OUTRA_EMPRESA_ID, id: 14 },
    });
    expect(prisma.agendamento.findFirst).toHaveBeenCalledWith(expect.objectContaining({
      where: { id: 14, empresaId: OUTRA_EMPRESA_ID },
    }));
  });

  it('mantém empresaId nos comandos de alteração e status', async () => {
    const cliente = { id: 14, empresaId: EMPRESA_ID, nome: 'Cliente', telefone: '31912345678' };
    const profissional = { id: 15, empresaId: EMPRESA_ID, nome: 'Profissional', ativo: true };
    const servico = {
      id: 16,
      empresaId: EMPRESA_ID,
      nome: 'Corte',
      descricao: null,
      preco: 40,
      duracaoMin: 30,
      ativo: true,
    };
    const prisma = {
      cliente: {
        findFirst: vi.fn().mockResolvedValue(cliente),
        update: vi.fn().mockResolvedValue(cliente),
      },
      profissional: {
        findUnique: vi.fn().mockResolvedValue(profissional),
        update: vi.fn().mockResolvedValue(profissional),
      },
      servico: {
        findUnique: vi.fn().mockResolvedValue(servico),
        update: vi.fn().mockResolvedValue(servico),
      },
      agendamento: {
        updateMany: vi.fn().mockResolvedValue({ count: 1 }),
        findFirst: vi.fn().mockResolvedValue({ id: 17, empresaId: EMPRESA_ID, status: 'CANCELADO' }),
      },
    } as unknown as PrismaService;
    const empresas = criarEmpresasService();

    await new ClientesService(prisma, empresas).update({
      id: cliente.id,
      empresaId: EMPRESA_ID,
      clienteData: { nome: 'Cliente atualizado' },
    });
    await new ProfissionaisService(prisma, empresas).update(EMPRESA_ID, profissional.id, { ativo: false });
    await new ServicosService(prisma, empresas).update(EMPRESA_ID, servico.id, { preco: 45 });
    await new AgendamentosService(prisma, empresas).atualizarStatus(EMPRESA_ID, 17, { status: 'CANCELADO' });

    expect(prisma.cliente.update).toHaveBeenCalledWith(expect.objectContaining({
      where: { id: cliente.id, empresaId: EMPRESA_ID },
    }));
    expect(prisma.profissional.update).toHaveBeenCalledWith(
      { where: { id: profissional.id, empresaId: EMPRESA_ID }, data: { ativo: false } },
    );
    expect(prisma.servico.update).toHaveBeenCalledWith(expect.objectContaining({
      where: { empresaId: EMPRESA_ID, id: servico.id },
    }));
    expect(prisma.agendamento.updateMany).toHaveBeenCalledWith({
      where: { id: 17, empresaId: EMPRESA_ID, status: 'AGENDADO' },
      data: { status: 'CANCELADO' },
    });
  });
});
