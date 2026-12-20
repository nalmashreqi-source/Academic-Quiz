import 'dotenv/config';
import { randomBytes, scrypt as scryptCallback } from 'node:crypto';
import { promisify } from 'node:util';
import pg from 'pg';

const scrypt = promisify(scryptCallback);
const KEY_LENGTH = 64;

async function hashPassword(plainText) {
  const salt = randomBytes(16).toString('hex');
  const derivedKey = await scrypt(plainText, salt, KEY_LENGTH);
  return `${salt}:${derivedKey.toString('hex')}`;
}

const connectionString = process.env.DATABASE_URL;
if (!connectionString) {
  throw new Error('DATABASE_URL is not set in backend/.env');
}

const SEED_USERS = [
  {
    email: 'admin@academiaquiz.edu',
    fullName: 'System Admin',
    password: 'AdminPassword123!',
    role: 'ADMIN',
  },
  {
    email: 'instructor1@academiaquiz.edu',
    fullName: 'Dr. Nada Al-Mashreqi',
    password: 'InstructorPassword123!',
    role: 'INSTRUCTOR',
  },
  {
    email: 'instructor2@academiaquiz.edu',
    fullName: 'Dr. Fatima Mohammed',
    password: 'InstructorPassword123!',
    role: 'INSTRUCTOR',
  },
  {
    email: 'student1@academiaquiz.edu',
    fullName: 'Yasmin Al-Dubaei',
    password: 'StudentPassword123!',
    role: 'STUDENT',
  },
  {
    email: 'student2@academiaquiz.edu',
    fullName: 'Walaa Riyadh',
    password: 'StudentPassword123!',
    role: 'STUDENT',
  },
  {
    email: 'student3@academiaquiz.edu',
    fullName: 'Wijdan Al-Hamoudi',
    password: 'StudentPassword123!',
    role: 'STUDENT',
  },
];

async function main() {
  const client = new pg.Client({ connectionString });
  await client.connect();

  try {
    console.log('Seeding Academia Quiz database...');

    const usersByEmail = new Map();

    for (const user of SEED_USERS) {
      const existing = await client.query(
        'SELECT id, email, role FROM "User" WHERE email = $1',
        [user.email],
      );

      if (existing.rowCount > 0) {
        const updated = await client.query(
          `UPDATE "User"
           SET "fullName" = $1, role = $2::"UserRole", "isActive" = true, "updatedAt" = NOW()
           WHERE email = $3
           RETURNING id, email, role`,
          [user.fullName, user.role, user.email],
        );
        usersByEmail.set(user.email, updated.rows[0]);
        console.log(`Updated existing user: ${user.email} (${user.role})`);
      } else {
        const passwordHash = await hashPassword(user.password);
        const inserted = await client.query(
          `INSERT INTO "User" (email, "fullName", "passwordHash", role, "isActive", "createdAt", "updatedAt")
           VALUES ($1, $2, $3, $4::"UserRole", true, NOW(), NOW())
           RETURNING id, email, role`,
          [user.email, user.fullName, passwordHash, user.role],
        );
        usersByEmail.set(user.email, inserted.rows[0]);
        console.log(`Created user: ${user.email} (${user.role})`);
      }
    }

    const instructor1 = usersByEmail.get('instructor1@academiaquiz.edu');
    const instructor2 = usersByEmail.get('instructor2@academiaquiz.edu');
    const student1 = usersByEmail.get('student1@academiaquiz.edu');
    const student2 = usersByEmail.get('student2@academiaquiz.edu');
    const student3 = usersByEmail.get('student3@academiaquiz.edu');

    const cs301 = await client.query(
      `INSERT INTO "Course" (code, title, description, "instructorId", "createdAt", "updatedAt")
       VALUES ($1, $2, $3, $4, NOW(), NOW())
       ON CONFLICT (code) DO UPDATE
       SET title = EXCLUDED.title,
           description = EXCLUDED.description,
           "instructorId" = EXCLUDED."instructorId",
           "updatedAt" = NOW()
       RETURNING id`,
      [
        'CS301',
        'Software Engineering II',
        'Clean Architecture, API design, testing, and agile teamwork.',
        instructor1.id,
      ],
    );

    const se202 = await client.query(
      `INSERT INTO "Course" (code, title, description, "instructorId", "createdAt", "updatedAt")
       VALUES ($1, $2, $3, $4, NOW(), NOW())
       ON CONFLICT (code) DO UPDATE
       SET title = EXCLUDED.title,
           description = EXCLUDED.description,
           "instructorId" = EXCLUDED."instructorId",
           "updatedAt" = NOW()
       RETURNING id`,
      [
        'SE202',
        'Database Systems',
        'Relational modeling, SQL, indexing, and PostgreSQL fundamentals.',
        instructor2.id,
      ],
    );

    const enrollments = [
      [cs301.rows[0].id, student1.id],
      [cs301.rows[0].id, student2.id],
      [cs301.rows[0].id, student3.id],
      [se202.rows[0].id, student1.id],
      [se202.rows[0].id, student2.id],
    ];

    for (const [courseId, studentId] of enrollments) {
      await client.query(
        `INSERT INTO "Enrollment" ("courseId", "studentId", "enrolledAt")
         VALUES ($1, $2, NOW())
         ON CONFLICT ("courseId", "studentId") DO NOTHING`,
        [courseId, studentId],
      );
    }

    console.log('Seeded courses: CS301, SE202 and sample enrollments.');
    console.log('Database seeding completed successfully.');
  } finally {
    await client.end();
  }
}

main().catch((error) => {
  console.error('Seed failed:', error);
  process.exitCode = 1;
});
