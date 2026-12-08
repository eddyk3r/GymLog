import mysql from "mysql2/promise";

// Pool-ul refolosește conexiuni, în loc să deschidă una la fiecare cerere
export const pool = mysql.createPool({
  host: process.env.DB_HOST || "localhost",
  port: Number(process.env.DB_PORT) || 3306,
  user: process.env.DB_USER || "gymlog",
  password: process.env.DB_PASSWORD || "",
  database: process.env.DB_NAME || "gymlog",
  charset: "utf8mb4",
  // datele (istoric.data) se scriu și se citesc în UTC, ca în ISO-ul trimis de frontend
  timezone: "Z",
  waitForConnections: true,
  connectionLimit: 10,
});

// TIMESTAMP (created_at) se citește în fusul orar al sesiunii: îl fixăm pe UTC,
// ca să se potrivească cu timezone: "Z" de mai sus
pool.pool.on("connection", (conn) => {
  conn.query("SET time_zone = '+00:00'");
});
