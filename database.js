const sqlite3 = require('sqlite3').verbose();

const DBSOURCE = "campus_event.db";

let db = new sqlite3.Database(DBSOURCE, (err) => {
  if (err) {
    console.error(err.message);
    throw err;
  }

  db.run(`CREATE TABLE IF NOT EXISTS colleges (
    college_id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT
  )`);

  db.run(`CREATE TABLE IF NOT EXISTS students (
    student_id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT,
    email TEXT,
    college_id INTEGER,
    FOREIGN KEY (college_id) REFERENCES colleges(college_id)
  )`);

  db.run(`CREATE TABLE IF NOT EXISTS events (
    event_id INTEGER PRIMARY KEY AUTOINCREMENT,
    college_id INTEGER,
    title TEXT,
    description TEXT,
    event_type TEXT,
    start_date TEXT,
    end_date TEXT,
    status TEXT DEFAULT 'active',
    FOREIGN KEY (college_id) REFERENCES colleges(college_id)
  )`);

  db.run(`CREATE TABLE IF NOT EXISTS registrations (
    registration_id INTEGER PRIMARY KEY AUTOINCREMENT,
    event_id INTEGER,
    student_id INTEGER,
    registration_date TEXT DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(event_id, student_id),
    FOREIGN KEY (event_id) REFERENCES events(event_id),
    FOREIGN KEY (student_id) REFERENCES students(student_id)
  )`);

  db.run(`CREATE TABLE IF NOT EXISTS attendance (
    attendance_id INTEGER PRIMARY KEY AUTOINCREMENT,
    event_id INTEGER,
    student_id INTEGER,
    attendance_date TEXT DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(event_id, student_id),
    FOREIGN KEY (event_id) REFERENCES events(event_id),
    FOREIGN KEY (student_id) REFERENCES students(student_id)
  )`);

  db.run(`CREATE TABLE IF NOT EXISTS feedback (
    feedback_id INTEGER PRIMARY KEY AUTOINCREMENT,
    event_id INTEGER,
    student_id INTEGER,
    rating INTEGER CHECK(rating BETWEEN 1 AND 5),
    comments TEXT,
    UNIQUE(event_id, student_id),
    FOREIGN KEY (event_id) REFERENCES events(event_id),
    FOREIGN KEY (student_id) REFERENCES students(student_id)
  )`);
});

module.exports = db;