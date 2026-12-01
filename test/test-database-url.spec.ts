import { assertTestDatabase, getTestDatabaseUrl } from './test-database-url.js';

describe('isolamento do banco de testes', () => {
  const principal = 'mysql://usuario:senha@localhost:3306/sistema_barbearia';

  it('deriva a URL de testes sem alterar host ou credenciais', () => {
    const url = new URL(getTestDatabaseUrl(principal));

    expect(url.pathname).toBe('/sistema_barbearia_test');
    expect(url.hostname).toBe('localhost');
    expect(url.port).toBe('3306');
    expect(url.username).toBe('usuario');
    expect(url.password).toBe('senha');
  });

  it('bloqueia configuração ausente ou apontada para outro banco', () => {
    expect(() => getTestDatabaseUrl(undefined)).toThrow();
    expect(() => getTestDatabaseUrl('mysql://usuario:senha@localhost:3306/outro_banco')).toThrow();
  });

  it('recusa iniciar testes se a URL final não apontar para o banco de testes', () => {
    expect(() => assertTestDatabase(principal)).toThrow();
    expect(() => assertTestDatabase(getTestDatabaseUrl(principal))).not.toThrow();
  });
});
