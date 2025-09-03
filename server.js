const express = require("express");
const mysql = require("mysql2");
const path = require("path");

const app = express();
app.use(express.urlencoded({ extended: true })); // handles form posts
app.use(express.static(path.join(__dirname, "public"))); // serves index.html

// one simple connection (fine for assignment)
const db = mysql.createConnection({
  host: "127.0.0.1",
  user: "root",   // change if you set a password
  password: "",
  database: "clubdb",
});
db.connect((err) => {
  if (err) { console.error("DB connect error:", err.message); process.exit(1); }
  console.log("MySQL connected");
});

function htmlPage(title, body) {
  return `<!doctype html><html><head><meta charset="utf-8"><title>${title}</title>
  <style>body{font-family:sans-serif;padding:16px} .ok{color:green} .err{color:crimson}</style>
  </head><body>${body}<p><a href="/">Back</a></p></body></html>`;
}

function isEmail(s){ return /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[A-Za-z]{2,}$/.test(s); }

// INSERT
app.post("/insert", (req, res) => {
  const { firstName, lastName, email, dob, gender, membership, country } = req.body || {};
  let interests = req.body["interests[]"] ?? req.body.interests; // could be string or array
  if (!Array.isArray(interests)) interests = interests ? [interests] : [];
  const interestsCSV = interests.join(", ");

  if (!firstName || !lastName || !email || !dob) {
    return res.send(htmlPage("Error", `<p class="err">Missing required fields.</p>`));
  }
  if (!isEmail(email)) {
    return res.send(htmlPage("Error", `<p class="err">Invalid email format.</p>`));
  }

  const sql = `INSERT INTO users (first_name,last_name,email,dob,gender,membership,interests,country)
               VALUES (?,?,?,?,?,?,?,?)`;
  const params = [
    firstName, lastName, email, dob,
    gender || "Other", membership || "Regular",
    interestsCSV, country || "Canada"
  ];
  db.query(sql, params, (err, result) => {
    if (err) {
      if (err.code === "ER_DUP_ENTRY") {
        return res.send(htmlPage("Error", `<p class="err">Email already exists.</p>`));
      }
      return res.send(htmlPage("Error", `<p class="err">DB error.</p>`));
    }
    res.send(htmlPage("Inserted", `<p class="ok">Inserted! New ID = ${result.insertId}</p>`));
  });
});

// VIEW (by ID)
app.get("/view", (req, res) => {
  const id = Number(req.query.userId);
  if (!Number.isInteger(id) || id <= 0) {
    return res.send(htmlPage("Error", `<p class="err">Enter a valid numeric User ID.</p>`));
  }
  db.query("SELECT * FROM users WHERE id = ?", [id], (err, rows) => {
    if (err) return res.send(htmlPage("Error", `<p class="err">DB error.</p>`));
    if (rows.length === 0) return res.send(htmlPage("Not found", `<p class="err">User not found.</p>`));
    const u = rows[0];
    res.send(htmlPage("User", `
      <h3>User #${u.id}</h3>
      <table border="1" cellpadding="6">
        <tr><td>First</td><td>${u.first_name}</td></tr>
        <tr><td>Last</td><td>${u.last_name}</td></tr>
        <tr><td>Email</td><td>${u.email}</td></tr>
        <tr><td>DOB</td><td>${String(u.dob).substring(0,10)}</td></tr>
        <tr><td>Gender</td><td>${u.gender||""}</td></tr>
        <tr><td>Membership</td><td>${u.membership||""}</td></tr>
        <tr><td>Interests</td><td>${u.interests||""}</td></tr>
        <tr><td>Country</td><td>${u.country||""}</td></tr>
      </table>
    `));
  });
});

// UPDATE (full update by ID)
app.post("/update", (req, res) => {
  const id = Number(req.body.userId);
  const { firstName, lastName, email, dob, gender, membership, country } = req.body || {};
  let interests = req.body["interests[]"] ?? req.body.interests;
  if (!Number.isInteger(id) || id <= 0) {
    return res.send(htmlPage("Error", `<p class="err">Enter a valid numeric User ID.</p>`));
  }
  if (!firstName || !lastName || !email || !dob) {
    return res.send(htmlPage("Error", `<p class="err">Missing required fields.</p>`));
  }
  if (!isEmail(email)) {
    return res.send(htmlPage("Error", `<p class="err">Invalid email format.</p>`));
  }
  if (!Array.isArray(interests)) interests = interests ? [interests] : [];
  const interestsCSV = interests.join(", ");

  const sql = `UPDATE users SET first_name=?, last_name=?, email=?, dob=?, gender=?, membership=?, interests=?, country=? WHERE id=?`;
  const params = [
    firstName, lastName, email, dob,
    gender || "Other", membership || "Regular",
    interestsCSV, country || "Canada", id
  ];
  db.query(sql, params, (err, result) => {
    if (err) {
      if (err.code === "ER_DUP_ENTRY") {
        return res.send(htmlPage("Error", `<p class="err">Email already exists.</p>`));
      }
      return res.send(htmlPage("Error", `<p class="err">DB error.</p>`));
    }
    if (result.affectedRows === 0) return res.send(htmlPage("Not found", `<p class="err">User not found.</p>`));
    res.send(htmlPage("Updated", `<p class="ok">Updated user #${id}</p>`));
  });
});

// DELETE (by ID)
app.post("/delete", (req, res) => {
  const id = Number(req.body.userId);
  if (!Number.isInteger(id) || id <= 0) {
    return res.send(htmlPage("Error", `<p class="err">Enter a valid numeric User ID.</p>`));
  }
  db.query("DELETE FROM users WHERE id = ?", [id], (err, result) => {
    if (err) return res.send(htmlPage("Error", `<p class="err">DB error.</p>`));
    if (result.affectedRows === 0) return res.send(htmlPage("Not found", `<p class="err">User not found.</p>`));
    res.send(htmlPage("Deleted", `<p class="ok">Deleted user #${id}</p>`));
  });
});

app.listen(3000, () => console.log("Open http://localhost:3000"));
