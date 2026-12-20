import { MongoClient } from "mongodb";
import { createApp } from "./app.js";
const db = new MongoClient(
  process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/cloudlens",
  { serverSelectionTimeoutMS: 5000 },
);
try {
  await db.connect();
  const app = await createApp(db.db().collection("plans"));
  app.listen(3000, "127.0.0.1", () =>
    console.log("CloudLens at http://127.0.0.1:3000"),
  );
} catch (error) {
  console.error("Check MongoDB and MONGODB_URI.", error.name);
  await db.close();
  process.exitCode = 1;
}
