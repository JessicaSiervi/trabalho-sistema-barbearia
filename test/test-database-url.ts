const MAIN_DATABASE = 'sistema_barbearia';
const TEST_DATABASE = 'sistema_barbearia_test';

export function getTestDatabaseUrl(source: string | undefined) {
  if (!source) {
    throw new Error('DATABASE_URL não foi definida. Configure o .env antes de testar.');
  }

  const url = new URL(source);
  const database = decodeURIComponent(url.pathname.slice(1));

  if (database !== MAIN_DATABASE) {
    throw new Error(
      `Proteção de testes: DATABASE_URL deve apontar para ${MAIN_DATABASE}; testes nunca usam outro banco como origem.`,
    );
  }

  url.pathname = `/${TEST_DATABASE}`;
  if (decodeURIComponent(url.pathname.slice(1)) !== TEST_DATABASE) {
    throw new Error('Não foi possível confirmar o banco de testes.');
  }

  return url.toString();
}

export function assertTestDatabase(url: string | undefined) {
  if (!url || decodeURIComponent(new URL(url).pathname.slice(1)) !== TEST_DATABASE) {
    throw new Error(`Execução bloqueada: testes exigem o banco ${TEST_DATABASE}.`);
  }
}
