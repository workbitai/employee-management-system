import { useEffect, useMemo, useState } from 'react';
import api from '../api';
import { useAuth } from '@/context/AuthContext';
import { toast } from 'sonner';
import { formatTimeHHMM } from '../utils/timeFormatter';
import { toISTTimeString } from '../utils/timezone';
import { useServerTime } from '../hooks/useServerTime';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Pencil } from 'lucide-react';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsList, TabsTrigger } from './ui/tabs';


const CeoAttendanceSummary = () => {
  const { user } = useAuth();
  const { getServerDate } = useServerTime();

  const canViewSummary = user?.role === 'ceo' || user?.role === 'manager';
  const [showAdjustmentDialog, setShowAdjustmentDialog] = useState(false);
  const [selectedDate, setSelectedDate] = useState(null);
  const [adjustmentHours, setAdjustmentHours] = useState("");
  const [adjustmentReason, setAdjustmentReason] = useState("");
  // Default value 'check-in' rakhein
  const [adjustmentType, setAdjustmentType] = useState('check-in');


  // Time state (12-hour format)
  const [h, setH] = useState("08");
  const [m, setM] = useState("00");
  const [ampm, setAmPm] = useState("AM");
  const openAdjustmentModal = (date, currentHours) => {
    setSelectedDate(date);
    setAdjustmentHours(currentHours || "");
    setAdjustmentReason(""); // Naya adjustment reset
    setShowAdjustmentDialog(true);
  };

  // const handleManualAdjustment = async () => {
  //   try {
  //     // 1. Hours (e.g., "15:30") ko date ke saath combine karke ISO string banayein
  //     const [hours, minutes] = adjustmentHours.split(':');
  //     const checkoutDate = new Date(selectedDate);
  //     checkoutDate.setHours(parseInt(hours), parseInt(minutes), 0, 0);

  //     // 2. API Call update karein
  //     await api.put('/api/attendance/manual-checkout', {
  //       user_id: selectedUserId,
  //       date: selectedDate, // YYYY-MM-DD
  //       new_checkout_time: checkoutDate.toISOString(), // ISO format bhejna zaroori hai
  //       reason: adjustmentReason
  //     });

  //     toast.success("Checkout time updated successfully");
  //     setShowAdjustmentDialog(false);

  //     // 3. Table refresh karne ke liye fetchSummary call karein
  //     fetchSummary();
  //   } catch (e) {
  //     toast.error(e.response?.data?.detail || "Failed to update checkout time");
  //   }
  // };
  const handleManualAdjustment = async () => {
    try {
      let hours24 = parseInt(h);

      if (ampm === 'PM' && hours24 < 12) hours24 += 12;
      if (ampm === 'AM' && hours24 === 12) hours24 = 0;

      // User selected IST time
      const dateObj = new Date(
        `${selectedDate}T${String(hours24).padStart(2, '0')}:${m}:00`
      );

      // Direct UTC ISO
      const isoString = dateObj.toISOString();

      if(adjustmentType == "check-in"){
         await api.post('/api/attendance/manual-checkin', {
        user_id: selectedUserId,
        date: selectedDate,
        new_checkin_time: isoString,
        reason: adjustmentReason
      });

      }else{
      await api.post('/api/attendance/manual-checkout', {
        user_id: selectedUserId,
        date: selectedDate,
        new_checkout_time: isoString,
        reason: adjustmentReason
      });
    }

      toast.success("Checkout updated!");
      setShowAdjustmentDialog(false);
      fetchSummary();
    } catch (e) {
      toast.error("Update failed");
    }
  };
  const [users, setUsers] = useState([]);
  const [selectedUserId, setSelectedUserId] = useState('');

  const [selectedMonth, setSelectedMonth] = useState(() => {
    const today = getServerDate ? getServerDate() : new Date().toISOString().split('T')[0];
    return today.slice(0, 7);
  });

  const [loadingUsers, setLoadingUsers] = useState(true);
  const [loadingSummary, setLoadingSummary] = useState(false);
  const [summary, setSummary] = useState(null);

  useEffect(() => {
    const fetchUsers = async () => {
      try {
        setLoadingUsers(true);
        const res = await api.get('/api/users');
        const activeUsers = (res.data || []).filter(u => u?.is_active !== false);
        setUsers(activeUsers);
        if (!selectedUserId && activeUsers.length > 0) {
          setSelectedUserId(activeUsers[0].id);
        }
      } catch (e) {
        toast.error('Failed to fetch users');
      } finally {
        setLoadingUsers(false);
      }
    };

    if (canViewSummary) {
      fetchUsers();
    }
  }, [canViewSummary, selectedUserId]);
  const fetchSummary = async () => {
    if (!selectedUserId || !selectedMonth) return;
    try {
      setLoadingSummary(true);
      const res = await api.get('/api/attendance/ceo/summary', {
        params: { user_id: selectedUserId, month: selectedMonth }
      });
      setSummary(res.data);
    } catch (e) {
      toast.error(e.response?.data?.detail || 'Failed to fetch attendance summary');
      setSummary(null);
    } finally {
      setLoadingSummary(false);
    }
  };
  useEffect(() => {


    if (canViewSummary) {
      fetchSummary();
    }
  }, [canViewSummary, selectedUserId, selectedMonth]);

  const selectedUser = useMemo(() => users.find(u => u.id === selectedUserId), [users, selectedUserId]);

  if (!canViewSummary) {
    return (
      <div className="p-6" data-testid="ceo-attendance-summary">
        <div className="text-slate-900 dark:text-slate-100">Access denied</div>
      </div>
    );
  }

  return (
    <div className="space-y-6" data-testid="ceo-attendance-summary">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-slate-900 dark:text-slate-100" style={{ fontFamily: 'Space Grotesk' }}>
            Attendance Summary
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            {selectedUser ? `${selectedUser.name}` : 'Select a user'}
          </p>
        </div>

        <div className="flex items-center gap-3">
          <label className="text-sm text-slate-600 dark:text-slate-400">Month:</label>
          <input
            type="month"
            value={selectedMonth}
            onChange={(e) => setSelectedMonth(e.target.value)}
            max={(getServerDate ? getServerDate() : new Date().toISOString().split('T')[0]).slice(0, 7)}
            className="px-3 py-1 border border-slate-300 dark:border-slate-600 rounded bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
            data-testid="attendance-summary-month"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-3 bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700 overflow-hidden">
          <div className="p-4 border-b border-slate-200 dark:border-slate-700">
            <div className="font-semibold text-slate-900 dark:text-slate-100">Users</div>
          </div>
          <div className="max-h-[calc(100vh-280px)] overflow-y-auto">
            {loadingUsers ? (
              <div className="p-4 text-sm text-slate-600 dark:text-slate-400">Loading...</div>
            ) : (
              <div className="p-2 space-y-1">
                {users.map(u => {
                  const active = u.id === selectedUserId;
                  return (
                    <button
                      key={u.id}
                      onClick={() => setSelectedUserId(u.id)}
                      className={`w-full text-left px-3 py-2 rounded-lg transition-colors ${active
                        ? 'bg-blue-900 text-white'
                        : 'text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-700'
                        }`}
                      data-testid={`attendance-summary-user-${u.id}`}
                    >
                      <div className="font-medium truncate">{u.name}</div>
                      <div className={`text-xs truncate ${active ? 'text-blue-100' : 'text-slate-500 dark:text-slate-400'}`}>
                        {u.email}
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        <div className="lg:col-span-9 space-y-4">
          <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700 p-4 flex items-center justify-between">
            <div>
              <div className="text-sm text-slate-600 dark:text-slate-400">Month Total</div>
              <div className="text-2xl font-bold text-slate-900 dark:text-slate-100" data-testid="attendance-summary-month-total">
                {formatTimeHHMM(summary?.month_total_hours || 0)}
              </div>
            </div>
            <div className="text-sm text-slate-600 dark:text-slate-400">
              {summary?.month || selectedMonth}
            </div>
          </div>

          <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700 overflow-hidden">
            <div className="p-4 border-b border-slate-200 dark:border-slate-700 flex items-center justify-between">
              <div className="font-semibold text-slate-900 dark:text-slate-100">Day-wise</div>
              {loadingSummary && (
                <div className="text-sm text-slate-600 dark:text-slate-400">Loading...</div>
              )}
            </div>

            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-slate-50 dark:bg-slate-700/50">
                  <tr>
                    <th className="text-left p-4 text-sm font-semibold text-slate-900 dark:text-slate-100">Date</th>
                    <th className="text-left p-4 text-sm font-semibold text-slate-900 dark:text-slate-100">Sessions</th>
                    <th className="text-left p-4 text-sm font-semibold text-slate-900 dark:text-slate-100">Total</th>
                    <th className="text-left p-4 text-sm font-semibold text-slate-900 dark:text-slate-100">Status</th>
                    <th className="text-left p-4 text-sm font-semibold text-slate-900 dark:text-slate-100">Add Hours</th>
                  </tr>
                </thead>
                <tbody>
                  {(summary?.days || []).map((d) => {
                    const hours = Number(d.total_hours || 0);
                    const less = hours > 0 && hours < 8;
                    const more = hours > 8;
                    const equal = Math.abs(hours - 8) < 1e-6;
                    const totalClass = less
                      ? 'text-red-600 dark:text-red-400'
                      : equal
                        ? 'text-green-600 dark:text-green-400'
                        : more
                          ? 'text-purple-600 dark:text-purple-400'
                          : 'text-slate-700 dark:text-slate-200';

                    return (
                      <tr
                        key={d.date}
                        className="border-b border-slate-100 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700/30"
                        data-testid={`attendance-summary-day-${d.date}`}
                      >
                        <td className="p-4 text-slate-900 dark:text-slate-100 whitespace-nowrap">
                          {d.date}
                        </td>
                        <td className="p-4 text-slate-600 dark:text-slate-300">
                          {d.sessions && d.sessions.length > 0 ? (
                            <div className="space-y-1">
                              {d.sessions.map((s, idx) => (
                                <div key={idx} className="text-sm">
                                  {toISTTimeString(s.check_in)} - {s.check_out ? toISTTimeString(s.check_out) : '--'}
                                </div>
                              ))}
                            </div>
                          ) : (
                            <span>-</span>
                          )}
                        </td>
                        <td className={`p-4 font-semibold ${totalClass}`}>
                          {hours > 0 ? formatTimeHHMM(hours) : '00:00'}
                        </td>
                        <td className="p-4">
                          <span className={`px-2 py-1 rounded-full text-xs font-medium ${d.status === 'present'
                            ? 'bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-300'
                            : 'bg-red-100 dark:bg-red-900/30 text-red-800 dark:text-red-300'
                            }`}>
                            {d.status}
                          </span>
                        </td>
                        {/* <td className="p-4">
                       
                       
                        </td> */}
                        <td className="p-4">
                          <button
                            onClick={() => openAdjustmentModal(d.date, d.total_hours)}
                            className="text-blue-500 hover:text-blue-700 p-2"
                          >
                            <Pencil size={18} />
                          </button>
                        </td>
                      </tr>
                    );
                  })}

                  {!loadingSummary && (summary?.days || []).length === 0 && (
                    <tr>
                      <td colSpan={4} className="p-8 text-center text-slate-500 dark:text-slate-400">
                        No data
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>

      {/* <Dialog open={showAdjustmentDialog} onOpenChange={setShowAdjustmentDialog}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>Manual Hours Adjustment</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div>
              <Label>Hours for {selectedDate}</Label>
              <div className="flex gap-2 my-4">
                <Select value={h} onValueChange={setH}>
                  <SelectTrigger className="w-20"><SelectValue /></SelectTrigger>
                  <SelectContent>{[...Array(12).keys()].map(i => <SelectItem key={i + 1} value={String(i + 1).padStart(2, '0')}>{String(i + 1).padStart(2, '0')}</SelectItem>)}</SelectContent>
                </Select>
                <Select value={m} onValueChange={setM}>
                  <SelectTrigger className="w-20"><SelectValue /></SelectTrigger>
                  <SelectContent>{Array.from({ length: 60 }).map((_, i) => <SelectItem key={i} value={String(i).padStart(2, '0')}>{String(i).padStart(2, '0')}</SelectItem>)}</SelectContent>
                </Select>
                <Select value={ampm} onValueChange={setAmPm}>
                  <SelectTrigger className="w-20"><SelectValue /></SelectTrigger>
                  <SelectContent><SelectItem value="AM">AM</SelectItem><SelectItem value="PM">PM</SelectItem></SelectContent>
                </Select>
              </div>
            </div>
            <div>
              <Label>Reason</Label>
              <Textarea
                value={adjustmentReason}
                onChange={(e) => setAdjustmentReason(e.target.value)}
                placeholder="Explain the reason for this adjustment..."
                rows={3}
              />
            </div>
            <Button onClick={handleManualAdjustment} className="w-full">
              Add Adjustment
            </Button>
          </div>
        </DialogContent>
      </Dialog> */}

      <Dialog open={showAdjustmentDialog} onOpenChange={setShowAdjustmentDialog}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>Manual Attendance Adjustment</DialogTitle>
          </DialogHeader>

          {/* Tabs Component Shuru */}
          <Tabs value={adjustmentType}
            onValueChange={setAdjustmentType} defaultValue="check-in" className="w-full">
            <TabsList className="grid w-full grid-cols-2 mb-4">
              <TabsTrigger value="check-in">Check In</TabsTrigger>
              <TabsTrigger value="check-out">Check Out</TabsTrigger>
            </TabsList>

            <div className="space-y-4 py-2">
              <div>
                <Label>Select Time for {selectedDate}</Label>
                <div className="flex gap-2 my-4">
                  <Select value={h} onValueChange={setH}>
                    <SelectTrigger className="w-20"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {[...Array(12).keys()].map(i => (
                        <SelectItem key={i + 1} value={String(i + 1).padStart(2, '0')}>
                          {String(i + 1).padStart(2, '0')}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>

                  <Select value={m} onValueChange={setM}>
                    <SelectTrigger className="w-20"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {Array.from({ length: 60 }).map((_, i) => (
                        <SelectItem key={i} value={String(i).padStart(2, '0')}>
                          {String(i).padStart(2, '0')}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>

                  <Select value={ampm} onValueChange={setAmPm}>
                    <SelectTrigger className="w-20"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="AM">AM</SelectItem>
                      <SelectItem value="PM">PM</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div>
                <Label>Reason</Label>
                <Textarea
                  value={adjustmentReason}
                  onChange={(e) => setAdjustmentReason(e.target.value)}
                  placeholder="Explain why this adjustment is needed..."
                  rows={3}
                  className="mt-2"
                />
              </div>

              {/* Yahan aap tabs ki value ke hisaab se button ka text change kar sakte hain 
          ya fir alag alag TabsContent use kar sakte hain 
        */}
              <Button onClick={handleManualAdjustment} className="w-full">
                Save Adjustment
              </Button>
            </div>
          </Tabs>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default CeoAttendanceSummary;
