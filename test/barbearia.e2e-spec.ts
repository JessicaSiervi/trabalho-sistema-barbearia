import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types';
import { AppModule } from '../src/app.module.js';
import { PrismaService } from '../src/prisma/prisma.service.js';

describe('Barbearia API (e2e, banco sistema_barbearia_test)', () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;
  let empresaA: number;
  let empresaB: number;
  let clienteA: number;
  let clienteB: number;
  let profissionalA: number;
  let profissionalB: number;
  let servicoCorte: number;
  let servicoBarba: number;
  let servicoEmpresaB: number;

  const token = `${Date.now()}${Math.floor(Math.random() * 90 + 10)}`.slice(-8);
  const telefoneBase = Date.now().toString().slice(-8);
  const empresaHeader = (id: number) => ({ 'x-empresa-id': String(id) });

  function dataFutura(dias: number, hora: number, minuto = 0) {
    const data = new Date();
    data.setDate(data.getDate() + dias);
    data.setHours(hora, minuto, 0, 0);
    return data;
  }

  function dataLocal(data: Date) {
    const ano = data.getFullYear();
    const mes = String(data.getMonth() + 1).padStart(2, '0');
    const dia = String(data.getDate()).padStart(2, '0');
    return `${ano}-${mes}-${dia}`;
  }

  function criarAgendamento(
    empresaId: number,
    clienteId: number,
    profissionalId: number,
    servicoIds: number[],
    inicio = dataFutura(15, 10),
  ) {
    return request(app.getHttpServer())
      .post('/agendamentos')
      .set(empresaHeader(empresaId))
      .send({ clienteId, profissionalId, servicoIds, inicio: inicio.toISOString() });
  }

  async function removerEmpresasDeTeste(ids: number[]) {
    if (!ids.length) return;
    await prisma.agendamento.deleteMany({ where: { empresaId: { in: ids } } });
    await prisma.cliente.deleteMany({ where: { empresaId: { in: ids } } });
    await prisma.profissional.deleteMany({ where: { empresaId: { in: ids } } });
    await prisma.servico.deleteMany({ where: { empresaId: { in: ids } } });
    await prisma.empresa.deleteMany({ where: { id: { in: ids } } });
  }

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = moduleRef.createNestApplication();
    app.useGlobalPipes(new ValidationPipe({
      whitelist: true,
      transform: true,
      forbidNonWhitelisted: true,
    }));
    await app.init();
    prisma = app.get(PrismaService);

    const empresasPendentes = await prisma.empresa.findMany({
      where: {
        OR: [
          { nome: { startsWith: 'Empresa Teste A ' } },
          { nome: { startsWith: 'Empresa Teste B ' } },
        ],
      },
      select: { id: true },
    });
    await removerEmpresasDeTeste(empresasPendentes.map(({ id }) => id));

    const empresaResponseA = await request(app.getHttpServer())
      .post('/empresas')
      .send({
        nome: `Empresa Teste A ${token}`,
        cnpj: `TEST${token}01`,
        telefone: '31911110001',
      })
      .expect(201);
    empresaA = empresaResponseA.body.id;

    const empresaResponseB = await request(app.getHttpServer())
      .post('/empresas')
      .send({
        nome: `Empresa Teste B ${token}`,
        cnpj: `DEMO${token}02`,
        telefone: '31911110002',
      })
      .expect(201);
    empresaB = empresaResponseB.body.id;

    const clienteResponseA = await request(app.getHttpServer())
      .post('/clientes')
      .set(empresaHeader(empresaA))
      .send({ nome: `Cliente A ${token}`, telefone: `${telefoneBase}001` })
      .expect(201);
    clienteA = clienteResponseA.body.id;

    const clienteResponseB = await request(app.getHttpServer())
      .post('/clientes')
      .set(empresaHeader(empresaB))
      .send({ nome: `Cliente B ${token}`, telefone: `${telefoneBase}002` })
      .expect(201);
    clienteB = clienteResponseB.body.id;

    const profissionalResponseA = await request(app.getHttpServer())
      .post('/profissionais')
      .set(empresaHeader(empresaA))
      .send({ nome: `Profissional A ${token}` })
      .expect(201);
    profissionalA = profissionalResponseA.body.id;

    const profissionalResponseB = await request(app.getHttpServer())
      .post('/profissionais')
      .set(empresaHeader(empresaB))
      .send({ nome: `Profissional B ${token}` })
      .expect(201);
    profissionalB = profissionalResponseB.body.id;

    const servicoResponseCorte = await request(app.getHttpServer())
      .post('/servicos')
      .set(empresaHeader(empresaA))
      .send({ nome: `Corte ${token}`, preco: 40, duracaoMin: 30 })
      .expect(201);
    servicoCorte = servicoResponseCorte.body.id;

    const servicoResponseBarba = await request(app.getHttpServer())
      .post('/servicos')
      .set(empresaHeader(empresaA))
      .send({ nome: `Barba ${token}`, preco: 25, duracaoMin: 20 })
      .expect(201);
    servicoBarba = servicoResponseBarba.body.id;

    const servicoResponseEmpresaB = await request(app.getHttpServer())
      .post('/servicos')
      .set(empresaHeader(empresaB))
      .send({ nome: `Serviço B ${token}`, preco: 30, duracaoMin: 25 })
      .expect(201);
    servicoEmpresaB = servicoResponseEmpresaB.body.id;
  });

  afterAll(async () => {
    const empresaIds = [empresaA, empresaB].filter((id) => Number.isInteger(id) && id > 0);
    if (prisma && empresaIds.length) await removerEmpresasDeTeste(empresaIds);
    await app?.close();
  });

  it('cadastra, consulta, pesquisa e edita clientes', async () => {
    const criado = await request(app.getHttpServer())
      .post('/clientes')
      .set(empresaHeader(empresaA))
      .send({ nome: `Cliente CRUD ${token}`, telefone: `${telefoneBase}003` })
      .expect(201);

    await request(app.getHttpServer())
      .get(`/clientes/${criado.body.id}`)
      .set(empresaHeader(empresaA))
      .expect(200)
      .expect(({ body }) => expect(body.nome).toBe(`Cliente CRUD ${token}`));

    await request(app.getHttpServer())
      .get('/clientes')
      .query({ busca: token })
      .set(empresaHeader(empresaA))
      .expect(200)
      .expect(({ body }) => expect(body.some((item: { id: number }) => item.id === criado.body.id)).toBe(true));

    await request(app.getHttpServer())
      .patch(`/clientes/${criado.body.id}`)
      .set(empresaHeader(empresaA))
      .send({ nome: `Cliente Editado ${token}` })
      .expect(200)
      .expect(({ body }) => expect(body.nome).toBe(`Cliente Editado ${token}`));
  });

  it('impede clientes duplicados pelo telefone na mesma empresa', async () => {
    await request(app.getHttpServer())
      .post('/clientes')
      .set(empresaHeader(empresaA))
      .send({ nome: 'Duplicado fictício', telefone: `${telefoneBase}001` })
      .expect(409);
  });

  it('isola clientes e impede agendamento com cliente de outra empresa', async () => {
    await request(app.getHttpServer())
      .get(`/clientes/${clienteA}`)
      .set(empresaHeader(empresaB))
      .expect(404);

    const clientesEmpresaB = await request(app.getHttpServer())
      .get('/clientes')
      .query({ busca: token })
      .set(empresaHeader(empresaB))
      .expect(200);
    expect(clientesEmpresaB.body.some((item: { id: number }) => item.id === clienteB)).toBe(true);
    expect(clientesEmpresaB.body.some((item: { id: number }) => item.id === clienteA)).toBe(false);

    await criarAgendamento(empresaB, clienteA, profissionalB, [servicoEmpresaB]).expect(404);
    await criarAgendamento(empresaA, clienteA, profissionalB, [servicoCorte]).expect(404);
    await criarAgendamento(empresaA, clienteA, profissionalA, [servicoEmpresaB]).expect(404);
  });

  it('isola leitura, edição e exclusão entre empresas em todos os módulos', async () => {
    const criado = await criarAgendamento(
      empresaA,
      clienteA,
      profissionalA,
      [servicoCorte],
      dataFutura(16, 11),
    ).expect(201);

    await request(app.getHttpServer())
      .get(`/profissionais/${profissionalA}`)
      .set(empresaHeader(empresaB))
      .expect(404);
    await request(app.getHttpServer())
      .patch(`/clientes/${clienteA}`)
      .set(empresaHeader(empresaB))
      .send({ nome: 'Alteração não autorizada' })
      .expect(404);
    await request(app.getHttpServer())
      .delete(`/clientes/${clienteA}`)
      .set(empresaHeader(empresaB))
      .expect(404);
    await request(app.getHttpServer())
      .get(`/profissionais/${profissionalA}/historico`)
      .set(empresaHeader(empresaB))
      .expect(404);
    await request(app.getHttpServer())
      .patch(`/profissionais/${profissionalA}`)
      .set(empresaHeader(empresaB))
      .send({ ativo: false })
      .expect(404);
    await request(app.getHttpServer())
      .delete(`/profissionais/${profissionalA}`)
      .set(empresaHeader(empresaB))
      .expect(404);

    await request(app.getHttpServer())
      .get(`/servicos/${servicoCorte}`)
      .set(empresaHeader(empresaB))
      .expect(404);
    await request(app.getHttpServer())
      .patch(`/servicos/${servicoCorte}`)
      .set(empresaHeader(empresaB))
      .send({ preco: 1 })
      .expect(404);
    await request(app.getHttpServer())
      .delete(`/servicos/${servicoCorte}`)
      .set(empresaHeader(empresaB))
      .expect(404);

    await request(app.getHttpServer())
      .get(`/agendamentos/${criado.body.id}`)
      .set(empresaHeader(empresaB))
      .expect(404);
    await request(app.getHttpServer())
      .patch(`/agendamentos/${criado.body.id}/status`)
      .set(empresaHeader(empresaB))
      .send({ status: 'CANCELADO' })
      .expect(404);
    await request(app.getHttpServer())
      .delete(`/agendamentos/${criado.body.id}`)
      .set(empresaHeader(empresaB))
      .expect(404);

    const agendaEmpresaB = await request(app.getHttpServer())
      .get('/agendamentos')
      .set(empresaHeader(empresaB))
      .expect(200);
    expect(agendaEmpresaB.body.some((item: { id: number }) => item.id === criado.body.id)).toBe(false);

    await request(app.getHttpServer())
      .get('/agendamentos/disponibilidade')
      .query({
        profissionalId: profissionalA,
        data: dataLocal(dataFutura(17, 9)),
        servicoIds: servicoCorte,
      })
      .set(empresaHeader(empresaB))
      .expect(404);

    await request(app.getHttpServer())
      .get(`/profissionais/${profissionalA}`)
      .set(empresaHeader(empresaA))
      .expect(200)
      .expect(({ body }) => expect(body.ativo).toBe(true));
    await request(app.getHttpServer())
      .get(`/servicos/${servicoCorte}`)
      .set(empresaHeader(empresaA))
      .expect(200)
      .expect(({ body }) => expect(body.preco).toBe(40));
    await request(app.getHttpServer())
      .get(`/agendamentos/${criado.body.id}`)
      .set(empresaHeader(empresaA))
      .expect(200);
  });

  it('rejeita clientes sem campos obrigatórios ou com telefone inválido', async () => {
    await request(app.getHttpServer())
      .post('/clientes')
      .set(empresaHeader(empresaA))
      .send({ nome: `Sem telefone ${token}` })
      .expect(400);

    await request(app.getHttpServer())
      .post('/clientes')
      .set(empresaHeader(empresaA))
      .send({ nome: `Telefone inválido ${token}`, telefone: '123' })
      .expect(400);
  });

  it('rejeita identificador de empresa fora do formato inteiro esperado', async () => {
    await request(app.getHttpServer())
      .get('/clientes')
      .set('x-empresa-id', '0x1')
      .expect(400);
  });

  it('cadastra e desativa profissionais e bloqueia novos agendamentos', async () => {
    const criado = await request(app.getHttpServer())
      .post('/profissionais')
      .set(empresaHeader(empresaA))
      .send({ nome: `Profissional Inativo ${token}` })
      .expect(201);

    await request(app.getHttpServer())
      .patch(`/profissionais/${criado.body.id}`)
      .set(empresaHeader(empresaA))
      .send({ ativo: false })
      .expect(200)
      .expect(({ body }) => expect(body.ativo).toBe(false));

    await criarAgendamento(empresaA, clienteA, criado.body.id, [servicoCorte]).expect(400);
  });

  it('cadastra, edita e desativa serviços', async () => {
    const criado = await request(app.getHttpServer())
      .post('/servicos')
      .set(empresaHeader(empresaA))
      .send({
        nome: `Serviço Editável ${token}`,
        descricao: 'Descrição fictícia',
        preco: 50,
        duracaoMin: 35,
      })
      .expect(201);

    await request(app.getHttpServer())
      .patch(`/servicos/${criado.body.id}`)
      .set(empresaHeader(empresaA))
      .send({ preco: 55, duracaoMin: 40 })
      .expect(200)
      .expect(({ body }) => {
        expect(body.preco).toBe(55);
        expect(body.duracaoMin).toBe(40);
      });

    await request(app.getHttpServer())
      .patch(`/servicos/${criado.body.id}`)
      .set(empresaHeader(empresaA))
      .send({ ativo: false })
      .expect(200);

    const ativos = await request(app.getHttpServer())
      .get('/servicos')
      .query({ ativos: 'true' })
      .set(empresaHeader(empresaA))
      .expect(200);
    expect(ativos.body.some((item: { id: number }) => item.id === criado.body.id)).toBe(false);
    await criarAgendamento(empresaA, clienteA, profissionalA, [criado.body.id]).expect(400);
  });

  it('rejeita serviços com preço ou duração inválidos', async () => {
    await request(app.getHttpServer())
      .post('/servicos')
      .set(empresaHeader(empresaA))
      .send({ nome: `Inválido ${token}`, preco: 0, duracaoMin: 2 })
      .expect(400);
  });

  it('cria agendamento com múltiplos serviços, calcula duração e impede sobreposição', async () => {
    const inicio = dataFutura(15, 10);
    const criado = await criarAgendamento(
      empresaA,
      clienteA,
      profissionalA,
      [servicoCorte, servicoBarba],
      inicio,
    ).expect(201);

    expect(new Date(criado.body.fim).getTime() - new Date(criado.body.inicio).getTime()).toBe(50 * 60_000);
    expect(criado.body.servicos).toHaveLength(2);
    expect(criado.body.servicos.map((item: { duracaoCobrada: number }) => item.duracaoCobrada).sort())
      .toEqual([20, 30]);

    await criarAgendamento(
      empresaA,
      clienteA,
      profissionalA,
      [servicoCorte],
      new Date(inicio.getTime() + 30 * 60_000),
    ).expect(409);
  });

  it('permite apenas uma de duas reservas simultâneas para o mesmo horário', async () => {
    const inicio = dataFutura(32, 11);
    const resultados = await Promise.all([
      criarAgendamento(empresaA, clienteA, profissionalA, [servicoCorte], inicio),
      criarAgendamento(empresaA, clienteA, profissionalA, [servicoCorte], inicio),
    ]);

    expect(resultados.map(({ status }) => status).sort()).toEqual([201, 409]);
    expect(await prisma.agendamento.count({
      where: { empresaId: empresaA, profissionalId: profissionalA, inicio },
    })).toBe(1);
  });

  it('consulta disponibilidade considerando duração e horários ocupados', async () => {
    const dia = dataFutura(18, 9);
    const data = dataLocal(dia);
    const disponibilidadeInicial = await request(app.getHttpServer())
      .get('/agendamentos/disponibilidade')
      .query({
        profissionalId: profissionalA,
        data,
        servicoIds: `${servicoCorte},${servicoBarba}`,
      })
      .set(empresaHeader(empresaA))
      .expect(200);

    expect(disponibilidadeInicial.body.duracaoMin).toBe(50);
    expect(disponibilidadeInicial.body.horarios.length).toBeGreaterThan(0);

    const primeiroHorario = disponibilidadeInicial.body.horarios[0];
    await criarAgendamento(
      empresaA,
      clienteA,
      profissionalA,
      [servicoCorte, servicoBarba],
      new Date(primeiroHorario),
    ).expect(201);

    const disponibilidadeAtualizada = await request(app.getHttpServer())
      .get('/agendamentos/disponibilidade')
      .query({
        profissionalId: profissionalA,
        data,
        servicoIds: `${servicoCorte},${servicoBarba}`,
      })
      .set(empresaHeader(empresaA))
      .expect(200);

    expect(disponibilidadeAtualizada.body.horarios).not.toContain(primeiroHorario);

    await request(app.getHttpServer())
      .get('/agendamentos/disponibilidade')
      .query({
        profissionalId: profissionalA,
        data,
        servicoIds: `${servicoCorte},inválido`,
      })
      .set(empresaHeader(empresaA))
      .expect(400);
  });

  it('considera agendamentos que começaram antes do expediente ao calcular disponibilidade', async () => {
    const inicio = dataFutura(19, 8, 45);
    await criarAgendamento(
      empresaA,
      clienteA,
      profissionalA,
      [servicoBarba],
      inicio,
    ).expect(201);

    const disponibilidade = await request(app.getHttpServer())
      .get('/agendamentos/disponibilidade')
      .query({
        profissionalId: profissionalA,
        data: dataLocal(inicio),
        servicoIds: servicoBarba,
      })
      .set(empresaHeader(empresaA))
      .expect(200);

    expect(disponibilidade.body.horarios).not.toContain(dataFutura(19, 9).toISOString());
  });

  it('registra cancelamento, conclusão e falta e permite filtrar por situação', async () => {
    const cenarios = [
      { dia: 20, status: 'CANCELADO' },
      { dia: 21, status: 'CONCLUIDO' },
      { dia: 22, status: 'FALTOU' },
    ] as const;

    for (const [index, cenario] of cenarios.entries()) {
      const criado = await criarAgendamento(
        empresaA,
        clienteA,
        profissionalA,
        [servicoCorte],
        dataFutura(cenario.dia, 10 + index),
      ).expect(201);

      await request(app.getHttpServer())
        .patch(`/agendamentos/${criado.body.id}/status`)
        .set(empresaHeader(empresaA))
        .send({ status: cenario.status })
        .expect(200)
        .expect(({ body }) => expect(body.status).toBe(cenario.status));

      const filtrados = await request(app.getHttpServer())
        .get('/agendamentos')
        .query({ status: cenario.status })
        .set(empresaHeader(empresaA))
        .expect(200);
      expect(filtrados.body.some((item: { id: number }) => item.id === criado.body.id)).toBe(true);
    }
  });

  it('impede que uma transição concorrente substitua o status final do agendamento', async () => {
    const criado = await criarAgendamento(
      empresaA,
      clienteA,
      profissionalA,
      [servicoCorte],
      dataFutura(23, 10),
    ).expect(201);
    const atualizacoes = await Promise.all([
      request(app.getHttpServer())
        .patch(`/agendamentos/${criado.body.id}/status`)
        .set(empresaHeader(empresaA))
        .send({ status: 'CANCELADO' }),
      request(app.getHttpServer())
        .patch(`/agendamentos/${criado.body.id}/status`)
        .set(empresaHeader(empresaA))
        .send({ status: 'FALTOU' }),
    ]);

    expect(atualizacoes.map(({ status }) => status).sort()).toEqual([200, 400]);
    const final = await request(app.getHttpServer())
      .get(`/agendamentos/${criado.body.id}`)
      .set(empresaHeader(empresaA))
      .expect(200);
    expect(['CANCELADO', 'FALTOU']).toContain(final.body.status);
  });

  it('preserva preço e duração cobrados após editar o serviço', async () => {
    const servico = await request(app.getHttpServer())
      .post('/servicos')
      .set(empresaHeader(empresaA))
      .send({ nome: `Histórico ${token}`, preco: 62, duracaoMin: 35 })
      .expect(201);

    const criado = await criarAgendamento(
      empresaA,
      clienteA,
      profissionalA,
      [servico.body.id],
      dataFutura(25, 10),
    ).expect(201);

    await request(app.getHttpServer())
      .patch(`/servicos/${servico.body.id}`)
      .set(empresaHeader(empresaA))
      .send({ preco: 75, duracaoMin: 45 })
      .expect(200);

    const consulta = await request(app.getHttpServer())
      .get(`/agendamentos/${criado.body.id}`)
      .set(empresaHeader(empresaA))
      .expect(200);

    expect(consulta.body.servicos[0].precoCobrado).toBe(62);
    expect(consulta.body.servicos[0].duracaoCobrada).toBe(35);
    expect(consulta.body.servicos[0].servico.preco).toBe(75);
    expect(consulta.body.servicos[0].servico.duracaoMin).toBe(45);
  });

  it('rejeita agendamento com data inválida, status inválido ou sem empresa', async () => {
    await request(app.getHttpServer())
      .post('/agendamentos')
      .set(empresaHeader(empresaA))
      .send({
        clienteId: clienteA,
        profissionalId: profissionalA,
        servicoIds: [servicoCorte],
        inicio: 'não é uma data',
      })
      .expect(400);

    await request(app.getHttpServer())
      .post('/agendamentos')
      .send({
        clienteId: clienteA,
        profissionalId: profissionalA,
        servicoIds: [servicoCorte],
        inicio: dataFutura(30, 10).toISOString(),
      })
      .expect(400);

    const criado = await criarAgendamento(
      empresaA,
      clienteA,
      profissionalA,
      [servicoCorte],
      dataFutura(31, 10),
    ).expect(201);

    await request(app.getHttpServer())
      .patch(`/agendamentos/${criado.body.id}/status`)
      .set(empresaHeader(empresaA))
      .send({ status: 'DESCONHECIDO' })
      .expect(400);
  });
});
