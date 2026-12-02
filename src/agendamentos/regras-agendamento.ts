import { BadRequestException } from '@nestjs/common';

const INICIO_EXPEDIENTE_MINUTOS = 9 * 60;
const FIM_EXPEDIENTE_MINUTOS = 18 * 60;
const INTERVALO_MINUTOS = 30;

export function validarHorarioAgendamento(inicio: Date, fim: Date) {
  const dataInicio = new Date(inicio);
  dataInicio.setHours(0, 0, 0, 0);
  const hoje = new Date();
  hoje.setHours(0, 0, 0, 0);

  if (dataInicio <= hoje) {
    throw new BadRequestException('Selecione uma data futura válida');
  }

  const minutosInicio = inicio.getHours() * 60 + inicio.getMinutes();
  const minutosFim = fim.getHours() * 60 + fim.getMinutes();
  const mesmoDia = inicio.getFullYear() === fim.getFullYear()
    && inicio.getMonth() === fim.getMonth()
    && inicio.getDate() === fim.getDate();
  const horarioDisponivel = minutosInicio >= INICIO_EXPEDIENTE_MINUTOS
    && minutosInicio < FIM_EXPEDIENTE_MINUTOS
    && minutosInicio % INTERVALO_MINUTOS === 0
    && inicio.getSeconds() === 0
    && inicio.getMilliseconds() === 0
    && mesmoDia
    && minutosFim <= FIM_EXPEDIENTE_MINUTOS;

  if (!horarioDisponivel) {
    throw new BadRequestException(
      'O horário deve iniciar entre 09:00 e 18:00 em intervalos de 30 minutos e terminar até às 18:00',
    );
  }
}
