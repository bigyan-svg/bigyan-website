import 'dotenv/config';
import postgres from '@prisma/orm-postgres/runtime';
import { contractFromJson } from '@prisma/orm-postgres/static';
import type { Contract } from './contract.d.js';
import contractJson from './contract.json' with { type: 'json' };

export const contract = contractFromJson<Contract>(contractJson);

function createDb() {
  return postgres({
    contract,
    url: process.env['DATABASE_URL']!,
  });
}

const globalForDb = globalThis as unknown as {
  db?: ReturnType<typeof createDb>;
  contractHash?: Contract['profileHash'];
};

export const db =
  globalForDb.db && globalForDb.contractHash === contract.profileHash
    ? globalForDb.db
    : createDb();

if (process.env.NODE_ENV !== 'production') {
  globalForDb.db = db;
  globalForDb.contractHash = contract.profileHash;
}