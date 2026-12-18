const dns = require("dns");
const mongoose = require("mongoose");

async function connectDB(uri) {
  mongoose.set("strictQuery", true);

  let conn;
  try {
    conn = await mongoose.connect(uri);
  } catch (err) {
    if (err && err.code === "ECONNREFUSED" && uri.startsWith("mongodb+srv://")) {
      dns.setServers(["8.8.8.8", "1.1.1.1"]);
      conn = await mongoose.connect(uri);
    } else {
      throw err;
    }
  }

  console.log(`[Taskboard] MongoDB connected: ${conn.connection.host}`);
  return conn;
}

module.exports = { connectDB };
