# Student Profile Management System

A **React + Vite web application** that allows teachers to manage classes and student profiles. The system supports class management, student records, grade tracking, notes, and skill visualization using a hexagon radar chart.

Data is stored using a SQLite database through a Node.js + Express backend.

The system also supports JSON backup import/export for data migration and recovery.


## macOS desktop edition (1.0.0)

The desktop edition wraps the original React interface in a macOS application using Electron. The original web edition is still available and the original visual design, pages, route definitions, student tools and reports remain in place. The desktop uses an isolated IPC bridge and SQLite in the main process instead of a separate Express server. It works without a browser or an external server after installation.

### Build the DMG

**Requirements:** macOS 13 Ventura or later, Apple Silicon or Intel (64-bit), [Node.js 24 LTS](https://nodejs.org/) (22.13+ also supported for building), and internet access during the first build to download npm and Electron dependencies. No Apple Developer account is required for the default local, ad-hoc-signed build.

1. Unzip this project into a writable folder on your Mac.
2. Double-click **Build macOS DMG.command** in Finder. The script detects your Mac architecture, installs dependencies, builds the frontend, runs the SQLite tests, and generates the disk image in `release/`.
3. Open the generated `Student-Profile-System-1.0.0-arm64.dmg` (Apple Silicon) or `Student-Profile-System-1.0.0-x64.dmg` (Intel).
4. Drag **Student Profile System.app** to Applications, then launch it. The installed app does not need Node.js, npm, or a running server.

Alternatively, open Terminal in the extracted project folder and run:

```bash
chmod +x "Build macOS DMG.command"
./"Build macOS DMG.command"
```

To request a particular architecture or both separate installers:

```bash
./"Build macOS DMG.command" --arm64
./"Build macOS DMG.command" --x64
./"Build macOS DMG.command" --both
```

The build script is macOS-only. Its first run downloads dependencies; subsequent builds may reuse npm caches. The installer is ad-hoc signed for personal use, not Developer ID signed or Apple-notarized. For external distribution, configure a Developer ID certificate and notarization; do not disable Gatekeeper. If macOS blocks a trusted locally built copy, review the message under System Settings > Privacy & Security.

### Desktop navigation

The same Login, Dashboard, Class and Student Detail pages are used, with the same buttons, forms, layout, styling, charts, sorting and PDF export code. A desktop-only HashRouter lets routes work inside the bundled app, while the web version still uses BrowserRouter. The native Navigate menu adds Back (Command-[), Forward (Command-]) and Reload. The File menu includes Show Data Folder.

### Existing student records and backups

The desktop installer starts with an empty class list and the original default teacher login (`teacher` / `123456`). The supplied `backend/students.sqlite` and `student_profile_backup.json` remain in this source project but are not included in the installer. Source archives and backups may contain student photos, identifying information and plaintext credentials; keep them private.

To move records, export a fresh JSON backup in the original web dashboard if you have made changes since this archive. In the desktop app, log in, use the existing dashboard **Import Backup** control, select `student_profile_backup.json` (or your fresh export), and confirm the overwrite. This replaces the desktop database's users and classes. Use Export Backup before importing into an existing installation. Alternatively, with both apps fully quit, copy the original `backend/students.sqlite` into the desktop data folder as `students.sqlite`; back up any existing destination first. The root-level `students.sqlite` supplied in the original archive is empty and is not the active web database.

Desktop database location:

```text
~/Library/Application Support/Student Profile System/students.sqlite
```

The application updates do not replace this file. Records are local to this Mac and are not automatically synchronized with the web edition or other Macs. Original credential and backup formats are retained for compatibility; the original login is not suitable as a strong security boundary. The database and exported JSON are not encrypted by the app. Use FileVault, a restricted macOS account and careful backup handling before storing real student records; stronger authentication and encryption are needed for institutional deployment.

### Development and validation

```bash
npm ci
npm run build -- --base=./ --outDir desktop/renderer --emptyOutDir
npm --prefix desktop install
npm --prefix desktop test
npm --prefix desktop start
```

The original browser workflow below remains available. The desktop package uses Electron 45.2.1 and electron-builder 26.18.1, and Node's built-in SQLite engine to avoid native-addon ABI rebuilds. The desktop's React page, styling and component source is reused, not reimplemented.

Validation completed during conversion: four SQLite tests (authentication, CRUD/persistence, backup import/export and rollback, legacy backup normalization); source syntax checks for all 21 JavaScript/JSX files; original SQLite and JSON migration tested on copies. The actual macOS DMG build and visual desktop smoke test have not been run because the conversion environment is Linux and cannot download the required npm/Electron binaries. Run the build script on a Mac, then check login, class navigation, student CRUD, drag-and-drop, PDF export, JSON backup and app restart before relying on it for real records.

---

## Inspiration

This project was inspired by the Japanese drama **The Queen's Classroom (女王の教室)**, where a teacher uses a comprehensive student management system to track student records and classroom performance. The idea behind this application is to recreate a similar system using modern web technologies, allowing teachers to manage classes, student profiles, grades, notes, and skill assessments in a centralized platform.

---
# Demo
## Real World Live Demo

[![Student Management System Demo](https://img.youtube.com/vi/OLBE4jLOxog/0.jpg)](https://youtu.be/OLBE4jLOxog)
---

# Features

## Authentication

- Simple teacher login system
- Credentials stored in SQLite database
- Protected routes to prevent unauthorized access

## Class Management

- Create new classes
- Edit class information
- Delete classes
- View students in each class
- Export all stored data to a JSON backup file
- Import a JSON backup file on another computer and continue editing

## Student Management

- Add students to a class
- Edit student information
- Delete students
- Upload and display student profile images
- Drag-and-drop to reorder students
- Categorize students by gender
- Show male and female student sections separately
- Automatically update student sequence numbers after reordering

## Student Profile Page

Each student has a dedicated page displaying:

- Student name
- Student ID
- Gender
- Birthday
- Weight
- Height
- Blood type
- Profile image
- Skill hexagon chart
- Teacher assignments
- Grades
- Notes
- Download student report as PDF

## Teacher Assignment Management

Each student can have different teachers for different levels.

- Add teacher assignments
- Edit teacher assignments
- Delete teacher assignments

Fields include:

- Level
- Teacher name

## Grade Management

- Add grades
- Edit grades
- Delete grades

Fields include:

- Subject
- Date
- Type (Quiz / Test / Exam)
- Score

## Notes System

- Add notes
- Edit notes
- Delete notes

Used for teacher observations or feedback.

## Skill Visualization

Student performance is visualized using a **hexagon radar chart** with the following skills:

- Communication
- Teamwork
- Problem Solving
- Leadership
- Creativity
- Discipline

## PDF Export

The system allows teachers to download an individual student profile as a PDF file.

The exported PDF includes:

- Student name
- Student ID
- Gender
- Birthday
- Weight
- Height
- Blood type
- Student profile image
- Skill summary
- Teacher assignments
- Grades list
- Notes

---

# Technologies Used

- React
- Vite
- Tailwind CSS
- React Router
- Recharts (Radar Chart)
- @dnd-kit/core
- @dnd-kit/sortable
- @dnd-kit/utilities
- jsPDF
- jspdf-autotable
- Lucide React Icons
- Node.js
- Express.js
- SQLite (better-sqlite3)
- JSON Backup Import/Export

---

# Project Structure
```bash
src
│
├── components
│   ├── ClassCard.jsx
│   ├── StudentCard.jsx
│   ├── Navbar.jsx
│   ├── ProtectedRoute.jsx
│   ├── SkillRadarChart.jsx
│   ├── StudentFormModal.jsx
│   ├── GradeFormModal.jsx
│   └── NoteFormModal.jsx
│
├── pages
│   ├── LoginPage.jsx
│   ├── DashboardPage.jsx
│   ├── ClassPage.jsx
│   └── StudentDetailPage.jsx
│
├── context
│   ├── AuthContext.jsx
│   └── SchoolContext.jsx
│
├── utils
│   └── storage.js
│
├── backend
│   ├── server.js
│   ├── students.sqlite
│   └── package.json
│
├── App.jsx
├── main.jsx
└── index.css
```

# How Data is Stored

The application uses SQLite as the primary database.

Database file:

```text
backend/students.sqlite
```

## Database Tables

### users

Stores teacher login information.

### classes

Stores class information and student records.

### meta

Stores application metadata such as the current logged-in user.

---

## Backup System

### Export Data

The Export Data button generates a JSON backup file from SQLite.

Example:

```text
student_profile_backup_YYYY-MM-DD.json
```

### Import Data

The Import Data button restores a JSON backup into SQLite.

### Legacy Migration

Existing `student_profile_backup.json` files can be migrated into SQLite during setup.

# Installation

1. Clone the repository
```bash
git clone https://github.com/JarvisLam-LemonCEO/Student-Profile-System.git
```

2. Enter the project folder
```bash
cd student-profile-system
```

3. Install frontend dependencies

```bash
npm install
```

4. Install backend dependencies in the backend folder

```bash
cd backend
npm install
```

5. Run backend

```bash
node server.js
```

Backend URL:

```text
http://localhost:3001
```

6. Run frontend

```bash
npm run dev
```

7. Open browser

```text
http://localhost:5173
```

# Screenshots
![Login Page](screenshots/1.png)
![Dashboard Page](screenshots/5.png)
![Class Page](screenshots/6.png)
![Student Detail Page](screenshots/7.png)

# Limitations
1. Passwords are currently stored without encryption
2. SQLite database is stored locally on the machine running the backend
3. No cloud synchronization
4. Single-teacher authentication model
5. Not intended for production use without additional security improvements

This design is intended for learning and demonstration purposes.

# Future Improvements
Possible enhancements:
1. Secure authentication with hashed passwords
2. Cloud database support (PostgreSQL / MySQL)PostgreSQL)
3. Secure authentication with hashed passwords
4. Multiple teacher accounts
5. Student search and filtering
6. Export/import class data
7. Dark mode support
8. Image compression

License
This project is for educational purposes.

