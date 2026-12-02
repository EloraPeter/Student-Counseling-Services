const path = require('path');
const express = require('express');
const { Pool } = require('pg');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const nodemailer = require('nodemailer');
const cors = require('cors');
const cookieParser = require('cookie-parser');
const session = require('express-session');
const dotenv = require('dotenv');
const { loadConfig } = require('./config');

dotenv.config({ path: path.join(__dirname, '.env') });
const config = loadConfig();

const app = express();
app.use(express.json({ limit: '16kb' }));
app.use(cors({
  origin(origin, callback) {
    if (!origin || config.allowedOrigins.has(origin)) return callback(null, true);
    return callback(new Error('Origin is not allowed by the CORS policy.'));
  },
  credentials: true,
}));
app.use(cookieParser());
app.use(session({
  secret: config.sessionSecret,
  resave: false,
  saveUninitialized: false,
  cookie: {
    httpOnly: true,
    sameSite: 'lax',
    secure: config.nodeEnv === 'production',
    maxAge: 15 * 60 * 1000,
  },
}));

const pool = new Pool(config.database);

const transporter = config.email.user && config.email.password
  ? nodemailer.createTransport({
      service: config.email.service,
      auth: { user: config.email.user, pass: config.email.password },
    })
  : null;

    // Middleware to verify JWT
    const authenticateJWT = (req, res, next) => {
      const token = req.headers.authorization?.split(' ')[1];
      if (!token) return res.status(401).json({ message: 'No token provided' });

      jwt.verify(token, config.jwtSecret, (err, user) => {
        if (err) return res.status(403).json({ message: 'Invalid token' });
        req.user = user;
        next();
      });
    };

    // Generate CSRF token
    const generateCsrfToken = () => {
      return require('crypto').randomBytes(32).toString('hex');
    };

    // CSRF token endpoint
    app.get('/api/csrf-token', (req, res) => {
      const csrfToken = generateCsrfToken();
      req.session.csrfToken = csrfToken;
      res.json({ csrfToken });
    });

    // Middleware to verify CSRF token
    const verifyCsrfToken = (req, res, next) => {
      const csrfToken = req.body._csrf || req.headers['x-csrf-token'];
      if (!csrfToken || csrfToken !== req.session.csrfToken) {
        return res.status(403).json({ message: 'Invalid CSRF token' });
      }
      next();
    };

    // Login
    app.post('/api/login', async (req, res) => {
      const { studentId, password } = req.body;
      try {
        const result = await pool.query('SELECT * FROM users WHERE student_id = $1', [studentId]);
        const user = result.rows[0];
        if (!user || !(await bcrypt.compare(password, user.password_hash))) {
          return res.status(401).json({ message: 'Invalid credentials' });
        }
        const token = jwt.sign({ id: user.id, studentId: user.student_id }, config.jwtSecret, { expiresIn: '1h' });
        res.json({ token });
      } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Server error' });
      }
    });

    // Get events
    app.get('/api/events', async (req, res) => {
      try {
        const result = await pool.query('SELECT * FROM events WHERE date >= CURRENT_DATE ORDER BY date, time');
        res.json({ events: result.rows });
      } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Server error' });
      }
    });

    // Get user appointments
    app.get('/api/appointments', authenticateJWT, async (req, res) => {
      try {
        const result = await pool.query('SELECT * FROM appointments WHERE user_id = $1 ORDER BY date, time', [req.user.id]);
        res.json({ appointments: result.rows });
      } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Server error' });
      }
    });

    // Get user event registrations
    app.get('/api/registrations', authenticateJWT, async (req, res) => {
      try {
        const result = await pool.query(
          'SELECT e.* FROM events e JOIN event_registrations er ON e.id = er.event_id WHERE er.user_id = $1',
          [req.user.id]
        );
        res.json({ events: result.rows });
      } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Server error' });
      }
    });

    // Get resources
    app.get('/api/resources', authenticateJWT, async (req, res) => {
      try {
        const result = await pool.query('SELECT * FROM resources');
        res.json({ resources: result.rows });
      } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Server error' });
      }
    });

    // Book appointment
    app.post('/api/appointments', authenticateJWT, verifyCsrfToken, async (req, res) => {
      const { counselor, service, date, time } = req.body;
      if (!transporter) return res.status(503).json({ message: 'Appointment email delivery is not configured.' });
      try {
        const result = await pool.query(
          'INSERT INTO appointments (user_id, counselor, service, date, time) VALUES ($1, $2, $3, $4, $5) RETURNING *',
          [req.user.id, counselor, service, date, time]
        );
        const appointment = result.rows[0];
        const userResult = await pool.query('SELECT email FROM users WHERE id = $1', [req.user.id]);
        const userEmail = userResult.rows[0].email;
        await transporter.sendMail({
          from: config.email.user,
          to: userEmail,
          subject: 'Appointment Confirmation',
          text: `Your appointment with ${counselor} for ${service} on ${date} at ${time} has been booked.`
        });
        res.json({ appointment });
      } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Server error' });
      }
    });

    // Register for event
    app.post('/api/registrations', authenticateJWT, verifyCsrfToken, async (req, res) => {
      const { eventId } = req.body;
      if (!transporter) return res.status(503).json({ message: 'Registration email delivery is not configured.' });
      try {
        const eventResult = await pool.query('SELECT * FROM events WHERE id = $1', [eventId]);
        const event = eventResult.rows[0];
        if (!event) return res.status(404).json({ message: 'Event not found' });

        await pool.query(
          'INSERT INTO event_registrations (user_id, event_id) VALUES ($1, $2) ON CONFLICT DO NOTHING',
          [req.user.id, eventId]
        );
        const userResult = await pool.query('SELECT email FROM users WHERE id = $1', [req.user.id]);
        const userEmail = userResult.rows[0].email;
        await transporter.sendMail({
          from: config.email.user,
          to: userEmail,
          subject: 'Event Registration Confirmation',
          text: `You have registered for ${event.title} on ${event.date} at ${event.time}.`
        });
        res.json({ message: 'Registered successfully' });
      } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Server error' });
      }
    });

    // Get available time slots
    app.get('/api/timeslots', async (req, res) => {
      const { counselor, date } = req.query;
      try {
        const result = await pool.query(
          'SELECT time FROM appointments WHERE counselor = $1 AND date = $2',
          [counselor, date]
        );
        const bookedTimes = result.rows.map(row => row.time);
        const allTimes = ['09:00:00', '10:00:00', '11:00:00', '14:00:00', '15:00:00'];
        const availableTimes = allTimes.filter(time => !bookedTimes.includes(time));
        res.json({ timeslots: availableTimes });
      } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Server error' });
      }
    });

    // Serve static files
    app.use(express.static(path.join(__dirname, 'public')));

    app.listen(config.port, () => console.log(`Server running on port ${config.port}`));
