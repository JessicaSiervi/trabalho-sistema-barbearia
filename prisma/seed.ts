import 'dotenv/config';
import { PrismaMariaDb } from '@prisma/adapter-mariadb';
import { PrismaClient, StatusAgendamento } from '../src/generated/prisma/client.js';

if (!process.env.DATABASE_URL) {
  throw new Error('DATABASE_URL não foi definida. Configure o arquivo .env antes de executar o seed.');
}

const adapter = new PrismaMariaDb(process.env.DATABASE_URL);
const prisma = new PrismaClient({ adapter });

function dataRelativa(dias: number, hora: number, minuto = 0) {
  const data = new Date();
  data.setDate(data.getDate() + dias);
  data.setHours(hora, minuto, 0, 0);
  return data;
}

async function obterEmpresa(data: {
  nome: string;
  cnpj: string;
  telefone: string;
  endereco: string;
}) {
  return prisma.empresa.upsert({
    where: { cnpj: data.cnpj },
    update: {
      nome: data.nome,
      telefone: data.telefone,
      endereco: data.endereco,
      ativa: true,
    },
    create: { ...data, ativa: true },
  });
}

async function obterProfissional(nome: string, empresaId: number) {
  const existente = await prisma.profissional.findFirst({ where: { nome, empresaId } });
  if (existente) {
    return prisma.profissional.update({
      where: { id: existente.id },
      data: { ativo: true },
    });
  }
  return prisma.profissional.create({ data: { nome, empresaId, ativo: true } });
}

async function obterCliente(data: {
  nome: string;
  telefone: string;
  empresaId: number;
}) {
  return prisma.cliente.upsert({
    where: { empresaId_telefone: { empresaId: data.empresaId, telefone: data.telefone } },
    update: { nome: data.nome },
    create: data,
  });
}

async function obterServico(data: {
  nome: string;
  descricao: string;
  preco: number;
  duracaoMin: number;
  empresaId: number;
}) {
  const existente = await prisma.servico.findFirst({
    where: { nome: data.nome, empresaId: data.empresaId },
  });
  if (existente) {
    return prisma.servico.update({
      where: { id: existente.id },
      data: { ...data, ativo: true },
    });
  }
  return prisma.servico.create({ data: { ...data, ativo: true } });
}

async function obterAgendamento(data: {
  empresaId: number;
  clienteId: number;
  profissionalId: number;
  inicio: Date;
  status: StatusAgendamento;
  servicos: Array<{ id: number; nome: string; preco: number; duracaoMin: number }>;
}) {
  const duracaoMin = data.servicos.reduce((total, servico) => total + servico.duracaoMin, 0);
  const fim = new Date(data.inicio.getTime() + duracaoMin * 60_000);

  return prisma.$transaction(async (tx) => {
    const existente = await tx.agendamento.findFirst({
      where: {
        empresaId: data.empresaId,
        clienteId: data.clienteId,
        profissionalId: data.profissionalId,
      },
    });

    const agendamento = existente
      ? await tx.agendamento.update({
          where: { id: existente.id },
          data: { fim, status: data.status },
        })
      : await tx.agendamento.create({
          data: {
            empresaId: data.empresaId,
            clienteId: data.clienteId,
            profissionalId: data.profissionalId,
            inicio: data.inicio,
            fim,
            status: data.status,
          },
        });

    await tx.agendamentoServico.deleteMany({ where: { agendamentoId: agendamento.id } });
    await tx.agendamentoServico.createMany({
      data: data.servicos.map((servico) => ({
        agendamentoId: agendamento.id,
        servicoId: servico.id,
        nomeCobrado: servico.nome,
        precoCobrado: servico.preco,
        duracaoCobrada: servico.duracaoMin,
      })),
    });

    return agendamento;
  });
}

async function popularEmpresa(
  empresaId: number,
  prefixo: string,
  baseTelefone: string,
  precoCorte: number,
) {
  const [profissional1, profissional2] = await Promise.all([
    obterProfissional(`${prefixo} Profissional A`, empresaId),
    obterProfissional(`${prefixo} Profissional B`, empresaId),
  ]);

  const [cliente1, cliente2, cliente3, cliente4, cliente5] = await Promise.all([
    obterCliente({ nome: `${prefixo} Cliente Um`, telefone: `${baseTelefone}01`, empresaId }),
    obterCliente({ nome: `${prefixo} Cliente Dois`, telefone: `${baseTelefone}02`, empresaId }),
    obterCliente({ nome: `${prefixo} Cliente Três`, telefone: `${baseTelefone}03`, empresaId }),
    obterCliente({ nome: `${prefixo} Cliente Quatro`, telefone: `${baseTelefone}04`, empresaId }),
    obterCliente({ nome: `${prefixo} Cliente Cinco`, telefone: `${baseTelefone}05`, empresaId }),
  ]);

  const [corte, barba, combo] = await Promise.all([
    obterServico({
      nome: 'Corte clássico',
      descricao: 'Corte masculino clássico (demonstração)',
      preco: precoCorte,
      duracaoMin: 30,
      empresaId,
    }),
    obterServico({
      nome: 'Barba completa',
      descricao: 'Aparar e modelar a barba (demonstração)',
      preco: 25,
      duracaoMin: 25,
      empresaId,
    }),
    obterServico({
      nome: 'Corte e barba',
      descricao: 'Combo de corte e barba (demonstração)',
      preco: precoCorte + 20,
      duracaoMin: 55,
      empresaId,
    }),
  ]);

  const agendamentos = [
    {
      empresaId,
      clienteId: cliente1.id,
      profissionalId: profissional1.id,
      inicio: dataRelativa(-1, 9),
      status: StatusAgendamento.CONCLUIDO,
      servicos: [corte],
    },
    {
      empresaId,
      clienteId: cliente2.id,
      profissionalId: profissional2.id,
      inicio: dataRelativa(1, 15),
      status: StatusAgendamento.AGENDADO,
      servicos: [barba],
    },
    {
      empresaId,
      clienteId: cliente3.id,
      profissionalId: profissional1.id,
      inicio: dataRelativa(1, 10),
      status: StatusAgendamento.CANCELADO,
      servicos: [combo],
    },
    {
      empresaId,
      clienteId: cliente4.id,
      profissionalId: profissional2.id,
      inicio: dataRelativa(-2, 11),
      status: StatusAgendamento.FALTOU,
      servicos: [corte, barba],
    },
    {
      empresaId,
      clienteId: cliente5.id,
      profissionalId: profissional1.id,
      inicio: dataRelativa(2, 13),
      status: StatusAgendamento.AGENDADO,
      servicos: [corte],
    },
  ];

  for (const agendamento of agendamentos) {
    await obterAgendamento(agendamento);
  }
}

async function main() {
  const central = await obterEmpresa({
    nome: 'Barbearia Central Demo',
    cnpj: '11222333000144',
    telefone: '31911110001',
    endereco: 'Centro - endereço fictício',
  });
  const jardim = await obterEmpresa({
    nome: 'Barbearia Jardim Demo',
    cnpj: '44555666000177',
    telefone: '31911110002',
    endereco: 'Bairro Jardim - endereço fictício',
  });

  await popularEmpresa(central.id, 'Central', '319900001', 35);
  await popularEmpresa(jardim.id, 'Jardim', '319900002', 40);

  for (const empresa of [central, jardim]) {
    const [clientes, profissionais, servicos, agendamentos] = await Promise.all([
      prisma.cliente.count({ where: { empresaId: empresa.id } }),
      prisma.profissional.count({ where: { empresaId: empresa.id } }),
      prisma.servico.count({ where: { empresaId: empresa.id } }),
      prisma.agendamento.groupBy({
        by: ['status'],
        where: { empresaId: empresa.id },
        _count: { _all: true },
      }),
    ]);

    console.log(JSON.stringify({
      empresaId: empresa.id,
      clientes,
      profissionais,
      servicos,
      agendamentos,
    }));
  }
}

main()
  .catch((error: unknown) => {
    console.error('Falha ao carregar dados de demonstração:', error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
