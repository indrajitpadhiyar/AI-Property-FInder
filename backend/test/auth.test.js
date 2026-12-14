import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import mongoose from "mongoose";
import jwt from "jsonwebtoken";
import app from "../app.js";
import User from "../src/model/user.model.js";
import { JWT_SECRET } from "../src/env/env.js";

test("register and login", async (t) => {
  const dbName = "auth_test_" + randomUUID().replaceAll("-", "");
  await mongoose.connect(process.env.TEST_MONGO_URI || "mongodb://127.0.0.1:27017", {
    dbName, serverSelectionTimeoutMS: 5000,
  });
  t.after(async () => {
    try {
      if (mongoose.connection.name === dbName) await mongoose.connection.dropDatabase();
    } finally {
      await mongoose.disconnect();
    }
  });
  await User.init();
  const server = app.listen(0, "127.0.0.1");
  await new Promise(resolve => server.once("listening", resolve));
  t.after(() => server.close());
  const account = { username: "tester", email: "Test@example.org", password: "test-pass-123" };
  async function post(path, body, status) {
    const response = await fetch(`http://127.0.0.1:${server.address().port}/api/auth/${path}`, {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    assert.equal(response.status, status);
    return response.json();
  }
  await post("register", { ...account, password: "short" }, 400);
  const { user } = await post("register", account, 201);
  assert.equal(user.password, undefined);
  assert.equal(user.email, "test@example.org");
  assert.notEqual((await User.findById(user.id).select("+password")).password, account.password);
  await post("register", { ...account, username: "other", email: user.email }, 409);
  await post("register", { ...account, email: "other@example.org" }, 409);
  await post("login", { ...account, password: "wrong" }, 401);
  await post("login", { ...account, email: "unknown@example.org" }, 401);
  const result = await post("login", { email: user.email, password: account.password }, 200);
  assert.deepEqual(result.user, user);
  const claims = jwt.verify(result.token, JWT_SECRET);
  assert.equal(claims.sub, user.id);
  assert.equal(claims.exp - claims.iat, 3600);
});
