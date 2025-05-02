CREATE TABLE users (
  id SERIAL PRIMARY KEY,
  student_id VARCHAR(50) UNIQUE NOT NULL,
  email VARCHAR(255) UNIQUE NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE events (
  id SERIAL PRIMARY KEY,
  title VARCHAR(255) NOT NULL,
  description TEXT,
  date DATE NOT NULL,
  time TIME NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE appointments (
  id SERIAL PRIMARY KEY,
  user_id INTEGER REFERENCES users(id),
  counselor VARCHAR(255) NOT NULL,
  service VARCHAR(100) NOT NULL,
  date DATE NOT NULL,
  time TIME NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE event_registrations (
  id SERIAL PRIMARY KEY,
  user_id INTEGER REFERENCES users(id),
  event_id INTEGER REFERENCES events(id),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(user_id, event_id)
);

CREATE TABLE resources (
  id SERIAL PRIMARY KEY,
  title VARCHAR(255) NOT NULL,
  description TEXT,
  url VARCHAR(255) NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Insert sample data
INSERT INTO users (student_id, email, password_hash) VALUES
  ('STU001', 'student1@[institution].edu', '$2b$10$examplehash1'),
  ('STU002', 'student2@[institution].edu', '$2b$10$examplehash2');

INSERT INTO events (title, description, date, time) VALUES
  ('Stress Management 101', 'Learn techniques to manage stress effectively.', '2025-05-10', '14:00:00'),
  ('Career Planning Workshop', 'Explore career paths and build your resume.', '2025-05-15', '10:00:00');

INSERT INTO resources (title, description, url) VALUES
  ('Mental Health Guide', 'Tips for maintaining mental well-being.', 'https://example.com/mental-health'),
  ('Study Skills', 'Improve your academic performance.', 'https://example.com/study-skills');