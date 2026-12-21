'use strict';
const { DatabaseSync } = require('node:sqlite');
const { randomUUID } = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');

function normalizeStudent(student = {}) {
  return {
    ...student, id: student.id || randomUUID(), gender: student.gender || '',
    birthday: student.birthday || '', weight: student.weight || '',
    height: student.height || '', bloodType: student.bloodType || '', image: student.image || '',
    teacherAssignments: Array.isArray(student.teacherAssignments) ? student.teacherAssignments : [],
    skills: student.skills || { communication: 0, teamwork: 0, problemSolving: 0, leadership: 0, creativity: 0, discipline: 0 },
    grades: Array.isArray(student.grades) ? student.grades : [],
    notes: Array.isArray(student.notes) ? student.notes : []
  };
}
function normalizeClass(item = {}) {
  return { ...item, id: item.id || randomUUID(), name: item.name || 'Untitled Class',
    description: item.description || '', students: Array.isArray(item.students) ? item.students.map(normalizeStudent) : [] };
}
function createDatabase(filename) {
  fs.mkdirSync(path.dirname(filename), { recursive: true, mode: 0o700 });
  const db = new DatabaseSync(filename);
  fs.chmodSync(filename, 0o600);
  db.exec(`
    PRAGMA busy_timeout = 5000;
    CREATE TABLE IF NOT EXISTS users (id TEXT PRIMARY KEY, username TEXT UNIQUE NOT NULL, password TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS classes (id TEXT PRIMARY KEY, name TEXT NOT NULL, description TEXT, data TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS meta (key TEXT PRIMARY KEY, value TEXT);
  `);
  if (!db.prepare('SELECT id FROM users LIMIT 1').get()) {
    db.prepare('INSERT INTO users (id, username, password) VALUES (?, ?, ?)').run(randomUUID(), 'teacher', '123456');
  }
  const publicUser = user => user ? { id: user.id, username: user.username } : null;
  function currentUser() {
    const row = db.prepare('SELECT value FROM meta WHERE key = ?').get('currentUser');
    if (!row) return null;
    const saved = JSON.parse(row.value);
    if (!saved?.username) return null;
    return db.prepare('SELECT id, username, password FROM users WHERE username = ?').get(saved.username) || null;
  }
  function requireLogin() { if (!currentUser()) throw new Error('Please log in first.'); }
  function setSession(user) {
    db.prepare('DELETE FROM meta WHERE key = ?').run('currentUser');
    if (user) db.prepare('INSERT INTO meta (key, value) VALUES (?, ?)').run('currentUser', JSON.stringify(publicUser(user)));
  }
  function transaction(fn) {
    db.exec('BEGIN IMMEDIATE');
    try { const result = fn(); db.exec('COMMIT'); return result; }
    catch (error) { db.exec('ROLLBACK'); throw error; }
  }
  function getClasses() {
    return db.prepare('SELECT data FROM classes ORDER BY name COLLATE NOCASE').all().map(row => JSON.parse(row.data));
  }
  function replaceClasses(items) {
    if (!Array.isArray(items)) throw new Error('Classes must be an array.');
    const classes = items.map(normalizeClass);
    db.prepare('DELETE FROM classes').run();
    const insert = db.prepare('INSERT INTO classes (id, name, description, data) VALUES (?, ?, ?, ?)');
    for (const item of classes) insert.run(item.id, item.name, item.description, JSON.stringify(item));
  }
  function backup() {
    return { users: db.prepare('SELECT id, username, password FROM users').all().map(row => ({ ...row })),
      classes: getClasses(), currentUser: publicUser(currentUser()) };
  }
  function importBackup(data) {
    if (!data || !Array.isArray(data.users) || !Array.isArray(data.classes) || !data.users.length) {
      throw new Error('Backup must contain at least one user and a classes array.');
    }
    const users = data.users.map(user => {
      if (!user || typeof user.username !== 'string' || !user.username.trim() || typeof user.password !== 'string' || !user.password) throw new Error('Invalid user in backup.');
      return { id: user.id || randomUUID(), username: user.username, password: user.password };
    });
    return transaction(() => {
      db.prepare('DELETE FROM users').run();
      const insert = db.prepare('INSERT INTO users (id, username, password) VALUES (?, ?, ?)');
      for (const user of users) insert.run(user.id, user.username, user.password);
      replaceClasses(data.classes);
      const selected = users.find(user => user.username === data.currentUser?.username) || users[0];
      setSession(selected);
      return { success: true };
    });
  }
  return {
    invoke(operation, payload) {
      switch (operation) {
        case 'current-user': return publicUser(currentUser());
        case 'login': {
          if (typeof payload?.username !== 'string' || typeof payload?.password !== 'string') return { success: false, message: 'Invalid username or password' };
          const user = db.prepare('SELECT id, username, password FROM users WHERE username = ? AND password = ?').get(payload.username, payload.password);
          if (!user) return { success: false, message: 'Invalid username or password' };
          setSession(user); return { success: true, user: publicUser(user) };
        }
        case 'logout': setSession(null); return { success: true };
        case 'classes:get': requireLogin(); return getClasses();
        case 'classes:save': requireLogin(); return transaction(() => { replaceClasses(payload); return { success: true }; });
        case 'backup:export': requireLogin(); return backup();
        case 'backup:import': requireLogin(); return importBackup(payload);
        default: throw new Error('Unknown database operation.');
      }
    },
    close() { db.close(); }
  };
}
module.exports = { createDatabase };
