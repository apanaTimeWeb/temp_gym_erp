// RESPONSIBILITY: Coordinates single-DB atomic transactions, statement_timeout, and post-commit callbacks (Rules 8B, 97, 106).
// FLOW: Orchestrator -> UnitOfWorkService.execute() -> QueryRunner TX -> commit -> run afterCommit hooks (e.g. cache invalidation).

import { Injectable, Logger } from '@nestjs/common';

import { TIMEOUT_CONFIG } from '@/core/config/timeout.config';

import type { DataSource, EntityManager } from 'typeorm';

/** Post-commit callback (e.g. Redis cache invalidation — Rule 106). Never runs on rollback. */
export type AfterCommitHook = () => Promise<void> | void;

/** Transaction context passed to Orchestrator callbacks — hides raw QueryRunner lifecycle. */
export interface TransactionSession {
  readonly manager: EntityManager;
  /** Registers an action to execute strictly AFTER the DB transaction commits successfully. */
  onAfterCommit(hook: AfterCommitHook): void;
}

/**
 * Single-database UnitOfWork coordinator (Rule 8 Edge Case B).
 * CRITICAL: NEVER perform external HTTP/payment calls inside execute(), and NEVER span MASTER_DB + TENANT_DB.
 */
@Injectable()
export class UnitOfWorkService {
  private readonly logger = new Logger(UnitOfWorkService.name);

  /**
   * Executes a multi-step single-DB operation atomically with SET LOCAL statement_timeout (Rule 97).
   *
   * @typeParam T - Resolved return value of the transactional workflow.
   * @param dataSource - Single target database DataSource (MASTER_DB OR one TENANT_DB).
   * @param work - Transactional callback receiving TransactionSession.
   * @param timeoutMs - Statement timeout ceiling from TIMEOUT_CONFIG (defaults to DB_TRANSACTION_MS).
   */
  async execute<T>(
    dataSource: DataSource,
    work: (session: TransactionSession) => Promise<T>,
    timeoutMs: number = TIMEOUT_CONFIG.DB_TRANSACTION_MS,
  ): Promise<T> {
    const queryRunner = dataSource.createQueryRunner();
    const afterCommitHooks: AfterCommitHook[] = [];
    const safeTimeout = Math.max(500, Math.trunc(timeoutMs));

    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      await queryRunner.query(`SET LOCAL statement_timeout = ${safeTimeout}`);
      const session: TransactionSession = {
        manager: queryRunner.manager,
        onAfterCommit: (hook: AfterCommitHook): void => {
          afterCommitHooks.push(hook);
        },
      };

      const result = await work(session);
      await queryRunner.commitTransaction();

      // Rule 106: cache invalidations run strictly AFTER commit succeeds.
      for (const hook of afterCommitHooks) {
        try {
          await hook();
        } catch (hookError) {
          this.logger.warn(
            `afterCommit hook failed: ${hookError instanceof Error ? hookError.message : 'unknown'}`,
          );
        }
      }

      return result;
    } catch (error) {
      if (queryRunner.isTransactionActive) {
        await queryRunner.rollbackTransaction();
      }
      throw error;
    } finally {
      await queryRunner.release();
    }
  }
}
