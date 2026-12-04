import { MongoClient, type Collection } from "mongodb";
import type { AlbumRecord } from "./types";

export type LikeDoc = { login: string; year: number; liker: string; at: Date };

const globalForMongo = globalThis as unknown as {
  _mongo?: Promise<MongoClient>;
  _indexes?: Promise<unknown>;
  _likeIndexes?: Promise<unknown>;
};

export function hasDatabase() {
  return Boolean(process.env.MONGODB_URI);
}

function client() {
  const uri = process.env.MONGODB_URI;
  if (!uri) throw new Error("MONGODB_URI is not set");
  globalForMongo._mongo ??= new MongoClient(uri, {
    maxPoolSize: 5,
    serverSelectionTimeoutMS: 5000,
    appName: "commitfm",
  })
    .connect()
    .catch((err) => {
      globalForMongo._mongo = undefined;
      globalForMongo._indexes = undefined;
      throw err;
    });
  return globalForMongo._mongo;
}

export async function albums(): Promise<Collection<AlbumRecord>> {
  const db = (await client()).db(process.env.MONGODB_DB ?? "commitfm");
  const col = db.collection<AlbumRecord>("albums");
  globalForMongo._indexes ??= Promise.all([
    col.createIndex({ login: 1, year: 1 }, { unique: true }),
    col.createIndex({ year: 1, visibility: 1, likes: -1 }),
    col.createIndex({ year: 1, visibility: 1, genre: 1, likes: -1 }),
  ]).catch(() => {
    globalForMongo._indexes = undefined;
  });
  await globalForMongo._indexes;
  return col;
}

export async function likes(): Promise<Collection<LikeDoc>> {
  const col = (await client()).db(process.env.MONGODB_DB ?? "commitfm").collection<LikeDoc>("likes");
  globalForMongo._likeIndexes ??= col.createIndex({ login: 1, year: 1, liker: 1 }, { unique: true }).catch(() => {
    globalForMongo._likeIndexes = undefined;
  });
  await globalForMongo._likeIndexes;
  return col;
}

export async function pingDatabase() {
  const c = await client();
  const started = performance.now();
  await c.db("admin").command({ ping: 1 });
  return Math.round(performance.now() - started);
}
