-- Align required Prisma relations with the existing MySQL schema.
-- Pre-migration checks confirmed there are no NULL or cross-company relations.

ALTER TABLE `agendamento_servicos`
    DROP FOREIGN KEY `agendamento_servicos_agendamentoId_fkey`;

ALTER TABLE `agendamentos`
    DROP FOREIGN KEY `agendamentos_clienteId_fkey`,
    DROP FOREIGN KEY `agendamentos_empresaId_fkey`,
    DROP FOREIGN KEY `agendamentos_profissionalId_fkey`;

ALTER TABLE `clientes`
    DROP FOREIGN KEY `clientes_empresaId_fkey`;

ALTER TABLE `profissionais`
    DROP FOREIGN KEY `profissionais_empresaId_fkey`;

ALTER TABLE `servicos`
    DROP FOREIGN KEY `servicos_empresaId_fkey`;

ALTER TABLE `agendamentos`
    DROP INDEX `agendamentos_clienteId_fkey`,
    DROP INDEX `agendamentos_empresaId_fkey`,
    DROP INDEX `agendamentos_profissionalId_fkey`,
    MODIFY COLUMN `empresaId` INTEGER NOT NULL,
    MODIFY COLUMN `clienteId` INTEGER NOT NULL,
    MODIFY COLUMN `profissionalId` INTEGER NOT NULL;

ALTER TABLE `clientes`
    MODIFY COLUMN `empresaId` INTEGER NOT NULL;

ALTER TABLE `profissionais`
    DROP INDEX `profissionais_empresaId_fkey`,
    MODIFY COLUMN `empresaId` INTEGER NOT NULL;

ALTER TABLE `servicos`
    DROP INDEX `servicos_empresaId_fkey`,
    MODIFY COLUMN `empresaId` INTEGER NOT NULL;

ALTER TABLE `clientes`
    ADD CONSTRAINT `clientes_empresaId_fkey`
    FOREIGN KEY (`empresaId`) REFERENCES `empresas`(`id`)
    ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE `profissionais`
    ADD CONSTRAINT `profissionais_empresaId_fkey`
    FOREIGN KEY (`empresaId`) REFERENCES `empresas`(`id`)
    ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE `servicos`
    ADD CONSTRAINT `servicos_empresaId_fkey`
    FOREIGN KEY (`empresaId`) REFERENCES `empresas`(`id`)
    ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE `agendamentos`
    ADD CONSTRAINT `agendamentos_empresaId_fkey`
    FOREIGN KEY (`empresaId`) REFERENCES `empresas`(`id`)
    ON DELETE RESTRICT ON UPDATE CASCADE,
    ADD CONSTRAINT `agendamentos_clienteId_fkey`
    FOREIGN KEY (`clienteId`) REFERENCES `clientes`(`id`)
    ON DELETE RESTRICT ON UPDATE CASCADE,
    ADD CONSTRAINT `agendamentos_profissionalId_fkey`
    FOREIGN KEY (`profissionalId`) REFERENCES `profissionais`(`id`)
    ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE `agendamento_servicos`
    ADD CONSTRAINT `agendamento_servicos_agendamentoId_fkey`
    FOREIGN KEY (`agendamentoId`) REFERENCES `agendamentos`(`id`)
    ON DELETE CASCADE ON UPDATE CASCADE;
