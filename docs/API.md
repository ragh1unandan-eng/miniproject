# API Documentation

## Authentication

### Register
- **POST** `/api/auth/register`
- Body: `{ username, email, password, firstName?, lastName? }`
- Returns: `{ token, user }`

### Login
- **POST** `/api/auth/login`
- Body: `{ email, password }`
- Returns: `{ token, user }`

### Get Current User
- **GET** `/api/auth/me`
- Headers: `Authorization: Bearer <token>`
- Returns: User object

## Tasks

### Get All Tasks
- **GET** `/api/tasks`
- Query params: `projectId?, status?, assigneeId?, priority?, search?`
- Returns: Array of tasks

### Get Task by ID
- **GET** `/api/tasks/:id`
- Returns: Task object

### Create Task
- **POST** `/api/tasks`
- Body: `{ title, description?, projectId?, priority?, dueDate?, assigneeId? }`
- Returns: Created task

### Update Task
- **PUT** `/api/tasks/:id`
- Body: Task fields to update
- Returns: Updated task

### Delete Task
- **DELETE** `/api/tasks/:id`
- Returns: `{ message: 'Task deleted' }`

### Get Subtasks
- **GET** `/api/tasks/:id/subtasks`
- Returns: Array of subtasks

## Projects

### Get All Projects
- **GET** `/api/projects`
- Returns: Array of projects

### Get Project by ID
- **GET** `/api/projects/:id`
- Returns: Project object

### Create Project
- **POST** `/api/projects`
- Body: `{ name, description?, color?, icon? }`
- Returns: Created project

### Update Project
- **PUT** `/api/projects/:id`
- Body: Project fields to update
- Returns: Updated project

### Delete Project
- **DELETE** `/api/projects/:id`
- Returns: `{ message: 'Project deleted' }`

## Teams

### Get All Teams
- **GET** `/api/teams`
- Returns: Array of teams

### Get Team by ID
- **GET** `/api/teams/:id`
- Returns: Team object

### Create Team
- **POST** `/api/teams`
- Body: `{ name, description? }`
- Returns: Created team

### Add Team Member
- **POST** `/api/teams/:id/members`
- Body: `{ userId, role? }`
- Returns: Team member object

## AI Features

### Prioritize Tasks
- **POST** `/api/ai/prioritize`
- Body: `{ taskIds: string[] }`
- Returns: `{ priorities: [{ taskId, score }] }`

### Get Project Summary
- **GET** `/api/ai/summary/:projectId`
- Returns: `{ summary: string, stats: {...} }`

### AI Assistant Chat
- **POST** `/api/ai/assistant/chat`
- Body: `{ message: string, context?: object }`
- Returns: `{ response: string }`

### Smart Scheduling
- **POST** `/api/ai/schedule`
- Body: `{ taskIds: string[], startDate: string, endDate: string }`
- Returns: `{ schedule: [...] }`

## Gamification

### Complete Task
- **POST** `/api/gamification/complete-task/:taskId`
- Returns: `{ points, totalPoints, level, badges }`

### Get Leaderboard
- **GET** `/api/gamification/leaderboard`
- Query params: `limit?, period?`
- Returns: Array of users

### Get User Stats
- **GET** `/api/gamification/stats`
- Returns: `{ points, level, badges, completedTasks, inProgressTasks, overdueTasks }`

## Notifications

### Get All Notifications
- **GET** `/api/notifications`
- Query params: `unread?`
- Returns: Array of notifications

### Mark Notification as Read
- **PUT** `/api/notifications/:id/read`
- Returns: Updated notification

### Mark All as Read
- **PUT** `/api/notifications/read-all`
- Returns: `{ message: 'All notifications marked as read' }`

### Generate Motivational Notification
- **POST** `/api/notifications/generate-motivational`
- Returns: Created notification

