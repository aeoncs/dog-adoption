const mongoose = require("mongoose");

async function connectDB(uri, dbName) {
    if (!uri) throw new Error("MONGODB_URI required");
    if(!dbName) throw new Error("DB_NAME is required");

    await mongoose.connect(uri, { dbName });
    return mongoose.connection;
}

module.exports = { connectDB }

