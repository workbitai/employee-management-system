import { useState, useEffect } from 'react';
import { useAuth } from '@/context/AuthContext';
import api from '../api';
import { Calendar as CalendarIcon, Plus, Edit2, Trash2, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { toast } from 'sonner';

const CalendarView = () => {
  const { user } = useAuth();
  const [currentDate, setCurrentDate] = useState(new Date());
  const [events, setEvents] = useState([]);
  const [workingDaysData, setWorkingDaysData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showEventDialog, setShowEventDialog] = useState(false);
  const [editingEvent, setEditingEvent] = useState(null);

  const [eventForm, setEventForm] = useState({
    title: '',
    description: '',
    date: '',
    event_type: 'holiday'
  });

  const year = currentDate.getFullYear();
  const month = currentDate.getMonth() + 1;

  useEffect(() => {
    fetchCalendarData();
  }, [currentDate]);

  const fetchCalendarData = async () => {
    try {
      setLoading(true);

      // Get events for current month
      const startDate = `${year}-${String(month).padStart(2, '0')}-01`;
      const lastDay = new Date(year, month, 0).getDate();
      const endDate = `${year}-${String(month).padStart(2, '0')}-${String(lastDay).padStart(2, '0')}`;

      const [eventsRes, workingDaysRes] = await Promise.all([
        api.get(`/api/calendar/events`, { params: { start_date: startDate, end_date: endDate } }),
        api.get(`/api/calendar/working-days/${year}/${month}`)
      ]);

      setEvents(eventsRes.data);
      setWorkingDaysData(workingDaysRes.data);
    } catch (error) {
      toast.error('Failed to fetch calendar data');
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmitEvent = async (e) => {
    e.preventDefault();

    try {
      if (editingEvent) {
        await api.put(`/api/calendar/events/${editingEvent.id}`, eventForm);
        toast.success('Event updated successfully');
      } else {
        await api.post(`/api/calendar/events`, eventForm);
        toast.success('Event created successfully');
      }

      setShowEventDialog(false);
      setEditingEvent(null);
      setEventForm({ title: '', description: '', date: '', event_type: 'holiday' });
      fetchCalendarData();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to save event');
    }
  };

  const handleDeleteEvent = async (eventId) => {
    if (!window.confirm('Are you sure you want to delete this event?')) return;

    try {
      await api.delete(`/api/calendar/events/${eventId}`);
      toast.success('Event deleted successfully');
      fetchCalendarData();
    } catch (error) {
      toast.error('Failed to delete event');
    }
  };
  // Date ko "YYYY-MM" format mein convert karne ke liye helper
  const getYearMonthString = (date) => {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    return `${y}-${m}`;
  };

  // Input change handle karne ke liye
  const handleMonthChange = (e) => {
    const [newYear, newMonth] = e.target.value.split('-');
    // Nayi date set karein (Month 0-indexed hota hai isliye -1)
    const newDate = new Date(parseInt(newYear), parseInt(newMonth) - 1, 1);
    setCurrentDate(newDate);
  };

  // Max date setup (Current month se aage na ja sake)
  const maxMonth = getYearMonthString(new Date());
  const handleEditEvent = (event) => {
    setEditingEvent(event);
    setEventForm({
      title: event.title,
      description: event.description || '',
      date: event.date,
      event_type: event.event_type
    });
    setShowEventDialog(true);
  };

  const handlePrevMonth = () => {
    setCurrentDate(new Date(year, month - 2, 1));
  };

  const handleNextMonth = () => {
    setCurrentDate(new Date(year, month, 1));
  };

  const getDaysInMonth = () => {
    const firstDay = new Date(year, month - 1, 1);
    const lastDay = new Date(year, month, 0);
    const daysInMonth = lastDay.getDate();
    const startingDayOfWeek = firstDay.getDay();

    const days = [];

    // Add empty cells for days before month starts
    for (let i = 0; i < startingDayOfWeek; i++) {
      days.push(null);
    }

    // Add days of month
    for (let day = 1; day <= daysInMonth; day++) {
      days.push(day);
    }

    return days;
  };

  const getDateString = (day) => {
    return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
  };

  const getEventForDate = (day) => {
    const dateStr = getDateString(day);
    return events.find(e => e.date === dateStr);
  };

  const isWeekend = (day) => {
    const date = new Date(year, month - 1, day);
    return date.getDay() === 0 || date.getDay() === 6;
  };

  const getEventTypeColor = (type) => {
    switch (type) {
      case 'holiday':
        return 'bg-red-100 dark:bg-red-900/30 text-red-800 dark:text-red-300 border-red-200 dark:border-red-700';
      case 'vacation':
        return 'bg-blue-100 dark:bg-blue-900/30 text-blue-800 dark:text-blue-300 border-blue-200 dark:border-blue-700';
      case 'event':
        return 'bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-300 border-green-200 dark:border-green-700';
      default:
        return 'bg-gray-100 dark:bg-gray-800 text-gray-800 dark:text-gray-300 border-gray-200 dark:border-gray-700';
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-900 dark:border-blue-600"></div>
      </div>
    );
  }

  const days = getDaysInMonth();

  return (
    <div className="space-y-3" data-testid="calendar-view">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h4 className="text-xl font-bold text-slate-900 dark:text-slate-100" style={{ fontFamily: 'Space Grotesk' }}>
            Calendar
          </h4>
          {workingDaysData && (
            <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
              {workingDaysData.working_days} working days in {new Date(year, month - 1).toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
            </p>
          )}
        </div>
        {/* <div>
   <input
                    type="month"
                    // value={selectedMonth}
                    // onChange={(e) => setSelectedMonth(e.target.value)}
                    // max={getServerDate().slice(0, 7)}
                    className="px-3 py-1 border text-xs border-slate-300 dark:border-slate-600 rounded bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
                  />
</div> */}
        <div>
          <input
            type="month"
            // Value ko hamesha "YYYY-MM" format mein dikhayenge
            value={getYearMonthString(currentDate)}
            onChange={handleMonthChange}
            // Future months select karne se rokne ke liye (Optional)
            max={maxMonth}
            className="px-3 py-1 border text-xs border-slate-300 dark:border-slate-600 rounded bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-primary/50"
          />
        </div>
        {(user?.role === 'ceo' || user?.role === 'manager') && (
          <Dialog open={showEventDialog} onOpenChange={(open) => {
            setShowEventDialog(open);
            if (!open) {
              setEditingEvent(null);
              setEventForm({ title: '', description: '', date: '', event_type: 'holiday' });
            }
          }}>
            <DialogTrigger asChild>
              <Button className="bg-blue-900 hover:bg-blue-800" data-testid="add-event-button">
                <Plus className="h-4 w-4 mr-2" />
                Add Event
              </Button>
            </DialogTrigger>
            <DialogContent data-testid="event-dialog">
              <DialogHeader>
                <DialogTitle>{editingEvent ? 'Edit Event' : 'Add Calendar Event'}</DialogTitle>
              </DialogHeader>
              <form onSubmit={handleSubmitEvent} className="space-y-4">
                <div>
                  <Label>Title *</Label>
                  <Input
                    value={eventForm.title}
                    onChange={(e) => setEventForm({ ...eventForm, title: e.target.value })}
                    placeholder="e.g., National Holiday"
                    required
                    data-testid="event-title-input"
                  />
                </div>

                <div>
                  <Label>Description</Label>
                  <Textarea
                    value={eventForm.description}
                    onChange={(e) => setEventForm({ ...eventForm, description: e.target.value })}
                    rows={2}
                    placeholder="Optional description"
                    data-testid="event-description-input"
                  />
                </div>

                <div>
                  <Label>Date *</Label>
                  <Input
                    type="date"
                    value={eventForm.date}
                    onChange={(e) => setEventForm({ ...eventForm, date: e.target.value })}
                    required
                    data-testid="event-date-input"
                  />
                </div>

                <div>
                  <Label>Event Type *</Label>
                  <Select
                    value={eventForm.event_type}
                    onValueChange={(value) => setEventForm({ ...eventForm, event_type: value })}
                  >
                    <SelectTrigger data-testid="event-type-select">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="holiday">Holiday</SelectItem>
                      <SelectItem value="vacation">Vacation</SelectItem>
                      <SelectItem value="event">Company Event</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <Button type="submit" className="w-full" data-testid="submit-event">
                  {editingEvent ? 'Update Event' : 'Create Event'}
                </Button>
              </form>
            </DialogContent>
          </Dialog>
        )}
      </div>

      {/* Month Navigation */}
      {/* <div className="flex items-center justify-between bg-white dark:bg-slate-800 rounded-xl p-4 shadow-sm border border-slate-200 dark:border-slate-700">
        <Button variant="outline" onClick={handlePrevMonth} data-testid="prev-month">
          ← Previous
        </Button>
        <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100">
          {new Date(year, month - 1).toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
        </h3>
        <Button variant="outline" onClick={handleNextMonth} data-testid="next-month">
          Next →
        </Button>
      </div> */}

      {/* Calendar Grid */}
      <div className="bg-white dark:bg-slate-800  rounded-xl shadow-sm p-4 border border-slate-200 dark:border-slate-700">
        {/* Day Headers */}
        <div className="grid grid-cols-7 gap-2 mb-2">
          {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((day) => (
            <div key={day} className="text-center font-semibold text-slate-700 dark:text-slate-300 py-2">
              {day}
            </div>
          ))}
        </div>

        {/* Calendar Days */}
        <div className="grid grid-cols-7 auto-rows-fr gap-2 h-[calc(100vh-500px)] min-h-[420px]">
          {days.map((day, index) => {
            if (day === null) {
              return <div key={`empty-${index}`} className="h-full min-h-[50px]" />;
            }

            const event = getEventForDate(day);
            const isWeekendDay = isWeekend(day);

            return (
              <div
                key={day}
                className={`h-full min-h-[50px] border-2 rounded-lg p-2 ${isWeekendDay
                  ? 'bg-slate-100 dark:bg-slate-700 border-slate-200 dark:border-slate-600'
                  : event
                    ? getEventTypeColor(event.event_type)
                    : 'bg-white dark:bg-slate-900/50 border-slate-200 dark:border-slate-700 hover:border-blue-300 dark:hover:border-blue-600'
                  } transition-colors relative`}
                data-testid={`calendar-day-${day}`}
              >
                <div className="text-sm font-semibold text-slate-900 dark:text-slate-100">{day}</div>

                {event && (
                  <div className="mt-1">
                    <div className="text-xs font-medium truncate" title={event.title}>
                      {event.title}
                    </div>
                    {(user?.role === 'ceo' || user?.role === 'manager') && (
                      <div className="flex gap-1 mt-1">
                        <button
                          onClick={() => handleEditEvent(event)}
                          className="p-1 hover:bg-white dark:hover:bg-slate-700 rounded"
                          data-testid={`edit-event-${day}`}
                        >
                          <Edit2 className="h-3 w-3 text-slate-600 dark:text-slate-300" />
                        </button>
                        <button
                          onClick={() => handleDeleteEvent(event.id)}
                          className="p-1 hover:bg-white dark:hover:bg-slate-700 rounded"
                          data-testid={`delete-event-${day}`}
                        >
                          <Trash2 className="h-3 w-3 text-slate-600 dark:text-slate-300" />
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Legend */}
      <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm p-4 border border-slate-200 dark:border-slate-700">
        <h4 className="font-semibold text-slate-900 dark:text-slate-100 mb-3">Legend</h4>
        <div className="flex flex-wrap gap-4">
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 bg-slate-100 dark:bg-slate-700 border-2 border-slate-200 dark:border-slate-600 rounded"></div>
            <span className="text-sm text-slate-600 dark:text-slate-300">Weekend</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 bg-red-100 dark:bg-red-900/30 border-2 border-red-200 dark:border-red-700 rounded"></div>
            <span className="text-sm text-slate-600 dark:text-slate-300">Holiday</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 bg-blue-100 dark:bg-blue-900/30 border-2 border-blue-200 dark:border-blue-700 rounded"></div>
            <span className="text-sm text-slate-600 dark:text-slate-300">Vacation</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 bg-purple-100 dark:bg-purple-900/30 border-2 border-purple-200 dark:border-purple-700 rounded"></div>
            <span className="text-sm text-slate-600 dark:text-slate-300">Company Event</span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CalendarView;
