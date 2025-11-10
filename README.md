# Branchly

An open-source, self-hosted task management platform (Branchly) enhanced with AI capabilities for intelligent task organization, project management, and team collaboration.

## Features

### Core Features
- **Task Management**: Create and manage tasks, subtasks, and projects with hierarchical organization
- **Multiple Views**: List, Kanban board, Gantt chart, and table views for task visualization
- **Team Collaboration**: Real-time collaboration with team members
- **Cross-Platform**: Web-based with real-time synchronization

### AI Features
- **AI Task Prioritization**: Automatically prioritize tasks based on deadlines, dependencies, and user behavior
- **Task Summarization**: Generate natural language summaries of projects and progress
- **AI Assistant**: Chat-style assistant for reminders, insights, and timeline forecasting
- **Smart Scheduling**: Auto-allocate time blocks respecting deadlines and priorities
- **Gamification**: Points, badges, and leaderboards to motivate team members
- **Interactive Notifications**: AI-generated motivational popups and reminders

## Tech Stack

- **Frontend**: React + Tailwind CSS
- **Backend API**: Node.js + Express
- **AI Services**: Python Django
- **Database**: PostgreSQL (with MongoDB option)
- **Real-time**: WebSockets
- **AI Integration**: Google AI Studio (Text-Bison)

## Installation in a New System

### Prerequisites
- Docker Desktop (latest version)
- Docker Compose
- Git
- A text editor (VS Code recommended)
- Web browser (Chrome/Firefox/Edge)

### Method 1: Docker Deployment (Recommended)

1. Clone the repository and prepare environment:
```bash
# Clone the repository
git clone <repository-url>
cd mini-projext

# Copy environment example files
cp .env.example .env
```

2. Configure environment variables in .env:
```env
# Database Configuration (Choose one)
# Option 1: Use local PostgreSQL container
DATABASE_URL=postgresql://postgres:yourpassword@postgres:5432/taskmanager

# Option 2: Use Neon.tech (recommended for production)
# DATABASE_URL=postgresql://<user>:<password>@ep-xxxxx.region.aws.neon.tech/<dbname>?sslmode=require
# PGSSLMODE=require

# Other Required Settings
JWT_SECRET=your-secure-jwt-secret
REDIS_URL=redis://redis:6379
CORS_ORIGIN=http://localhost:3000
SYNC_DB=true

# Optional Settings
NODE_ENV=production
DB_POOL_MAX=5
DB_POOL_MIN=0
```

3. Start the application:
```bash
# Build and start all services
docker-compose up --build -d

# Check logs for any errors
docker-compose logs -f
```

4. Access the application:
- Frontend: http://localhost:3000
- API Health Check: http://localhost:5000/api/health

5. Verify the setup:
- Create a new account
- Create a team
- Try real-time features using multiple browsers
- Test database persistence by restarting containers

### Method 2: Local Development Setup

1. Install required software:
- Node.js 18+ (https://nodejs.org)
- Python 3.9+ (https://python.org)
- PostgreSQL 14+ (https://postgresql.org)
- Redis (https://redis.io)

2. Clone and setup:
```bash
# Clone repository
git clone <repository-url>
cd mini-projext

# Install dependencies
cd server && npm install
cd ../client && npm install
cd ../ai-service && pip install -r requirements.txt
cd ..

# Copy and configure environment files
cp .env.example .env
```

3. Set up the database:
```bash
# Create database
createdb taskmanager

# Run migrations
cd server && npm run migrate
```

4. Start services (in separate terminals):
```bash
# Start Redis
redis-server

# Start backend
cd server && npm run dev

# Start frontend
cd client && npm start

# Start AI service
cd ai-service && python manage.py runserver
```

### Troubleshooting Common Issues

1. Database Connection Issues:
- Check if PostgreSQL is running: `docker-compose ps` or `pg_isready`
- Verify DATABASE_URL format
- Ensure database exists: `createdb taskmanager`
- Check Neon.tech console for connection issues

2. Port Conflicts:
- Default ports needed: 3000, 5000, 5432, 6379
- Check for conflicts: `netstat -ano | findstr "3000 5000 5432 6379"`
- Stop conflicting services or change ports in docker-compose.yml

3. Network Issues:
- Ensure Docker network is working: `docker network ls`
- Check firewall settings
- Verify CORS_ORIGIN matches your frontend URL

4. Data Persistence:
- Docker volumes are created automatically
- Data persists between container restarts
- Check volume mounts: `docker volume ls`

1. Clone the repository
```bash
git clone <repository-url>
	cd taskmind
```

2. Install dependencies
```bash
npm run install:all
```

3. Configure environment variables
```bash
cp server/.env.example server/.env
cp ai-service/.env.example ai-service/.env
```

4. Set up the database
```bash
# PostgreSQL
createdb taskmanager
cd server && npm run migrate

# Or configure MongoDB connection
```

5. Start the development servers
```bash
npm run dev
```

The application will be available at:
- Frontend: http://localhost:3000
- Backend API: http://localhost:5000
- AI Service: http://localhost:8000

## Docker Deployment

```bash
docker-compose up -d
```

### Using a managed Postgres (Neon)

If you want to run Branchly against a Neon (neon.tech) Postgres instance, set `DATABASE_URL` in your project root `.env` to the Neon connection string (Neon requires SSL). Example:

```
DATABASE_URL=postgresql://<user>:<password>@ep-xxxxx.region.aws.neon.tech/<dbname>?sslmode=require
PGSSLMODE=require
```

We added support for `DATABASE_URL` in `server/config/database.js` so the backend will use that connection string automatically. If `DATABASE_URL` is present the app will enable SSL and use conservative connection pool defaults (see `DB_POOL_MAX` / `DB_POOL_MIN` in `.env.example`).

If you are migrating data from a local Postgres (the compose `postgres` service) into Neon, see `MIGRATION.md` for exact `pg_dump` / `psql` commands.


## Configuration

### Environment Variables

**Server (.env)**
```
PORT=5000
DB_HOST=localhost
DB_PORT=5432
DB_NAME=taskmanager
DB_USER=postgres
DB_PASSWORD=your_password
JWT_SECRET=your_jwt_secret
GOOGLE_API_KEY=your_google_ai_studio_key
REDIS_URL=redis://localhost:6379
```

**AI Service (.env)**
```
SECRET_KEY=your_django_secret
DATABASE_URL=postgresql://user:pass@localhost/taskmanager
GOOGLE_API_KEY=your_google_ai_studio_key
```

## API Documentation

See `docs/API.md` for comprehensive API documentation.

## License

MIT License

