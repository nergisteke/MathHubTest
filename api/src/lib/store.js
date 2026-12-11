/**
 * Where accounts are saved.
 *
 *  - On Azure: Azure Table Storage (set the MATHHUB_STORAGE app setting to the storage account's connection string).
 *  - On your computer (npm run dev): a JSON file in .data/ so no cloud account is needed to try it.
 *
 * Every store has the same four functions:
 *   getUser(key) → user or null
 *   createUser(key, user) → true, or false if the key is taken
 *   updateUser(key, changes) → merges changes into the saved user
 */
import fs from 'node:fs';
import path from 'node:path';

const TABLE = 'mathhubusers';
const PARTITION = 'user';

/* ---------- Azure Table Storage ---------- */

async function tableStore(connectionString) {
  const { TableClient } = await import('@azure/data-tables');
  const client = TableClient.fromConnectionString(connectionString, TABLE);
  try {
    await client.createTable();
  } catch (e) {
    if (e.statusCode !== 409) throw e; // 409 = table already exists
  }
  const strip = (entity) => {
    if (!entity) return null;
    const { partitionKey, rowKey, etag, timestamp, ...user } = entity;
    return user;
  };
  return {
    async getUser(key) {
      try {
        return strip(await client.getEntity(PARTITION, key));
      } catch (e) {
        if (e.statusCode === 404) return null;
        throw e;
      }
    },
    async createUser(key, user) {
      try {
        await client.createEntity({ partitionKey: PARTITION, rowKey: key, ...user });
        return true;
      } catch (e) {
        if (e.statusCode === 409) return false;
        throw e;
      }
    },
    async updateUser(key, changes) {
      await client.updateEntity({ partitionKey: PARTITION, rowKey: key, ...changes }, 'Merge');
    },
  };
}

/* ---------- JSON file (local development only) ---------- */

export function fileStore(file) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const read = () => {
    try {
      return JSON.parse(fs.readFileSync(file, 'utf8'));
    } catch {
      return {};
    }
  };
  const write = (data) => fs.writeFileSync(file, JSON.stringify(data, null, 2));
  return {
    async getUser(key) {
      return read()[key] || null;
    },
    async createUser(key, user) {
      const data = read();
      if (data[key]) return false;
      data[key] = user;
      write(data);
      return true;
    },
    async updateUser(key, changes) {
      const data = read();
      data[key] = { ...data[key], ...changes };
      write(data);
    },
  };
}

let storePromise = null;

/** The store for this environment (created once). */
export function getStore() {
  if (!storePromise) {
    const conn = process.env.MATHHUB_STORAGE;
    if (conn) storePromise = tableStore(conn);
    else if (process.env.MATHHUB_DEV_DATA) storePromise = Promise.resolve(fileStore(process.env.MATHHUB_DEV_DATA));
    else storePromise = Promise.reject(new Error('MATHHUB_STORAGE is not set. Add the storage connection string in Azure.'));
  }
  return storePromise;
}
