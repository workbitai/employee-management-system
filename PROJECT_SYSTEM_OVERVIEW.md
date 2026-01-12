# BitAI Project System Overview

## 📋 System Architecture

### Technology Stack
- **Backend**: FastAPI (Python) with MongoDB (Motor - async driver)
- **Frontend**: React with Tailwind CSS, Shadcn UI components
- **Real-time**: WebSocket for notifications and chat
- **Authentication**: JWT (JSON Web Tokens)
- **Database**: MongoDB (collections listed below)

---

## 🗄️ Database Collections (MongoDB)

### 1. **users** Collection
- Stores user accounts with roles (CEO, Manager, Team Lead, Developer, Designer, QA Tester)
- Fields: `id`, `email`, `name`, `role`, `password` (hashed), `department`, `salary`, `hourly_rate`, `manager_id`, `team_lead_id`, `is_active`, `created_at`
- **Access**: CEO can CRUD, others can view

### 2. **projects** Collection
- Stores project information
- Fields: `id`, `name`, `description`, `budget`, `start_date`, `end_date`, `created_by`, `team_members[]`, `status`, `created_at`
- **Access**: CEO/Manager can create, all team members can view

### 3. **modules** Collection
- Stores modules within projects (hours-first model)
- Fields: `id`, `project_id`, `name`, `description`, `allocated_hours`, `consumed_hours`, `assigned_to` (single user), `status`, `created_at`
- **Key**: Timer reduces `remaining_hours = allocated_hours - consumed_hours`

### 4. **tasks** Collection
- Stores tasks within modules
- Fields: `id`, `module_id`, `title`, `description`, `assigned_to`, `estimated_hours`, `actual_hours`, `status`, `priority`, `created_at`
- **Note**: Tasks are optional, timers can run without tasks

### 5. **timelogs** Collection
- Stores all timer entries (start/stop times)
- Fields: `id`, `user_id`, `project_id`, `module_id`, `task_id`, `task_name`, `task_description`, `start_time`, `end_time`, `duration` (hours), `status` (running/stopped), `approval_status`, `stop_reason`, `created_at`
- **Auto-stop**: Runs at midnight IST and 2 PM IST (lunch break)

### 6. **daily_reports** Collection
- Stores daily work reports submitted by users
- Fields: `id`, `user_id`, `user_name`, `date`, `work_summary`, `hours_worked`, `projects[]`, `blockers`, `next_day_plan`, `submitted_at`
- **Access**: Users create, Managers/CEO can view all

### 7. **attendance** Collection
- Stores check-in/check-out records
- Fields: `id`, `user_id`, `date`, `check_in`, `check_out`, `status`, `total_hours`
- **Note**: Required before starting timer

### 8. **chat_streams** Collection
- Stores chat channels/streams (like Slack channels)
- Fields: `id`, `name`, `type` (project/team/department/organization/direct), `description`, `project_id`, `members[]`, `created_by`, `created_at`

### 9. **chat_messages** Collection
- Stores messages in chat streams
- Fields: `id`, `stream_id`, `topic`, `sender_id`, `sender_name`, `message_text`, `attachments[]`, `mentions[]`, `reactions[]`, `read_by[]`, `reply_to`, `forwarded_from`, `timestamp`, `is_deleted`, `edited_at`
- **File Storage**: Files stored in `backend/uploads/chat_files/`

### 10. **direct_messages** Collection
- Stores direct messages between users
- Fields: `id`, `sender_id`, `receiver_id`, `message_text`, `attachments[]`, `is_read`, `read_at`, `reply_to`, `timestamp`, `is_deleted`
- **File Storage**: Files stored in `backend/uploads/chat_files/`

### 11. **bugs** Collection
- Stores bug reports from QA testers
- Fields: `id`, `project_id`, `title`, `description`, `severity`, `status`, `reported_by`, `reporter_name`, `assigned_to`, `screenshots[]`, `steps_to_reproduce`, `expected_behavior`, `actual_behavior`, `created_at`, `resolved_at`

### 12. **notifications** Collection
- Stores user notifications
- Fields: `id`, `user_id`, `sender_id`, `sender_name`, `notification_type`, `type`, `title`, `message`, `reference_id`, `is_read`/`read`, `created_at`
- **Real-time**: Delivered via WebSocket

### 13. **calendar_events** Collection
- Stores holidays, vacations, events
- Fields: `id`, `title`, `description`, `date` (YYYY-MM-DD), `event_type` (holiday/vacation/event), `created_by`, `created_by_name`, `created_at`
- **Access**: CEO only

### 14. **estimation_requests** Collection
- Stores requests for more hours on modules
- Fields: `id`, `module_id`, `module_name`, `project_id`, `project_name`, `user_id`, `user_name`, `requested_hours`, `current_hours`, `reason`, `status`, `approved_by`, `approved_at`, `rejection_reason`, `created_at`
- **Workflow**: User requests → Manager/CEO approves/rejects → Module hours updated

### 15. **audit_logs** Collection
- Stores system audit trail
- Fields: `id`, `action`, `entity_type`, `entity_id`, `user_id`, `performed_by`, `details`, `timestamp`
- **Events**: Auto-logout, timer approvals, salary updates, etc.

### 16. **payroll_entries** Collection
- Stores monthly payroll calculations
- Fields: `id`, `user_id`, `user_name`, `month` (YYYY-MM), `hourly_rate`, `approved_hours`, `pending_hours`, `manual_adjustment_hours`, `total_salary`, `status` (draft/finalized), `finalized_by`, `finalized_at`, `created_at`
- **Access**: CEO view only

---

## 🔄 Data Flow Architecture

### Frontend → Backend Flow:
1. **User Action** (e.g., start timer, submit report)
2. **API Call** via `api.js` (axios) with JWT token in headers
3. **Backend Route** (`/api/*` endpoints in `server.py`)
4. **Authentication** (JWT token validation via `get_current_user()`)
5. **Database Operation** (MongoDB via Motor async driver)
6. **Response** (JSON data back to frontend)
7. **State Update** (React component state updated)
8. **UI Re-render** (Component displays new data)

### Real-time Flow (WebSocket):
1. **Event Trigger** (timer stop, new message, notification)
2. **WebSocket Message** sent via `ConnectionManager`
3. **Frontend Receives** via `WebSocketContext`
4. **State Update** triggers UI refresh

---

## 🔐 Authentication Flow

1. **Login**: User enters email/password → `/api/auth/login`
2. **JWT Token**: Backend returns JWT token + user data
3. **Storage**: Token stored in `localStorage`
4. **Header**: Token added to all API requests: `Authorization: Bearer <token>`
5. **Validation**: Every API call validates token via `get_current_user()`

---

## 📊 Key Features & Data Relationships

### Timer System:
- **Start**: Creates entry in `timelogs` with `status: "running"`
- **Stop**: Updates `timelogs` with `end_time`, `duration`, `status: "stopped"`
- **Module Update**: `consumed_hours` incremented in `modules` collection
- **Auto-stop**: Midnight IST and 2 PM IST (lunch break) auto-stop all running timers

### Project → Module → Task Hierarchy:
```
Project (has many) → Modules (has one) → Assigned User
                    ↓
                  Tasks (optional)
```

### Hours-First Model:
- Projects: No hour tracking
- Modules: Track `allocated_hours` vs `consumed_hours`
- Timer reduces remaining hours
- Cannot start timer if `remaining_hours <= 0`

### Role-Based Access:
- **CEO**: Full access to everything
- **Manager**: Project/module management, view reports
- **Team Lead**: View team data, manage tasks
- **Developer/Designer**: Timer, reports, own data
- **QA Tester**: Bug reports, timer (no project required)

---

## 🗂️ File Storage

- **Location**: `backend/uploads/chat_files/`
- **Upload**: Files uploaded via FormData to `/api/chat/messages` or `/api/dm/messages`
- **Storage**: Files saved with UUID filenames
- **Database**: File paths stored in `attachments[]` array

---

## 🔄 Background Jobs (Cron)

1. **Auto-logout at Midnight** (00:00 IST)
   - Stops all running timers
   - Updates `consumed_hours` in modules
   - Creates notifications

2. **Auto-lunch Break** (14:00 IST / 2:00 PM IST)
   - Stops all running timers for 30-minute break
   - Updates module hours

3. **Check Exhausted Module Hours** (Every 5 minutes)
   - Checks if running timers exceed module hours
   - Auto-stops if hours exhausted

---

## 📡 API Endpoints Summary

### Authentication:
- `POST /api/auth/login` - Login
- `GET /api/auth/me` - Get current user

### Users:
- `GET /api/users` - List users (CEO only)
- `POST /api/users` - Create user (CEO only)
- `PUT /api/users/{id}` - Update user (CEO only)
- `PUT /api/users/{id}/salary` - Update salary (CEO only)

### Projects:
- `GET /api/projects` - List projects
- `POST /api/projects` - Create project (CEO/Manager)
- `GET /api/projects/{id}` - Get project details

### Modules:
- `GET /api/modules?project_id={id}` - List modules
- `POST /api/modules` - Create module

### Timers:
- `POST /api/timelogs/start` - Start timer
- `PUT /api/timelogs/{id}/stop` - Stop timer
- `GET /api/timelogs/active` - Get active timer
- `GET /api/timelogs` - List all timelogs

### Reports:
- `POST /api/reports` - Submit daily report
- `GET /api/reports` - List reports

### Attendance:
- `POST /api/attendance/check-in` - Check in
- `POST /api/attendance/check-out` - Check out
- `GET /api/attendance` - List attendance records

### Chat:
- `GET /api/chat/streams` - List chat streams
- `POST /api/chat/messages` - Send message
- `GET /api/chat/messages?stream_id={id}&topic={topic}` - Get messages

### Bugs:
- `GET /api/bugs` - List bugs
- `POST /api/bugs` - Create bug report

### Calendar:
- `GET /api/calendar/events` - List events
- `POST /api/calendar/events` - Create event (CEO only)
- `GET /api/calendar/working-days/{year}/{month}` - Get working days

---

## 🎯 Common Data Issues to Check

### 1. **Data Storage Issues:**
- ✅ Check if data is being inserted into correct collection
- ✅ Verify field names match Pydantic models
- ✅ Check datetime serialization (ISO format)
- ✅ Verify ObjectId removal (using `{"_id": 0}` in queries)

### 2. **Data Display Issues:**
- ✅ Check API response format matches frontend expectations
- ✅ Verify data is being fetched correctly (network tab)
- ✅ Check if date/time formatting is correct
- ✅ Verify role-based filtering is working

### 3. **Common Problems:**
- Missing `{"_id": 0}` in queries (ObjectId serialization error)
- Datetime objects not converted to ISO strings
- Missing error handling in frontend API calls
- WebSocket connection issues
- Missing JWT token in API requests

---

## 📝 Next Steps

Now that you understand the system architecture:
1. **Tell me your specific data storage issues** (what's not saving correctly?)
2. **Tell me your data display issues** (what's not showing correctly?)
3. I'll investigate and fix them!

---

*Document generated after comprehensive codebase analysis*

