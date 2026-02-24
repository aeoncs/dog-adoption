require("dotenv").config();

const express = require("express");
const cors = require("cors");

const { connectDB } = require("./db");
const authRoutes = require("./routes/auth.routes");
const dogRoutes = require("./routes/dogs.routes");
const { notFound, errorHandler } = require("./middlewares/error");

const app = express();


app.use(express.json());


app.use(cors());

// Routes
app.get("/health", (req, res) => res.json({ ok: true }));

app.use("/auth", authRoutes);
app.use("/dogs", dogRoutes);

// 404 + error handler
app.use(notFound);
app.use(errorHandler);

// Only start server if run directly
if (require.main === module) {
  const PORT = process.env.PORT || 3000;

  connectDB(process.env.MONGODB_URI, process.env.DB_NAME)
    .then(() => {
      app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
    })
    .catch((err) => {
      console.error("Failed to start server:", err);
      process.exit(1);
    });
}

module.exports = app;
