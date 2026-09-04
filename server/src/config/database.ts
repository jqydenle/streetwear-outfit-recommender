import { MongoClient } from "mongodb";

export function createMongoClient() {
  const uri = process.env.MONGODB_URI;

  if (!uri) {
    throw new Error("MONGODB_URI is not defined");
  }

  return new MongoClient(uri);
}

export async function connectToDatabase() {
  const client = createMongoClient();

  await client.connect();

  console.log("Connected to MongoDB");

  return client.db("streetwear-recommender");
}
