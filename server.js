const express = require('express');
const bodyParser = require('body-parser');
const cors = require('cors');
const db = require('./database');

const app = express();
app.use(bodyParser.json());
app.use(cors())
// Home
app.get('/', (req, res) => {
  res.send('Campus Event Management API running');
});

// Create Event
app.post('/events', (req, res) => {
  const { college_id, title, description, event_type, start_date, end_date } = req.body;
  if (!college_id || !title || !event_type || !start_date || !end_date) {
    return res.status(400).json({ error: 'Missing required fields' });
  }
  const sql = `
    INSERT INTO events (college_id, title, description, event_type, start_date, end_date)
    VALUES (?, ?, ?, ?, ?, ?)
  `;
  const params = [college_id, title, description, event_type, start_date, end_date];
  db.run(sql, params, function(err) {
    if (err) {
      return res.status(500).json({ error: err.message });
    }
    res.json({ event_id: this.lastID });
  });
});

// Create Student
app.post('/students', (req, res) => {
  const { name, email, college_id } = req.body;
  if (!name || !email || !college_id) {
    return res.status(400).json({ error: 'Missing required fields' });
  }
  const sql = `
    INSERT INTO students (name, email, college_id)
    VALUES (?, ?, ?)
  `;
  const params = [name, email, college_id];
  db.run(sql, params, function(err) {
    if (err) {
      return res.status(500).json({ error: err.message });
    }
    res.json({ student_id: this.lastID });
  });
});

// Register Student for Event
app.post('/registrations', (req, res) => {
  const { event_id, student_id } = req.body;
  if (!event_id || !student_id) {
    return res.status(400).json({ error: 'Missing required fields' });
  }
  const sql = `
    INSERT INTO registrations (event_id, student_id)
    VALUES (?, ?)
  `;
  db.run(sql, [event_id, student_id], function(err) {
    if (err) {
      if (err.message.includes('UNIQUE')) {
        return res.status(400).json({ error: 'Student already registered for this event' });
      }
      return res.status(500).json({ error: err.message });
    }
    res.json({ registration_id: this.lastID });
  });
});

// Mark Attendance
app.post('/attendance', (req, res) => {
  const { event_id, student_id } = req.body;
  if (!event_id || !student_id) {
    return res.status(400).json({ error: 'Missing required fields' });
  }
  const sql = `
    INSERT INTO attendance (event_id, student_id)
    VALUES (?, ?)
  `;
  db.run(sql, [event_id, student_id], function(err) {
    if (err) {
      if (err.message.includes('UNIQUE')) {
        return res.status(400).json({ error: 'Attendance already marked for this student/event' });
      }
      return res.status(500).json({ error: err.message });
    }
    res.json({ attendance_id: this.lastID });
  });
});

// Submit Feedback
app.post('/feedback', (req, res) => {
  const { event_id, student_id, rating, comments } = req.body;
  if (!event_id || !student_id || !rating) {
    return res.status(400).json({ error: 'Missing required fields' });
  }
  if (rating < 1 || rating > 5) {
    return res.status(400).json({ error: 'Rating must be between 1 and 5' });
  }
  const sql = `
    INSERT INTO feedback (event_id, student_id, rating, comments)
    VALUES (?, ?, ?, ?)
  `;
  db.run(sql, [event_id, student_id, rating, comments || ''], function(err) {
    if (err) {
      if (err.message.includes('UNIQUE')) {
        return res.status(400).json({ error: 'Feedback already submitted for this event/student' });
      }
      return res.status(500).json({ error: err.message });
    }
    res.json({ feedback_id: this.lastID });
  });
});

// GET all events
app.get('/events', (req, res) => {
  db.all('SELECT * FROM events', [], (err, rows) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json({ events: rows });
  });
});

// GET all students
app.get('/students', (req, res) => {
  db.all('SELECT * FROM students', [], (err, rows) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json({ students: rows });
  });
});

// GET all registrations
app.get('/registrations', (req, res) => {
  db.all('SELECT * FROM registrations', [], (err, rows) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json({ registrations: rows });
  });
});

// GET all attendance records
app.get('/attendance', (req, res) => {
  db.all('SELECT * FROM attendance', [], (err, rows) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json({ attendance: rows });
  });
});

// GET all feedback
app.get('/feedback', (req, res) => {
  db.all('SELECT * FROM feedback', [], (err, rows) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json({ feedback: rows });
  });
});

// Event Popularity Report
app.get('/report/popular-events', (req, res) => {
  const sql = `
    SELECT e.event_id, e.title, COUNT(r.registration_id) AS registrations
    FROM events e
    LEFT JOIN registrations r ON e.event_id = r.event_id
    GROUP BY e.event_id
    ORDER BY registrations DESC
  `;
  db.all(sql, [], (err, rows) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json({ events: rows });
  });
});

// Student Participation Report
app.get('/report/student-participation', (req, res) => {
  const sql = `
    SELECT s.student_id, s.name, COUNT(a.attendance_id) AS attended_events
    FROM students s
    LEFT JOIN attendance a ON s.student_id = a.student_id
    GROUP BY s.student_id
    ORDER BY attended_events DESC
  `;
  db.all(sql, [], (err, rows) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json({ students: rows });
  });
});

// Average Feedback Score Per Event
app.get('/report/event-feedback', (req, res) => {
  const sql = `
    SELECT e.event_id, e.title, ROUND(AVG(f.rating), 2) AS avg_rating, COUNT(f.feedback_id) AS feedback_count
    FROM events e
    LEFT JOIN feedback f ON e.event_id = f.event_id
    GROUP BY e.event_id
    ORDER BY avg_rating DESC
  `;
  db.all(sql, [], (err, rows) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json({ events: rows });
  });
});

// Top 3 Most Active Students
app.get('/report/top-students', (req, res) => {
  const sql = `
    SELECT s.student_id, s.name, COUNT(a.attendance_id) AS attended_events
    FROM students s
    LEFT JOIN attendance a ON s.student_id = a.student_id
    GROUP BY s.student_id
    ORDER BY attended_events DESC
    LIMIT 3
  `;
  db.all(sql, [], (err, rows) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json({ top_students: rows });
  });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Server listening on port ${PORT}`);
});