process.env.JWT_SECRET = "test_secret";

const request = require("supertest");
const { expect } = require("chai");
const app = require("../app");
const { setupTestDB, teardownTestDB, clearCollections } = require("./setup");

describe("Auth", function () {
  before(async function () {
    await setupTestDB();
  });

  beforeEach(async function () {
    await clearCollections();
  });

  after(async function () {
    await teardownTestDB();
  });

  it("registers a user", async function () {
    const res = await request(app)
      .post("/auth/register")
      .send({ username: "derek", password: "password123" });

    expect(res.status).to.equal(201);
    expect(res.body.user).to.have.property("username", "derek");
    expect(res.body.user).to.have.property("id");
  });

  it("logs in and returns a token", async function () {
    await request(app)
      .post("/auth/register")
      .send({ username: "derek", password: "password123" });

    const res = await request(app)
      .post("/auth/login")
      .send({ username: "derek", password: "password123" });

    expect(res.status).to.equal(200);
    expect(res.body).to.have.property("token");
  });

  it("rejects invalid login", async function () {
    const res = await request(app)
      .post("/auth/login")
      .send({ username: "nope", password: "nope" });

    expect(res.status).to.equal(401);
  });
});
