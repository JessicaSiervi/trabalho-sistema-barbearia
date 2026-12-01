ALTER TABLE `empresas`
    ADD COLUMN `endereco` VARCHAR(191) NULL;

ALTER TABLE `clientes`
    ADD COLUMN `cpf` VARCHAR(191) NULL;

CREATE UNIQUE INDEX `clientes_empresaId_cpf_key`
    ON `clientes`(`empresaId`, `cpf`);

ALTER TABLE `servicos`
    ADD COLUMN `descricao` VARCHAR(191) NULL,
    ADD COLUMN `ativo` BOOLEAN NOT NULL DEFAULT true;

ALTER TABLE `agendamento_servicos`
    ADD COLUMN `nomeCobrado` VARCHAR(191) NULL,
    ADD COLUMN `duracaoCobrada` INTEGER NULL;

UPDATE `agendamento_servicos` AS `as`
INNER JOIN `servicos` AS `s` ON `s`.`id` = `as`.`servicoId`
SET
    `as`.`nomeCobrado` = `s`.`nome`,
    `as`.`duracaoCobrada` = `s`.`duracaoMin`;

ALTER TABLE `agendamento_servicos`
    MODIFY COLUMN `nomeCobrado` VARCHAR(191) NOT NULL,
    MODIFY COLUMN `duracaoCobrada` INTEGER NOT NULL;
