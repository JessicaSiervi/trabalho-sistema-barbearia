import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { CreateClienteDto } from './dto/create-cliente.dto.js';
import { UpdateClienteDto } from './dto/update-cliente.dto.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { EmpresasService } from '../empresas/empresas.service.js';

@Injectable()
export class ClientesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly empresas: EmpresasService
  ) { }

  async create(empresaId: number, dto: CreateClienteDto) {
    await this.empresas.validarEmpresaAtiva(empresaId);
    await this.validaTelefoneDisponivel(empresaId, dto.telefone);
    await this.validaCpfDisponivel(empresaId, dto.cpf);

    return this.prisma.cliente.create({
      data: { ...dto, empresaId }
    })

  }

  async findAll(empresaId: number, busca?: string) {
    await this.empresas.validarEmpresaAtiva(empresaId);

    return this.prisma.cliente.findMany({
      where: {
        empresaId,
        ...(busca ? {
          OR: [
            { nome: { contains: busca } },
            { telefone: { contains: busca } },
            { cpf: { contains: busca } },
          ]
        } : {})
      },
      orderBy: { nome: 'asc' }
    });
  }

  async findOne(data: { id: number, empresaId: number }) {
    const { id, empresaId } = data

    await this.empresas.validarEmpresaAtiva(empresaId);

    const cliente = await this.validaCliente(empresaId, id)

    return cliente
  }

  async update(data: { id: number, clienteData: UpdateClienteDto, empresaId: number }) {
    const { clienteData, empresaId, id } = data
    await this.empresas.validarEmpresaAtiva(empresaId);

    await this.validaCliente(empresaId, id)
    if (clienteData.telefone) {
      await this.validaTelefoneDisponivel(empresaId, clienteData.telefone, id)
    }
    if (clienteData.cpf) {
      await this.validaCpfDisponivel(empresaId, clienteData.cpf, id)
    }

    return this.prisma.cliente.update({
      data: clienteData,
      where: {
        id,
        empresaId
      }
    })


  }

  async remove(data: { id: number, empresaId: number }) {
    const { id, empresaId } = data

    await this.empresas.validarEmpresaAtiva(empresaId);
    await this.validaCliente(empresaId, id)

    const totalAgendamentos = await this.prisma.agendamento.count({
      where: { empresaId, clienteId: id }
    })

    if (totalAgendamentos > 0) {
      throw new ConflictException('Cliente possui histórico de agendamentos e não pode ser excluído')
    }

    return this.prisma.cliente.delete({
      where: {
        empresaId,
        id
      }
    })

  }

  private async validaCliente(
    empresaId: number,
    id: number
  ) {
    const cliente = await this.prisma.cliente.findFirst({
      where: {
        id,
        empresaId
      }
    })

    if (!cliente) {
      throw new NotFoundException('Cliente não encontrado')
    }

    return cliente
  }

  private async validaTelefoneDisponivel(
    empresaId: number,
    telefone: string,
    ignorarId?: number
  ) {
    const existe = await this.prisma.cliente.findUnique({
      where: { empresaId_telefone: { empresaId, telefone } }
    })

    if (existe && existe.id !== ignorarId) {
      throw new ConflictException('Telefone já cadastrado nesta empresa')
    }
  }

  private async validaCpfDisponivel(
    empresaId: number,
    cpf?: string,
    ignorarId?: number
  ) {
    if (!cpf) return

    const existe = await this.prisma.cliente.findFirst({
      where: { empresaId, cpf }
    })

    if (existe && existe.id !== ignorarId) {
      throw new ConflictException('CPF já cadastrado nesta empresa')
    }
  }
}
