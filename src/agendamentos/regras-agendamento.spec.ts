import { BadRequestException } from '@nestjs/common';
import { validarHorarioAgendamento } from './regras-agendamento.js';

function dataFutura(hora: number, minuto = 0) {
  const data = new Date();
  data.setDate(data.getDate() + 1);
  data.setHours(hora, minuto, 0, 0);
  return data;
}

function adicionarMinutos(data: Date, minutos: number) {
  return new Date(data.getTime() + minutos * 60_000);
}

describe('validarHorarioAgendamento', () => {
  it('permite início no expediente quando o serviço termina até às 18h', () => {
    const inicio = dataFutura(17, 30);

    expect(() => validarHorarioAgendamento(inicio, adicionarMinutos(inicio, 30))).not.toThrow();
  });

  it('rejeita início fora do expediente, fora do intervalo e duração após o fechamento', () => {
    const casos = [
      { inicio: dataFutura(8, 30), duracao: 30 },
      { inicio: dataFutura(9, 15), duracao: 30 },
      { inicio: dataFutura(18, 0), duracao: 30 },
      { inicio: dataFutura(17, 30), duracao: 31 },
    ];

    for (const { inicio, duracao } of casos) {
      expect(() => validarHorarioAgendamento(inicio, adicionarMinutos(inicio, duracao)))
        .toThrow(BadRequestException);
    }
  });

  it('rejeita datas do dia atual mesmo que o horário ainda seja futuro', () => {
    const inicio = new Date();
    inicio.setHours(17, 30, 0, 0);

    expect(() => validarHorarioAgendamento(inicio, adicionarMinutos(inicio, 30)))
      .toThrow('Selecione uma data futura válida');
  });
});
