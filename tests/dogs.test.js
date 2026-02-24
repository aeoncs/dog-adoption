process.env.JWT_SECRET = "test_secret";

const request = require("supertest");
const { expect } = require("chai");
const app = require("../app");
const { setupTestDB, teardownTestDB, clearCollections } = require("./setup");

async function registerAndLogin(username) {
  await request(app).post("/auth/register").send({ username, password: "password123" });
  const res = await request(app).post("/auth/login").send({ username, password: "password123" });
  return res.body.token;
}

describe("Dogs", function () {
  before(async function () {
    await setupTestDB();
  });

  beforeEach(async function () {
    await clearCollections();
  });

  after(async function () {
    await teardownTestDB();
  });

  it("requires auth to create a dog", async function () {
    const res = await request(app).post("/dogs").send({ name: "Buddy", description: "Sweet" });
    expect(res.status).to.equal(401);
  });

  it("creates a dog when authenticated", async function () {
    const token = await registerAndLogin("owner1");

    const res = await request(app)
      .post("/dogs")
      .set("Authorization", `Bearer ${token}`)
      .send({ name: "Buddy", description: "Sweet dog" });

    expect(res.status).to.equal(201);
    expect(res.body.dog).to.have.property("name", "Buddy");
  });

  it("prevents adopting your own dog", async function () {
    const token = await registerAndLogin("owner1");

    const dogRes = await request(app)
      .post("/dogs")
      .set("Authorization", `Bearer ${token}`)
      .send({ name: "Buddy", description: "Sweet dog" });

    const dogId = dogRes.body.dog._id;

    const adoptRes = await request(app)
      .post(`/dogs/${dogId}/adopt`)
      .set("Authorization", `Bearer ${token}`)
      .send({ thankYouMessage: "Thanks!" });

    expect(adoptRes.status).to.equal(403);
  });

  it("allows adoption by non-owner and blocks double adoption", async function () {
    const ownerToken = await registerAndLogin("owner1");
    const adopterToken = await registerAndLogin("adopter1");

    const dogRes = await request(app)
      .post("/dogs")
      .set("Authorization", `Bearer ${ownerToken}`)
      .send({ name: "Buddy", description: "Sweet dog" });

    const dogId = dogRes.body.dog._id;

    const adopt1 = await request(app)
      .post(`/dogs/${dogId}/adopt`)
      .set("Authorization", `Bearer ${adopterToken}`)
      .send({ thankYouMessage: "Thank you for taking care of Buddy!" });

    expect(adopt1.status).to.equal(200);
    expect(adopt1.body.dog).to.have.property("thankYouMessage");

    const adopt2 = await request(app)
      .post(`/dogs/${dogId}/adopt`)
      .set("Authorization", `Bearer ${adopterToken}`)
      .send({ thankYouMessage: "Again!" });

    expect(adopt2.status).to.equal(409);
  });

  it("prevents removing adopted dogs and prevents removing others' dogs", async function () {
    const ownerToken = await registerAndLogin("owner1");
    const otherToken = await registerAndLogin("other1");
    const adopterToken = await registerAndLogin("adopter1");

    const dogRes = await request(app)
      .post("/dogs")
      .set("Authorization", `Bearer ${ownerToken}`)
      .send({ name: "Buddy", description: "Sweet dog" });

    const dogId = dogRes.body.dog._id;

    // other user cannot delete
    const delOther = await request(app)
      .delete(`/dogs/${dogId}`)
      .set("Authorization", `Bearer ${otherToken}`);

    expect(delOther.status).to.equal(403);

    // adopt the dog
    await request(app)
      .post(`/dogs/${dogId}/adopt`)
      .set("Authorization", `Bearer ${adopterToken}`)
      .send({ thankYouMessage: "Thanks!" });

    // owner cannot delete adopted dog
    const delAdopted = await request(app)
      .delete(`/dogs/${dogId}`)
      .set("Authorization", `Bearer ${ownerToken}`);

    expect(delAdopted.status).to.equal(409);
  });

  it("lists registered dogs with status filter + pagination", async function () {
    const ownerToken = await registerAndLogin("owner1");
    const adopterToken = await registerAndLogin("adopter1");

    // create 2 dogs
    const d1 = await request(app)
      .post("/dogs")
      .set("Authorization", `Bearer ${ownerToken}`)
      .send({ name: "A", description: "d1" });

    await request(app)
      .post("/dogs")
      .set("Authorization", `Bearer ${ownerToken}`)
      .send({ name: "B", description: "d2" });

    // adopt one
    await request(app)
      .post(`/dogs/${d1.body.dog._id}/adopt`)
      .set("Authorization", `Bearer ${adopterToken}`)
      .send({ thankYouMessage: "Thanks!" });

    // available only
    const available = await request(app)
      .get("/dogs/registered?status=available&page=1&limit=10")
      .set("Authorization", `Bearer ${ownerToken}`);

    expect(available.status).to.equal(200);
    expect(available.body.dogs.length).to.equal(1);

    // adopted only
    const adopted = await request(app)
      .get("/dogs/registered?status=adopted&page=1&limit=10")
      .set("Authorization", `Bearer ${ownerToken}`);

    expect(adopted.status).to.equal(200);
    expect(adopted.body.dogs.length).to.equal(1);
  });

  it("lists adopted dogs with pagination", async function () {
    const ownerToken = await registerAndLogin("owner1");
    const adopterToken = await registerAndLogin("adopter1");

    const dogRes = await request(app)
      .post("/dogs")
      .set("Authorization", `Bearer ${ownerToken}`)
      .send({ name: "Buddy", description: "Sweet dog" });

    await request(app)
      .post(`/dogs/${dogRes.body.dog._id}/adopt`)
      .set("Authorization", `Bearer ${adopterToken}`)
      .send({ thankYouMessage: "Thanks!" });

    const adoptedList = await request(app)
      .get("/dogs/adopted?page=1&limit=10")
      .set("Authorization", `Bearer ${adopterToken}`);

    expect(adoptedList.status).to.equal(200);
    expect(adoptedList.body.dogs.length).to.equal(1);
  });
});
