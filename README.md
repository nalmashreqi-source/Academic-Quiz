# Academic-Quiz
System for easy learning
# Academic-Quiz (AcadmicQuize)

A web-based academic quiz & platform management system built with Clean Architecture.

## Technology Stack
- **Frontend:** React + TypeScript (Vite)
- **Backend:** NestJS + TypeScript (Clean Architecture)
- **Database & ORM:** PostgreSQL + Prisma

## Project Structure
```text
Academic-Quiz/
├── frontend/              # React + TypeScript application (feature-based)
├── backend/               # NestJS + TypeScript application (Clean Architecture)
├── docs/
│   ├── requirements/      # Approved requirements
│   ├── diagrams/          # UML, ERD, and architecture diagrams
│   ├── database/          # Database documentation
│   └── api/               # API documentation
├── README.md
└── .gitignore
```

## Environment Setup

### Backend
Copy `backend/.env.example` to `backend/.env` and update the local database credentials:
```env
DATABASE_URL="postgresql://USER:PASSWORD@localhost:5432/academia_quiz_db"
PORT=3000
```

### Frontend
Copy `frontend/.env.example` to `frontend/.env`:
```env
VITE_API_BASE_URL=http://localhost:3000/api
```

## Run Backend
```bash
cd backend
npm install
npm run start:dev
```
The API will be available at `http://localhost:3000/api`.

## Run Frontend
```bash
cd frontend
npm install
npm run dev
```
The frontend will be available at `http://localhost:5173`.

*(Run each application in a separate terminal.)*
