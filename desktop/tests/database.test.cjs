'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { createDatabase } = require('../database.cjs');

function fixture(t) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'student-profile-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const filename = path.join(dir, 'students.sqlite');
  return { filename, open: () => createDatabase(filename) };
}
const login = db => db.invoke('login', { username: 'teacher', password: '123456' });
const sample = [{ id: 'class-1', name: 'Class A', description: 'Test', students: [
  { id: 'student-1', name: 'Example Student', studentId: '001', gender: 'Female', birthday: '2012-01-01',
    height: '150', weight: '40', bloodType: 'A', image: 'data:image/png;base64,AAAA',
    skills: { communication: 70, teamwork: 80, problemSolving: 60, leadership: 90, creativity: 75, discipline: 85 },
    grades: [{ id: 'grade-1', subject: 'Math', grade: 92 }], notes: [{ id: 'note-1', content: 'Example note' }],
    teacherAssignments: [{ id: 'teacher-1', level: 'P1', teacherName: 'Example Teacher' }] }
] }];

test('first-run login, incorrect credentials, and protected access', t => {
  const db = fixture(t).open(); t.after(() => db.close());
  assert.equal(db.invoke('current-user'), null);
  assert.throws(() => db.invoke('classes:get'), /log in/);
  assert.equal(db.invoke('login', { username: 'teacher', password: 'wrong' }).success, false);
  const result = login(db); assert.equal(result.success, true); assert.equal(result.user.username, 'teacher');
  assert.equal('password' in result.user, false);
  assert.deepEqual(db.invoke('classes:get'), []);
  db.invoke('logout'); assert.equal(db.invoke('current-user'), null);
  assert.throws(() => db.invoke('backup:export'), /log in/);
});
test('class and student data survive reopening, updates, ordering and deletion', t => {
  const { open } = fixture(t); let db = open(); login(db);
  db.invoke('classes:save', sample); assert.deepEqual(db.invoke('classes:get'), sample);
  db.close(); db = open(); t.after(() => db.close());
  assert.equal(db.invoke('current-user').username, 'teacher'); assert.deepEqual(db.invoke('classes:get'), sample);
  const updated = structuredClone(sample); updated[0].students.unshift({ ...updated[0].students[0], id: 'student-2', studentId: '002' });
  updated[0].students[1].grades[0].grade = 95;
  db.invoke('classes:save', updated); assert.deepEqual(db.invoke('classes:get'), updated);
  db.invoke('classes:save', []); assert.deepEqual(db.invoke('classes:get'), []);
});
test('JSON backup roundtrip and rollback on invalid backup', t => {
  const db = fixture(t).open(); t.after(() => db.close()); login(db); db.invoke('classes:save', sample);
  const data = db.invoke('backup:export'); db.invoke('classes:save', []);
  db.invoke('backup:import', data); assert.deepEqual(db.invoke('classes:get'), sample);
  assert.throws(() => db.invoke('backup:import', { users: [], classes: [] }));
  assert.throws(() => db.invoke('backup:import', { ...data, classes: [sample[0], sample[0]] }));
  assert.deepEqual(db.invoke('classes:get'), sample);
});
test('existing web backup format is normalized and imported', t => {
  const db = fixture(t).open(); t.after(() => db.close()); login(db);
  db.invoke('backup:import', { users: [{ id: 'old-user', username: 'teacher', password: '123456' }], classes: [{ name: 'Old class', students: [{ name: 'Old student' }] }], currentUser: { username: 'teacher', password: '123456' } });
  const [item] = db.invoke('classes:get'); assert.ok(item.id); assert.ok(item.students[0].id);
  assert.deepEqual(item.students[0].teacherAssignments, []); assert.deepEqual(item.students[0].grades, []);
  assert.equal(db.invoke('current-user').id, 'old-user');
});
