const express = require("express");
const { authRequired } = require("../middlewares/auth");
const {
  createDog,
  adoptDog,
  removeDog,
  listRegisteredDogs,
  listAdoptedDogs
} = require("../controllers/dogs.controller");

const router = new express.Router();


router.use(authRequired);

router.post("/", createDog);
router.post("/:id/adopt", adoptDog);
router.delete("/:id", removeDog);

router.get("/registered", listRegisteredDogs);
router.get("/adopted", listAdoptedDogs);

module.exports = router;
