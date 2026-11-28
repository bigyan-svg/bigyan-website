#!/usr/bin/env -S node
import type { Contract as End } from '../../snapshots/8d44051bf158dd2085c4a34714036212636268fbda2973ae23fe1fb2855098ef/contract';
import endContract from '../../snapshots/8d44051bf158dd2085c4a34714036212636268fbda2973ae23fe1fb2855098ef/contract.json' with { type: 'json' };
import type { Contract as Start } from '../../snapshots/8ff362a79667083497c48066e5f830a74b6b3c4269e3523bedc6025e04b0ba87/contract';
import startContract from '../../snapshots/8ff362a79667083497c48066e5f830a74b6b3c4269e3523bedc6025e04b0ba87/contract.json' with { type: 'json' };
import { Migration, MigrationCLI, col, primaryKey } from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.createTable({
        schema: 'public',
        table: 'AdminCredential',
        columns: [
          col('email', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('passwordHash', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
        ],
        constraints: [primaryKey(['email'])],
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
