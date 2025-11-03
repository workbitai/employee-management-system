# API Endpoint Fix Guide

## Problem
All API calls in the frontend are missing the `/api` prefix. The backend has all routes under `/api/` but the frontend is calling them without this prefix.

## Solution
Add `/api` prefix to all API calls in the frontend components.

## Files to Fix

### 1. UserManagement.js
- Line 40: `/users` → `/api/users`

### 2. TimerSummaryView.js
- Line 25: `/timelogs/daily-summary/${selectedDate}` → `/api/timelogs/daily-summary/${selectedDate}`
- Line 65: `/timelogs/active` → `/api/timelogs/active`
- Line 98: `/modules/${taskData.module_id}/can-start-timer` → `/api/modules/${taskData.module_id}/can-start-timer`

### 3. TasksView.js
- Line 24: `/tasks` → `/api/tasks`

### 4. ProjectManagement.js
- Line 59: `/projects` → `/api/projects`
- Line 70: `/modules?project_id=${projectId}` → `/api/modules?project_id=${projectId}`
- Line 79: `/users` → `/api/users`
- Line 112: `/projects/${projectId}` → `/api/projects/${projectId}`

### 5. PayrollView.js
- Line 43: `/calendar/working-days/${year}/${month}` → `/api/calendar/working-days/${year}/${month}`
- Line 47: `/payroll/users?month=${selectedMonth}` → `/api/payroll/users?month=${selectedMonth}`
- Line 72: `/payroll/timesheet/${userId}?month=${selectedMonth}` → `/api/payroll/timesheet/${userId}?month=${selectedMonth}`

### 6. ModuleDashboard.js
- Line 34: `/modules/my-modules` → `/api/modules/my-modules`

### 7. GlobalTimer.js
- Line 64: `/modules/my-modules` → `/api/modules/my-modules`
- Line 130: `/modules/${selectedModule.id}/can-start-timer` → `/api/modules/${selectedModule.id}/can-start-timer`

### 8. EstimationRequestsView.js
- Line 42: `/estimation-requests` → `/api/estimation-requests`
- Line 53: `/modules/my-modules` → `/api/modules/my-modules`

### 9. DirectMessagesView.js
- Line 58: `/chat/dm/conversations` → `/api/chat/dm/conversations`
- Line 67: `/users` → `/api/users`
- Line 76: `/chat/dm/${userId}` → `/api/chat/dm/${userId}`

### 10. DailyReports.js
- Line 29: `/reports/daily` → `/api/reports/daily`

### 11. ChatView.js
- Line 86: `/chat/streams` → `/api/chat/streams`
- Line 101: `/users` → `/api/users`
- Line 110: `/chat/messages/${selectedStream.id}/topics` → `/api/chat/messages/${selectedStream.id}/topics`
- Line 119: `/chat/messages` → `/api/chat/messages`

### 12. CalendarView.js
- Line 46: `/calendar/events` → `/api/calendar/events`
- Line 47: `/calendar/working-days/${year}/${month}` → `/api/calendar/working-days/${year}/${month}`

### 13. BugsView.js
- Line 45: `/users` → `/api/users`
- Line 54: `/bugs` → `/api/bugs`
- Line 66: `/projects` → `/api/projects`

### 14. AttendanceView.js
- Line 18: `/attendance` → `/api/attendance`

## Quick Fix
Run a find and replace in each file, or I can do it programmatically.
