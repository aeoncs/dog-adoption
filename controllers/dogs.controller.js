const mongoose = require("mongoose");
const Dog = require("../models/Dog");

function isValidObjectId(id) {
  return mongoose.Types.ObjectId.isValid(id);
}

function parsePagination(req) {
  const page = Math.max(parseInt(req.query.page || "1", 10), 1);
  const limit = Math.min(Math.max(parseInt(req.query.limit || "10", 10), 1), 50);
  const skip = (page - 1) * limit;
  return { page, limit, skip };
}

async function createDog(req, res, next) {
  try {
    const { name, description } = req.body;
    if (!name || !description) {
      return res.status(400).json({ error: "name and description are required" });
    }

    const dog = await Dog.create({
      name,
      description,
      ownerId: req.user.userId
    });

    return res.status(201).json({ dog });
  } catch (err) {
    return next(err);
  }
}

async function adoptDog(req, res, next) {
  try {
    const { id } = req.params;
    if (!isValidObjectId(id)) {
      return res.status(400).json({ error: "invalid dog id" });
    }

    const { thankYouMessage } = req.body;
    if (!thankYouMessage || thankYouMessage.trim().length === 0) {
      return res.status(400).json({ error: "thankYouMessage is required" });
    }

    const dog = await Dog.findById(id);
    if (!dog) return res.status(404).json({ error: "dog not found" });

    // Rule: cannot adopt your own dog
    if (dog.ownerId.toString() === req.user.userId) {
      return res.status(403).json({ error: "cannot adopt a dog you registered" });
    }

    // Rule: cannot adopt a dog already adopted
    if (dog.adoptedBy) {
      return res.status(409).json({ error: "dog already adopted" });
    }

    dog.adoptedBy = req.user.userId;
    dog.adoptedAt = new Date();
    dog.thankYouMessage = thankYouMessage.trim();

    await dog.save();

    return res.json({ dog });
  } catch (err) {
    return next(err);
  }
}

async function removeDog(req, res, next) {
  try {
    const { id } = req.params;
    if (!isValidObjectId(id)) {
      return res.status(400).json({ error: "invalid dog id" });
    }

    const dog = await Dog.findById(id);
    if (!dog) return res.status(404).json({ error: "dog not found" });

    // Rule: only owner can remove
    if (dog.ownerId.toString() !== req.user.userId) {
      return res.status(403).json({ error: "cannot remove dogs registered by others" });
    }

    // Rule: cannot remove after adoption
    if (dog.adoptedBy) {
      return res.status(409).json({ error: "cannot remove an adopted dog" });
    }

    await Dog.deleteOne({ _id: id });
    return res.json({ message: "Dog removed" });
  } catch (err) {
    return next(err);
  }
}

async function listRegisteredDogs(req, res, next) {
  try {
    const { page, limit, skip } = parsePagination(req);

    const status = req.query.status; // "available" | "adopted" | undefined
    const filter = { ownerId: req.user.userId };

    if (status === "available") filter.adoptedBy = null;
    if (status === "adopted") filter.adoptedBy = { $ne: null };
    if (status && status !== "available" && status !== "adopted") {
      return res.status(400).json({ error: "status must be 'available' or 'adopted'" });
    }

    const [dogs, total] = await Promise.all([
      Dog.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
      Dog.countDocuments(filter)
    ]);

    return res.json({
      dogs,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit)
      }
    });
  } catch (err) {
    return next(err);
  }
}

async function listAdoptedDogs(req, res, next) {
  try {
    const { page, limit, skip } = parsePagination(req);

    const filter = { adoptedBy: req.user.userId };

    const [dogs, total] = await Promise.all([
      Dog.find(filter).sort({ adoptedAt: -1 }).skip(skip).limit(limit),
      Dog.countDocuments(filter)
    ]);

    return res.json({
      dogs,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit)
      }
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  createDog,
  adoptDog,
  removeDog,
  listRegisteredDogs,
  listAdoptedDogs
};
