#!/usr/bin/env -S node
import type { Contract as End } from '../../snapshots/62d2202fd8b244d905e76262ab33ac2d504d0b91b8f9877f07c215e63d6e1a12/contract';
import endContract from '../../snapshots/62d2202fd8b244d905e76262ab33ac2d504d0b91b8f9877f07c215e63d6e1a12/contract.json' with { type: 'json' };
import type { Contract as Start } from '../../snapshots/8d44051bf158dd2085c4a34714036212636268fbda2973ae23fe1fb2855098ef/contract';
import startContract from '../../snapshots/8d44051bf158dd2085c4a34714036212636268fbda2973ae23fe1fb2855098ef/contract.json' with { type: 'json' };
import {
  Migration,
  MigrationCLI,
  col,
  fn,
  lit,
  primaryKey,
  sql,
} from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.createTable({
        schema: 'public',
        table: 'AdminRecovery',
        columns: [
          col('email', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('lastRequestedAt', 'timestamptz(3)', {
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('otpAttempts', 'int4', {
            notNull: true,
            default: lit(0),
            codecRef: { codecId: 'pg/int4@1' },
          }),
          col('otpExpiresAt', 'timestamptz(3)', {
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('otpHash', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('requestCount', 'int4', {
            notNull: true,
            default: lit(0),
            codecRef: { codecId: 'pg/int4@1' },
          }),
          col('requestWindowStartedAt', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('resetExpiresAt', 'timestamptz(3)', {
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('resetTokenHash', 'text', { codecRef: { codecId: 'pg/text@1' } }),
        ],
        constraints: [primaryKey(['email'])],
      }),
      this.addColumn({
        schema: 'public',
        table: 'AdminCredential',
        column: col('sessionVersion', 'int4', {
          notNull: true,
          default: lit(0),
          codecRef: { codecId: 'pg/int4@1' },
        }),
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
