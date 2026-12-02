# Barbearia Gestão

Sistema de gerenciamento de barbearias para apoiar o atendimento da recepção. A aplicação permite selecionar uma unidade e administrar clientes, profissionais, serviços e agendamentos, com uma API NestJS e uma interface React.

## Objetivo

Centralizar a rotina da recepção e manter os dados operacionais separados por empresa. Este projeto não implementa autenticação de usuários nesta versão.

## Tecnologias

| Área | Tecnologias |
| --- | --- |
| Back-end | Node.js, NestJS, TypeScript, Prisma ORM |
| Banco de dados | MySQL, acessado pelo adapter Prisma MariaDB |
| Front-end | React, TypeScript, Vite, React Router |
| Testes | Vitest, Supertest, Testing Library, jsdom |
| Qualidade | Oxlint |

## Funcionalidades

- Seleção de empresa/unidade antes de abrir o painel e possibilidade de trocar de empresa.
- Dashboard com indicadores, próximos horários e agendamentos pendentes.
- Cadastro, pesquisa, consulta, edição e exclusão protegida de clientes.
- Cadastro e edição de profissionais, histórico de atendimentos, ativação/desativação e exclusão protegida.
- Cadastro e edição de serviços, configuração de preço e duração, ativação/desativação e exclusão protegida.
- Criação, edição, consulta, cancelamento e atualização de status dos agendamentos.
- Consulta de disponibilidade e validação no servidor de datas futuras, expediente (09:00–18:00, em intervalos de 30 minutos) e conflitos de horário.
- Filtragem das operações de clientes, profissionais, serviços e agendamentos pelo identificador da empresa.
- Interface responsiva e mensagens de carregamento, sucesso e erro.

## Estrutura do repositório

```text
.
├── frontend/
│   └── src/
│       ├── components/       # Layout, navegação e componentes compartilhados
│       ├── contexts/         # Empresa selecionada
│       ├── pages/            # Dashboard e telas de gestão
│       ├── services/         # Integração HTTP com a API
│       └── test/             # Testes de interface
├── prisma/
│   ├── migrations/           # Histórico de migrations
│   ├── schema.prisma         # Modelos e relações
│   └── seed.ts               # Dados demonstrativos
├── src/
│   ├── agendamentos/
│   ├── clientes/
│   ├── common/                # Validação, isolamento e erros HTTP
│   ├── empresas/
│   ├── profissionais/
│   ├── servicos/
│   └── prisma/
├── test/                      # Testes e2e e proteção do banco de testes
├── .env.example
└── package.json
```

## Pré-requisitos

- Node.js 20.19 ou superior (recomendado: Node.js 22).
- Corepack habilitado para executar o pnpm.
- MySQL local ou de desenvolvimento, com permissão para criar o banco de dados da aplicação.

Não use bancos ou credenciais de produção para desenvolvimento, seed ou testes.

## Instalação e configuração

Na raiz do repositório, instale as dependências e crie o arquivo local de ambiente:

```powershell
corepack pnpm install
if (-not (Test-Path .env)) { Copy-Item .env.example .env }
```

Edite `.env` e configure `DATABASE_URL` com o endereço do banco local. O formato esperado está em `.env.example`:

```text
DATABASE_URL="mysql://USUARIO:SENHA@localhost:3306/sistema_barbearia"
```

Não compartilhe nem versione o `.env`; use credenciais locais e mantenha senhas fora dos arquivos do repositório.

Crie o banco de desenvolvimento, se ainda não existir:

```sql
CREATE DATABASE sistema_barbearia
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;
```

Com o `.env` apontando para esse banco local, aplique as migrations existentes e, opcionalmente, carregue os dados demonstrativos:

```powershell
corepack pnpm run prisma:migrate
corepack pnpm run prisma:seed
```

`prisma:migrate` altera o schema do banco indicado por `DATABASE_URL`. O seed também grava e atualiza dados demonstrativos. Execute esses comandos somente em banco local/de desenvolvimento, após verificar a configuração.

### Configuração e execução do back-end

```powershell
corepack pnpm run start:dev
```

A API inicia em `http://localhost:3000`. As variáveis opcionais `PORT` e `FRONTEND_URL` alteram, respectivamente, a porta da API e a origem autorizada pelo CORS; os valores padrão são `3000` e `http://localhost:5173`.

### Configuração e execução do front-end

Em outro terminal, na raiz do repositório:

```powershell
corepack pnpm --dir frontend install
if (-not (Test-Path frontend\.env.local)) { Copy-Item frontend\.env.example frontend\.env.local }
corepack pnpm --dir frontend run dev
```

O Vite inicia em `http://localhost:5173`. `frontend\.env.local` usa `VITE_API_URL` para definir a URL da API; o valor padrão é `http://localhost:3000`. Se a API estiver em outra porta, atualize essa variável e `FRONTEND_URL` conforme necessário.

## API e isolamento de empresa

O front-end envia `x-empresa-id` nas operações de clientes, profissionais, serviços e agendamentos. A API valida o formato do identificador e aplica filtros por empresa nas consultas e alterações; isso define o contexto de operação, mas não autentica nem autoriza o atendente. Como `GET /empresas` também não exige autenticação e expõe os identificadores listados, um cliente pode trocar o header e operar no contexto de outra empresa. A seleção de empresa não é uma barreira de segurança.

Principais rotas:

| Recurso | Rotas |
| --- | --- |
| Empresas | `GET /empresas`, `GET /empresas/:id`, `POST /empresas`, `PATCH /empresas/:id` |
| Clientes | `GET/POST /clientes`, `GET/PATCH/DELETE /clientes/:id` |
| Profissionais | `GET/POST /profissionais`, `GET/PATCH/DELETE /profissionais/:id`, `GET /profissionais/:id/historico` |
| Serviços | `GET/POST /servicos`, `GET/PATCH/DELETE /servicos/:id` |
| Agendamentos | `GET/POST /agendamentos`, `GET/PATCH/DELETE /agendamentos/:id`, `PATCH /agendamentos/:id/status`, `GET /agendamentos/disponibilidade`, `GET /agendamentos/resumo` |

As rotas de gestão operacional exigem o header `x-empresa-id`. As rotas de empresa (`GET /empresas`, `GET /empresas/:id`, `POST /empresas` e `PATCH /empresas/:id`) não exigem esse header nem autenticação. `DELETE /agendamentos/:id` cancela o agendamento. Clientes, profissionais e serviços com histórico não podem ser removidos; o sistema preserva os registros relacionados, e profissionais/serviços podem ser desativados.

**Limite de segurança desta versão:** o `DESAFIO.MD` define que o atendente não faz login. Por isso, não existe identidade ou autorização que vincule uma pessoa à empresa selecionada, e não é possível impedir que um cliente altere `x-empresa-id`. Os filtros protegem contra mistura acidental de registros quando a interface usa o contexto esperado, não contra acesso deliberado. As relações do banco também não usam chaves estrangeiras compostas para obrigar que empresa, cliente e profissional pertençam à mesma empresa; essa consistência é verificada pela API, não por gravações diretas no banco. Não exponha a API a usuários não confiáveis nem use essa seleção como controle de acesso em produção. Uma implantação multiusuário confiável exige rever a decisão de produto e adicionar autorização.

## Decisões de produto e alternativas

- **Selecionar a empresa antes de operar:** o fluxo segue o requisito do projeto para o atendente da recepção escolher a unidade antes de abrir o dashboard. A seleção fica no `localStorage` do navegador e pode ser trocada pelo menu.
- **Sem login nesta versão:** a especificação do projeto determina que o atendente selecione a empresa e não faça login. Um fluxo de autenticação não foi adotado nesta entrega; por isso, o identificador da empresa não deve ser interpretado como prova de identidade ou autorização.
- **Isolamento por empresa:** a aplicação usa um banco compartilhado com `empresaId` nas entidades operacionais e aplica o escopo em cada operação da API, em vez de misturar os registros apresentados entre unidades.
- **Disponibilidade no agendamento:** a interface consulta horários disponíveis para orientar o atendente, e o servidor valida conflitos ao gravar. Permitir gravações sem essa validação abriria espaço para sobreposição de atendimentos.
- **Preservação do histórico:** a relação de serviços do agendamento guarda nome, preço e duração cobrados. O histórico não depende do preço atual do catálogo; por isso, registros usados não são removidos, e profissionais com atendimentos devem ser desativados em vez de excluídos.
- **Alternativas não adotadas:** autenticação e autorização por usuário não foram implementadas porque estão fora do fluxo especificado para esta versão. Exclusão física de entidades com histórico também não é permitida, para preservar relações e consultas históricas. Não há evidência no repositório para atribuir outras alternativas ou decisões de arquitetura.

## Testes, lint e build

### Back-end

Testes unitários:

```powershell
corepack pnpm run test
```

Os testes e2e fazem gravações somente no banco `sistema_barbearia_test`. A proteção em `test/database-guard.ts` exige que `DATABASE_URL` no `.env` aponte para `sistema_barbearia`, deriva o destino `sistema_barbearia_test` e valida esse destino antes de carregar a aplicação de teste. Se a origem não for exatamente o banco esperado ou o destino não for o banco de teste, a execução é bloqueada. A rotina e2e remove registros de fixture com prefixos próprios somente nesse banco; execute-a apenas em uma instância de teste dedicada, sem dados que precisem ser preservados.

Na primeira configuração, o comando abaixo consulta o servidor MySQL e cria `sistema_barbearia_test` se necessário; em seguida, aplica as migrations existentes **nesse banco de teste**. A conta configurada precisa de permissão para criar o banco. Confira `.env`, o servidor e o banco de destino antes de executar. Como o histórico inclui migrations que podem remover ou recriar estruturas, rode a preparação somente em um banco de teste dedicado e descartável, nunca em produção nem no banco principal.

```powershell
corepack pnpm run test:db:setup
corepack pnpm run test:e2e
```

Lint e build:

```powershell
corepack pnpm run lint
corepack pnpm run build
```

### Front-end

```powershell
corepack pnpm --dir frontend run test
corepack pnpm --dir frontend run lint
corepack pnpm --dir frontend run build
```

## Integrantes e responsabilidades

O repositório não contém um cadastro oficial de papéis da equipe. A tabela abaixo resume somente as contribuições observáveis no histórico de commits; confirme os papéis com os integrantes antes de tratá-los como atribuições oficiais.

| Integrante conforme o histórico | Contribuições identificadas |
| --- | --- |
| Jessica Siervi (`jessiervi`) | Estrutura inicial e evolução do front-end |
| `tavine200591` | Implementação e aprimoramento da API e do banco de dados |
