import { useState, useEffect, useMemo, useRef, useLayoutEffect } from 'react';
import { useAuth } from '@/context/AuthContext';
import api from '../api';
import { LogIn, LogOut as LogOutIcon, Calendar as CalendarIcon, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';
import { toISTTimeString, toISTDateString } from '../utils/timezone';
import { formatTimeHHMM } from '../utils/timeFormatter';
import { useServerTime } from '../hooks/useServerTime';

const AttendanceView = () => {
  const { user } = useAuth();
  const tableRef = useRef(null);
  const [tableHeight, setTableHeight] = useState(400);
  const { getServerDate } = useServerTime(); // Use server time to handle system time changes
  const [attendance, setAttendance] = useState([]);
  const [todayAttendance, setTodayAttendance] = useState(null);
  const [loading, setLoading] = useState(true);
  const [users, setUsers] = useState([]); // For manager view: map user IDs to names
  const [selectedMonth, setSelectedMonth] = useState(() => {
    const serverDate = getServerDate ? getServerDate() : new Date().toISOString().split('T')[0];
    return serverDate.slice(0, 7); // YYYY-MM format
  });
  const [selectedDate, setSelectedDate] = useState(() => {
    return getServerDate ? getServerDate() : new Date().toISOString().split('T')[0]; // YYYY-MM-DD format - defaults to today (server time)
  });
  const [viewMode, setViewMode] = useState('day'); // 'month' or 'day' - default to 'day' for CEO/Manager
  const isCEOOrManager = user?.role === 'manager' || user?.role === 'ceo';
  const [currentDate, setCurrentDate] = useState(new Date());
  const [workingDays, setWorkingDays] = useState(0);
  const year = currentDate.getFullYear();
  const month = currentDate.getMonth() + 1;
  const [isCheckInBtnDisabled, setIsCheckInBtnDisabled] = useState(false);
  const [isCheckingIn, setIsCheckingIn] = useState(false);
  const [isCheckingOut, setIsCheckingOut] = useState(false);
  useEffect(() => {
    const fetchWorkingDays = async () => {
      if (!selectedMonth) return; // Agar month select nahi hua hai toh stop karein

      try {
        // '2026-03' ko split karke index 1 wala part (03) le rahe hain
        // parseInt() ise integer (3) mein convert kar dega
        const monthPart = parseInt(selectedMonth.split('-')[1], 10);

        // API call mein ab 'monthPart' jayega
        const response = await api.get(`/api/calendar/working-days/${year}/${monthPart}`);

        if (response.data && typeof response.data.working_days !== 'undefined') {
          setWorkingDays(response.data.working_days);
        }
      } catch (error) {
        console.error("Error fetching working days:", error);
      }
    };

    fetchWorkingDays();
  }, [year, selectedMonth]);
  // useEffect(() => {
  //   if (user) {
  //     console.log("&& isCEOOrManager ")
  //     fetchAttendance();
  //     // Fetch users list if manager/CEO to show names in history
  //     if (isCEOOrManager) {
  //       fetchUsers();
  //     }
  //   }
  // }, [user, selectedMonth, selectedDate, viewMode]);
  useEffect(() => {
    if (!user) return;

    const fetchData = () => {
      console.log("Auto fetching...");
      fetchAttendance();

      if (isCEOOrManager) {
        fetchUsers();
      }
    };

    // ✅ First time call
    fetchData();

    // ✅ हर 1 मिनट पर call
    const interval = setInterval(() => {
      fetchData();
    }, 60000); // 60 sec

    // ✅ Tab switch fix (important 🔥)
    const handleVisibility = () => {
      if (!document.hidden) {
        fetchData(); // tab pe wapas aate hi call
      }
    };

    document.addEventListener("visibilitychange", handleVisibility);

    return () => {
      clearInterval(interval);
      document.removeEventListener("visibilitychange", handleVisibility);
    };
  }, [user, selectedMonth, selectedDate, viewMode, isCEOOrManager]);
  useEffect(() => {
    const calculateHeight = () => {
      if (!tableRef.current) return;

      const rect = tableRef.current.getBoundingClientRect();
      const remainingHeight = window.innerHeight - rect.top - 10;

      if (remainingHeight > 0) {
        setTableHeight(remainingHeight);
      }
    };

    // ✅ Run multiple times initially (important)
    setTimeout(calculateHeight, 0);
    setTimeout(calculateHeight, 100);
    setTimeout(calculateHeight, 300);

    // ✅ Resize
    window.addEventListener("resize", calculateHeight);

    // ✅ Observe layout changes (BEST PART 🔥)
    const observer = new ResizeObserver(() => {
      calculateHeight();
    });

    if (tableRef.current) {
      observer.observe(document.body);
    }

    return () => {
      window.removeEventListener("resize", calculateHeight);
      observer.disconnect();
    };
  }, []);
    const isCheckInDisabled = () => {
  const now = new Date();
  const hours = now.getHours();
  const minutes = now.getMinutes();

  // Total minutes from start of the day (00:00)
  const totalMinutes = hours * 60 + minutes;

  const tenAM = 10 * 60; // 10:00 AM (600 mins)
  const twoPM = 14 * 60; // 02:00 PM (840 mins)
  const threePM = 15 * 60; // 03:00 PM (900 mins)
  const fivePM = 17 * 60; // 05:00 PM (1020 mins)

  // Window 1: 10:00 AM se 2:00 PM tk disable
  const isWindowOneDisabled = totalMinutes >= tenAM && totalMinutes < twoPM;

  // Window 2: 3:00 PM se 5:00 PM (ya 3:00 PM ke baad) disable
  const isWindowTwoDisabled = totalMinutes >= threePM && totalMinutes < fivePM;

  return isWindowOneDisabled || isWindowTwoDisabled;
};

  useEffect(() => {
  // Mount hote hi ek baar check karo
  setIsCheckInBtnDisabled(isCheckInDisabled());

  // Har 1 minute mein recheck karo
  const interval = setInterval(() => {
    setIsCheckInBtnDisabled(isCheckInDisabled());
  }, 60000);

  return () => clearInterval(interval);
}, []);
  
const fetchAttendance = async () => {
  try {
    setLoading(true);
    const params = {};

    if (viewMode === 'day' && selectedDate) {
      params.date = selectedDate;
    } else {
      params.month = selectedMonth;
    }

    if (isCEOOrManager) {
      params.all_users = true;
    }

    const response = await api.get('/api/attendance', { params });
    setAttendance(response.data);

    // 1. Aaj ki server/IST date
    const todayStr = getServerDate(); // Format: "YYYY-MM-DD"

    if (!user?.id) {
      setTodayAttendance(null);
      return;
    }

    // --- LOGGED IN USER RECORD CHECKING ---
    const selfTodayRecord = response.data.find((att) => {
      // Basic Guard: record aur user_id missing ho to ignore karo
      if (!att || att.user_id === null || att.user_id === undefined || !att.date) {
        return false;
      }

      // 1. Sirf logged-in user ki ID match karo
      const isOwnRecord = String(att.user_id) === String(user.id);
      if (!isOwnRecord) return false;

      // 2. Check-in check: User ne Check-In kiya hona chahiye
      if (!att.check_in) return false;

      // 3. Date Matching Logic (Timezone Mismatch Safe)
      let recordDateStr = '';
      if (typeof att.date === 'string') {
        recordDateStr = att.date.split('T')[0];
      } else {
        recordDateStr = toISTDateString(att.date);
      }

      return recordDateStr === todayStr;
    });

    // 4. Condition Match: Agar record milta hai to set karein, varna null
    if (selfTodayRecord) {
      console.log("✅ Logged-in User ka aaj ka Check-In record mil gaya:", selfTodayRecord);
      setTodayAttendance(selfTodayRecord);
    } else {
      console.log("❌ Logged-in User ka aaj koi active Check-In record nahi hai");
      setTodayAttendance(null);
    }

  } catch (error) {
    console.error(error);
    toast.error('Failed to fetch attendance');
  } finally {
    setLoading(false);
  }
};


// const fetchAttendance = async () => {
//   try {
//     setLoading(true);
//     const params = {};

//     if (viewMode === 'day' && selectedDate) {
//       params.date = selectedDate;
//     } else {
//       params.month = selectedMonth;
//     }

//     if (isCEOOrManager) {
//       params.all_users = true;
//     }

//     const response = await api.get('/api/attendance', { params });
//     setAttendance(response.data);

//     const todayStr = getServerDate(); // 'YYYY-MM-DD' (IST based)

//     // ✅ Agar user hi load nahi hua, to record dhoondhne ki zaroorat nahi
//     if (!user?.id) {
//       setTodayAttendance(null);
//       return;
//     }

//     // --- MAIN LOGIC START ---
//     const selfRecord = response.data.find((att) => {
//       // ✅ Guard: att.user_id null/undefined nahi hona chahiye
//       if (att.user_id === null || att.user_id === undefined) return false;

//       // 1. Ye record logged-in user (manager) ka hai ya nahi
//       const isOwnRecord = String(att.user_id) === String(user.id);
//       if (!isOwnRecord) return false;

//       // ✅ Guard: att.date bhi hona chahiye
//       if (!att.date) return false;

//       // 2. Date match karo — IST ke hisaab se (UTC nahi!)
//       const recordDateStr = toISTDateString(att.date);

//       return recordDateStr === todayStr;
//     });

//     const doesRecordExist = Boolean(selfRecord);

//     if (doesRecordExist) {
//       console.log("✅ Manager ka aaj ka record mil gaya:", selfRecord);
      
//       setTodayAttendance(selfRecord);
//     } else {
//       console.log("❌ Manager ke liye aaj koi record nahi (abhi check-in nahi kiya)");
//       setTodayAttendance(null);
//     }
//     // --- MAIN LOGIC END ---

//   } catch (error) {
//     console.error(error);
//     toast.error('Failed to fetch attendance');
//   } finally {
//     setLoading(false);
//   }
// };
// const fetchAttendance = async () => {
//   try {
//     setLoading(true);
//     const params = {};

//     if (viewMode === 'day' && selectedDate) {
//       params.date = selectedDate;
//     } else {
//       params.month = selectedMonth;
//     }

//     if (isCEOOrManager) {
//       params.all_users = true; 
//     }

//     const response = await api.get('/api/attendance', { params });
//     setAttendance(response.data);

//     const today = getServerDate();
 
//     // --- MAIN LOGIC START ---
//     // Hum sirf us record ko dhoondenge jo logged-in user (Admin/Manager/User) ka khud ka ho
//     const selfRecord = response.data.find((att) => {
//   // 1. ID Comparison (String conversion safety ke liye)
//   const isOwnRecord = String(att.user_id) === String(user?.id);

//   if (!isOwnRecord) return false;

//   // 2. Date Comparison (Sabse safe tarika)
//   // att.date se "2026-05-13" nikalna
//   const recordDateStr = new Date(att.date).toISOString().split('T')[0];
  
//   // Today ki date "2026-05-13" format mein nikalna (Local Time ke hisaab se)
//   const now = new Date();
//   const todayStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;

//   console.log("Matching Record:", recordDateStr, "with Today:", todayStr);

//   return recordDateStr === todayStr;
// });

//     // setTodayAttendance mein sirf logged-in user ka hi record jayega, 
//     // jisse buttons sirf uske liye hi kaam karenge.
//     setTodayAttendance(selfRecord);
//     // --- MAIN LOGIC END ---

//   } catch (error) {
//     console.error(error);
//     toast.error('Failed to fetch attendance');
//   } finally {
//     setLoading(false);
//   }
// };

//  hoti hai. `att.user_id === user.id` lagane se system list mein se sirf **aapka (Manager ka)** record nikaalega.
// 2.  **Buttons Security:** `setTodayAttendance(selfRecord)` karne se aapke UI mein jo Check-in/Check-out buttons hain, wo sirf tabhi dikhenge ya enable honge jab logged-in Manager ka khud ka aaj ka record milega.
// 3.  **Data Consistency:** Baaki users ka data `setAttendance(response.data)` mein chala jayega taaki niche table mein Manager sabka data dekh sake, lekin status bar ya buttons sirf Manager ke personal record par depend karenge.

// **Ek Tip:** Agar aapka backend `user.id` ko string return karta hai aur frontend par wo number hai (ya vice-versa), toh `att.user_id == user.id` (double equal) use karein ya fir dono ko `String()` mein convert karke match karein.
 

const fetchUsers = async () => {
    try {
      const response = await api.get('/api/users');
      setUsers(response.data);
    } catch (error) {
      console.error('Failed to fetch users:', error);
    }
  };

  const getUserName = (userId) => {
    const foundUser = users.find(u => u.id === userId);
    return foundUser ? foundUser.name : 'Unknown User';
  };

  const handleCheckIn = async () => {
    if (isCheckingIn) return;
    setIsCheckingIn(true);
    try {
      await api.post('/api/attendance/checkin');
      toast.success('Checked in successfully');
      await fetchAttendance();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to check in');
    } finally {
      setIsCheckingIn(false);
    }
  };

  const handleCheckOut = async () => {
    if (isCheckingOut) return;
    setIsCheckingOut(true);
    try {
      const response = await api.put('/api/attendance/checkout');
      toast.success(`Checked out successfully. Total: ${formatTimeHHMM(response.data.total_hours)}`);
      await fetchAttendance();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to check out');
    } finally {
      setIsCheckingOut(false);
    }
  };

useEffect(() => {
  const now = new Date();
  const target = new Date();
  target.setHours(13, 0, 0, 0);

  if (now > target) {
    target.setDate(target.getDate() + 1);
  }

  const timeUntil1PM = target.getTime() - now.getTime();

  const timer = setTimeout(() => {
    // Check karein ki user Checked-In hai ya nahi tabhi check-out run ho
    if (todayAttendance && !todayAttendance.check_out) {
      handleCheckOut();
    }
  }, timeUntil1PM);

  return () => clearTimeout(timer);
}, [todayAttendance]);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-900"></div>
      </div>
    );
  }

  return (
    <div className="space-y-2" data-testid="attendance-view">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100" style={{ fontFamily: 'Space Grotesk' }}>
          Attendance {isCEOOrManager && '- All Users'}
        </h2>
        {user && (
          <div className="flex items-center gap-4">
            {/* View Mode & Filter Selector for CEO/Manager */}
            {/* {isCEOOrManager && ( */}
            <div className="flex items-center gap-3">
              {/* View Mode Toggle */}
              <div className="flex gap-1 bg-slate-200 dark:bg-slate-800 p-1 rounded">
                <button
                  onClick={() => { setViewMode('month'); setSelectedDate(''); }}
                  className={`px-3 py-1 rounded text-xs font-medium transition-colors ${viewMode === 'month'
                    ? 'bg-blue-900 text-white'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                    }`}
                >
                  Month View
                </button>
                <button
                  onClick={() => { setViewMode('day'); if (!selectedDate) setSelectedDate(getServerDate()); }}
                  className={`px-3 py-1 rounded text-xs font-medium transition-colors ${viewMode === 'day'
                    ? 'bg-blue-900 text-white'
                    : 'text-slate-600   dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                    }`}
                >
                  Day View
                </button>
              </div>

              {/* Month Selector */}
              {viewMode === 'month' && (
                <div className="flex items-center gap-2">
                  <label className="text-xs text-slate-600 dark:text-slate-100">Month:</label>
                  <input
                    type="month"
                    value={selectedMonth}
                    onChange={(e) => setSelectedMonth(e.target.value)}
                    max={getServerDate().slice(0, 7)}
                    className="px-3 py-1 border text-xs border-slate-300 dark:border-slate-600 rounded bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
                  />
                </div>
              )}

              {/* Date Selector */}
              {viewMode === 'day' && (
                <div className="flex items-center gap-2">
                  <label className="text-xs text-slate-600 dark:text-slate-100">Date:</label>
                  <input
                    type="date"
                    value={selectedDate}
                    onChange={(e) => setSelectedDate(e.target.value)}
                    max={getServerDate()}
                    className="px-3 py-1 border text-xs border-slate-300 dark:border-slate-600 rounded bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
                  />
                </div>
              )}
            </div>
            {/* )} */}
            <div className="text-xs text-slate-600 dark:text-slate-400">
              Logged in as: <span className="font-semibold text-slate-900 dark:text-slate-100">{user.name}</span>
            </div>
          </div>
        )}
      </div>

      {/* Check In/Out Card - ONLY shows logged-in user's attendance */}
      <div className="bg-gradient-to-r from-blue-900 to-blue-700 rounded-2xl py-4 px-6 text-white">
        <h3 className="text-xl font-bold mb-4">
          {user?.role === 'manager' || user?.role === 'ceo' ? 'Your Attendance Today' : 'Today\'s Attendance'}
        </h3>
        <div className="flex items-center justify-between">
          <div>
            <p className="text-blue-100 mb-2 text-xs ">
              {new Date().toLocaleDateString('en-US', {
                weekday: 'long',
                year: 'numeric',
                month: 'long',
                day: 'numeric'
              })}
            </p>
            {todayAttendance && (
              <div className="space-y-1">
                <p className="text-xs">
                  Check In: {toISTTimeString(todayAttendance.check_in)} IST
                </p>
                {todayAttendance.check_out && (
                  <p className="text-xs">
                    Check Out: {toISTTimeString(todayAttendance.check_out)} IST
                  </p>
                )}
                <p className="text-xs font-bold">
                  Total: {formatTimeHHMM(todayAttendance.total_hours || 0)}
                </p>
              </div>
            )}
          </div>
          <div className=" gap-3">  
            {workingDays && (
              <div className="flex flex-col gap-2">
                {/* Monthly View: Working Days aur Calculated Total Hours */}
                {viewMode === 'month' && (
                  <div className="flex flex-col">
                    <div className='text-xs'>
                      Target Hours:  {workingDays * 8} hrs
                    </div>
                    <div className="font-semibold text-blue-600 dark:text-blue-400 text-xs">
                      Total Worked: {formatTimeHHMM(
                        attendance.reduce((sum, att) => {
                          // 1. Agar absent hai toh 0 add karein
                          if (att.status === 'absent') return sum;

                          // 2. Logic: Agar working_hours 0 se bada hai toh wahi lein,
                          // warna (agar 0.0 hai) toh total_hours lein.
                          const recordHours = (att.working_hours && att.working_hours > 0)
                            ? att.working_hours
                            : (att.total_hours || 0);

                          return sum + recordHours;
                        }, 0)
                      )}
                    </div>
                  </div>
                )}

                {/* Daily View: Today's Target vs Actual Hours */}
                {viewMode === 'day' && (
                  <div className="flex flex-col">
                    <span className='text-xs'>Target Hours: 8</span>
                    <span className='text-xs'>
                      {console.log("todayAttendance?.total_hours",todayAttendance?.total_hours)}
                      Working Hours: {formatTimeHHMM(todayAttendance?.total_hours || 0)}
                    </span>
                  </div>
                )}
              </div>
            )}
            {(!todayAttendance || todayAttendance?.check_out) && (
              <Button
                onClick={handleCheckIn}
                disabled={isCheckInBtnDisabled || isCheckingIn}
                className="bg-white dark:bg-slate-800 text-xs text-blue-900 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-900/20"
                size="sm"
                data-testid="checkin-button"
              >
                {isCheckingIn ? (
                  <Loader2 className="h-5 w-5 mr-2 animate-spin" />
                ) : (
                  <LogIn className="h-5 w-5 mr-2" />
                )}
                {isCheckingIn ? 'Checking In...' : 'Check In'}
              </Button>
            )}
            {todayAttendance && !todayAttendance?.check_out && (
              <Button
                onClick={handleCheckOut}
                disabled={isCheckingOut}
                className="bg-white dark:bg-slate-800 text-blue-900 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-900/20"
                size="sm"
                data-testid="checkout-button"
              >
                {isCheckingOut ? (
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                ) : (
                  <LogOutIcon className="h-4 w-4 mr-2" />
                )}
                {isCheckingOut ? 'Checking Out...' : 'Check Out'}
              </Button>
            )}
          </div>
        </div>
      </div>

      {/* Summary Cards for CEO/Manager */}
      {isCEOOrManager && (
        <div className={`grid ${viewMode === 'day' && isCEOOrManager ? 'grid-cols-1 md:grid-cols-5' : 'grid-cols-1 md:grid-cols-4'} gap-4`}>
          {/* {viewMode === 'day' && (
          { isCEOOrManager && (
            <div className="bg-white dark:bg-slate-800 rounded-xl p-4 shadow-sm border border-slate-200 dark:border-slate-700">
              <div className="text-sm text-slate-600 dark:text-slate-400">Absent Users</div>
              <div className="text-2xl font-bold text-red-600 dark:text-red-400">
                {attendance.filter(a => a.status === 'absent').length}
              </div>
            </div>
          )}
          )} */}
          {viewMode === 'day' && isCEOOrManager && (
            <div className="bg-white dark:bg-slate-800 rounded-xl p-4 shadow-sm border border-slate-200 dark:border-slate-700">
              <div className="text-sm text-slate-600 dark:text-slate-400">Absent Users</div>
              <div className="text-2xl font-bold text-red-600 dark:text-red-400">
                {attendance.filter(a => a.status === 'absent').length}
              </div>
            </div>
          )}
          <div className="bg-white dark:bg-slate-800 rounded-xl p-4 shadow-sm border border-slate-200 dark:border-slate-700">
            <div className="text-sm text-slate-600 dark:text-slate-400">
              {viewMode === 'day' ? 'Users Present' : 'Total Records'}
            </div>
            <div className="text-2xl font-bold text-slate-900 dark:text-slate-100">{attendance.length}</div>
          </div>
          <div className="bg-white dark:bg-slate-800 rounded-xl p-4 shadow-sm border border-slate-200 dark:border-slate-700">
            <div className="text-sm text-slate-600 dark:text-slate-400">Checked In</div>
            <div className="text-2xl font-bold text-green-600 dark:text-green-400">
              {attendance.filter(a => a.check_in).length}
            </div>
          </div>
          <div className="bg-white dark:bg-slate-800 rounded-xl p-4 shadow-sm border border-slate-200 dark:border-slate-700">
            <div className="text-sm text-slate-600 dark:text-slate-400">Checked Out</div>
            <div className="text-2xl font-bold text-blue-600 dark:text-blue-400">
              {attendance.filter(a => a.check_out).length}
            </div>
          </div>
          <div className="bg-white dark:bg-slate-800 rounded-xl p-4 shadow-sm border border-slate-200 dark:border-slate-700">
            <div className="text-sm text-slate-600 dark:text-slate-400">
              {viewMode === 'day' ? 'Total Hours' : 'Avg Hours/Day'}
            </div>
            <div className="text-2xl font-bold text-purple-600 dark:text-purple-400">
              {attendance.length > 0
                ? viewMode === 'day'
                  ? `${attendance.reduce((sum, a) => sum + (a.total_hours || 0), 0).toFixed(1)}h`
                  : `${(attendance.reduce((sum, a) => sum + (a.total_hours || 0), 0) / attendance.filter(a => a.total_hours > 0).length || 0).toFixed(1)}h`
                : '0.0h'}
            </div>
          </div>
        </div>
      )}

      {/* Attendance History */}
      <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700">
        {/* <div className="p-6 border-b border-slate-200 dark:border-slate-700">
          <h3 className="font-bold text-slate-900 dark:text-slate-100">
            {isCEOOrManager
              ? viewMode === 'day'
                ? `All Users Attendance - ${new Date(selectedDate).toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })}`
                : `All Users Attendance - ${new Date(selectedMonth).toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}`
              : 'Attendance History'}Attendance History
          </h3>
          {isCEOOrManager && (
            <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
              {viewMode === 'day'
                ? `Showing ${attendance.length} user(s) attendance for ${new Date(selectedDate).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}`
                : `Showing ${attendance.length} attendance records for selected month (sorted by date - newest first)`}
            </p>
          )}
        </div> */}
        <div className="px-6 py-3 border-b border-slate-200 dark:border-slate-700">
          <div className="flex justify-between items-center ">
            <div>
              <h2 className="font-bold text-slate-900 dark:text-slate-100">
                {isCEOOrManager
                  ? viewMode === 'day'
                    ? `All Users Attendance - ${new Date(selectedDate).toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })}`
                    : `All Users Attendance - ${new Date(selectedMonth).toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}`
                  : 'Attendance History'}
              </h2>
              {isCEOOrManager && (
                <p className="text-lg text-slate-600 dark:text-slate-400 mt-1">
                  {viewMode === 'day'
                    ? `Showing ${attendance.length} user(s) attendance for ${new Date(selectedDate).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}`
                    : `Showing ${attendance.length} attendance records for selected month`}
                </p>
              )}
            </div>

            {/* --- Yahan Monthly Summary Calculation Add Ki Hai --- */}
            {/* {attendance.length > 0 && (
              <div className="text-right">
                <p className="text-xs text-slate-500 uppercase font-semibold">Net Performance</p>
                {(() => {
                  const today = new Date();
                  today.setHours(0, 0, 0, 0);

                  const targetHours = attendance.length * 9;

                  const totalActualHours = attendance.reduce((sum, att) => {
                    if (att.status === 'absent') return sum;

                    // Date comparison logic
                    const attDate = new Date(att.date);
                    attDate.setHours(0, 0, 0, 0);
                    const isToday = attDate.getTime() === today.getTime();

                    // Logic: Agar aaj ki date hai toh sirf total_hours, 
                    // warna aapka purana logic
                    const recordHours = isToday
                      ? (att.total_hours || 0)
                      : ((att.working_hours && att.working_hours > 0) ? att.working_hours : (att.total_hours || 0));

                    return sum + recordHours;
                  }, 0);

                  
                  const netDifference = totalActualHours - targetHours;
                  const statusColor = netDifference >= 0 ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400';
                  const sign = netDifference >= 0 ? '+' : '-';

                  return (
                    <div className={`text-lg font-bold ${statusColor}`}>
                      {sign}{formatTimeHHMM(Math.abs(netDifference))}
                    </div>
                  );
                })()}
              </div>
            )} */}
            {attendance.length > 0 && (
              <div className="text-right">
                <p className="text-xs text-slate-500 uppercase font-semibold">Net Performance</p>
                {(() => {
                  const today = new Date();
                  today.setHours(0, 0, 0, 0);

                  // Hum do variables use karenge: ek target ke liye aur ek actual hours ke liye
                  let dynamicTargetHours = 0;
                  let totalActualHours = 0;

                  attendance.forEach((att) => {
                    // 1. Date comparison logic
                    const attDate = new Date(att.date);
                    attDate.setHours(0, 0, 0, 0);
                    const isToday = attDate.getTime() === today.getTime();

                    // 2. Logic: Agar holiday true NAHI hai, tabhi 9 ghante ka target jodein
                    if (!att.holiday) {
                      dynamicTargetHours += 8;
                    }

                    // 3. Actual Hours Calculation
                    if (att.status !== 'absent') {
                      const recordHours = isToday
                        ? (att.total_hours || 0)
                        : ((att.working_hours && att.working_hours > 0) ? att.working_hours : (att.total_hours || 0));

                      totalActualHours += recordHours;
                    }
                  });

                  // Net Difference = Total Actual - (Sirf working days ka target)
                  const netDifference = totalActualHours - dynamicTargetHours;
                  const statusColor = netDifference >= 0 ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400';
                  const sign = netDifference >= 0 ? '+' : '-';

                  return (
                    <div className={`text-lg font-bold ${statusColor}`}>
                      {sign}{formatTimeHHMM(Math.abs(netDifference))}
                    </div>
                  );
                })()}
              </div>
            )}
          </div>
        </div>
        <div ref={tableRef}>
          <div style={{ height: tableHeight }} className="  overflow-y-auto overflow-x-auto">

            <table className="w-full">
              <thead className="sticky top-0 bg-slate dark:bg-slate-700">
                <tr>
                  {(user?.role === 'manager' || user?.role === 'ceo') && (
                    <th className="text-left p-4 text-sm font-semibold text-slate-900 dark:text-slate-100">Employee</th>
                  )}
                  <th className="text-left p-4 text-sm font-semibold text-slate-900 dark:text-slate-100">Date</th>
                  <th className="text-left p-4 text-sm font-semibold text-slate-900 dark:text-slate-100">Check In</th>
                  <th className="text-left p-4 text-sm font-semibold text-slate-900 dark:text-slate-100">Check Out</th>
                  <th className="text-left p-4 text-sm font-semibold text-slate-900 dark:text-slate-100">Total Hours</th>
                  <th className="text-left p-4 text-sm font-semibold text-slate-900 dark:text-slate-100">Deviation</th>
                  {(user?.role === 'manager' || user?.role === 'ceo') && (
                    <th className="text-left p-4 text-sm font-semibold text-slate-900 dark:text-slate-100">Active</th>
                  )}
                  <th className="text-left p-4 text-sm font-semibold text-slate-900 dark:text-slate-100">Status</th>
                </tr>
              </thead>
              <tbody>
                {(() => {
                  const displayAttendance = isCEOOrManager && viewMode === 'day' && users.length > 0
                    ? [...attendance].sort((a, b) => {
                      if (a.status === 'absent' && b.status !== 'absent') return -1;
                      if (a.status !== 'absent' && b.status === 'absent') return 1;
                      const nameA = getUserName(a.user_id).toLowerCase();
                      const nameB = getUserName(b.user_id).toLowerCase();
                      return nameA.localeCompare(nameB);
                    })
                    : attendance;

                  return displayAttendance.length === 0 ? (
                    <tr>
                      <td colSpan={isCEOOrManager ? 7 : 5} className="p-8 text-center text-slate-500 dark:text-slate-400">
                        {isCEOOrManager
                          ? viewMode === 'day'
                            ? `No attendance records found for ${new Date(selectedDate).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}`
                            : 'No attendance records found for selected month'
                          : 'No attendance records found for this period'}
                      </td>
                    </tr>
                  ) : (
                    displayAttendance.map((att) => (
                      <tr
                        key={att.id}
                        className={`border-b border-slate-100 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700/30 ${att.status === 'absent' ? 'bg-red-50/50 dark:bg-red-900/10' : ''}`}
                        data-testid={`attendance-${att.id}`}
                      >
                        {(user?.role === 'manager' || user?.role === 'ceo') && (
                          <td className="p-4 align-top">
                            <span className="font-medium text-slate-900 dark:text-slate-100">{getUserName(att.user_id)}</span>
                          </td>
                        )}
                        <td className="p-4 align-top">
                          <div className="flex items-center gap-2 mb-1">
                            <CalendarIcon className="h-4 w-4 text-slate-400 dark:text-slate-500" />
                            <span className="text-slate-900 dark:text-slate-100">{new Date(att.date).toLocaleDateString()}</span>
                          </div>
                          {/* Sessions Logic: Visible only in 'day' mode */}
                          {viewMode === 'day' && att.sessions && att.sessions.length > 0 && (
                            <div className="flex flex-col gap-1 mt-2">
                              {[...att.sessions].sort((a, b) => new Date(b.check_in) - new Date(a.check_in)).map((s, idx) => (
                                <div key={idx} className="text-[12px] my-1 text-slate-500 dark:text-slate-100 bg-slate-100 dark:bg-slate-800 px-2 py-1 rounded border border-slate-200  dark:border-slate-600">
                                  {toISTTimeString(s.check_in)} - {s.check_out ? toISTTimeString(s.check_out) : 'Active'}
                                </div>
                              ))}
                            </div>
                          )}
                        </td>
                        <td className="p-4 align-top text-slate-600 dark:text-slate-300">
                          {att.status === 'absent' ? '-' : (att.check_in ? `${toISTTimeString(att.check_in)}` : '-')}
                        </td>
                        {/* <td className="p-4 align-top text-slate-600 dark:text-slate-300">
                        {att.status === 'absent' ? '-' : (att.manual_adjustment_reason ? att.manual_adjustment_reason : att.check_out ? `${toISTTimeString(att.check_out)} IST` : '-' )}
                      </td> */}
                        <td className="p-4 align-top text-slate-600 dark:text-slate-300">
                          {att.status === 'absent' ? '-' : (
                            att.manual_adjustment_reason ? (
                              // Reason milne par span mein highlight style
                              <span className="px-2 py-1 bg-amber-100 dark:bg-amber-900/50 text-amber-800 dark:text-amber-200 rounded-md font-medium text-xs border border-amber-200 dark:border-amber-800">
                                {att.manual_adjustment_reason}
                              </span>
                            ) : att.check_out ? (
                              `${toISTTimeString(att.check_out)}`
                            ) : '-'
                          )}
                        </td>

                        {/* <td className="p-4 align-top">
                        {att.status === 'absent' ? (
                          <span className="text-slate-600 dark:text-slate-300">-</span>
                        ) : (
                          (() => {
                            // Logic: Agar working_hours > 0 hai toh wahi lo, 
                            // warna (agar 0.0 hai) toh total_hours lo.
                            const displayHours = (att.working_hours && att.working_hours > 0)
                              ? att.working_hours
                              : att.total_hours;

                            if (!displayHours || displayHours <= 0) {
                              return <span className="text-slate-600 dark:text-slate-300">-</span>;
                            }

                            const isTargetMet = displayHours >= 9;

                            return (
                              <span className={`px-2 py-1 rounded-full text-sm font-medium ${isTargetMet
                                ? 'bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-300'
                                : 'bg-red-100 dark:bg-red-900/30 text-red-800 dark:text-red-300'
                                }`}>
                                {formatTimeHHMM(displayHours)}
                              </span>
                            );
                          })()
                        )}
                      </td> */}
                        <td className="p-4 align-top">
                          {att.status === 'absent' ? (
                            <span className="text-slate-600 dark:text-slate-300">-</span>
                          ) : (
                            (() => {
                              // 1. Aaj ki date nikalne ka logic
                              const today = new Date();
                              today.setHours(0, 0, 0, 0);

                              // 2. Attendance date ko compare karne ke liye parse karein
                              const attDate = new Date(att.date);
                              attDate.setHours(0, 0, 0, 0);

                              const isToday = attDate.getTime() === today.getTime();

                              // 3. Logic: Agar aaj ka record hai toh total_hours lein, 
                              // warna working_hours aur total_hours ka existing check use karein
                              const displayHours = isToday
                                ? att.total_hours
                                : (att.working_hours && att.working_hours > 0 ? att.working_hours : att.total_hours);

                              if (!displayHours || displayHours <= 0) {
                                return <span className="text-slate-600 dark:text-slate-300">-</span>;
                              }

                              const isTargetMet = displayHours >= 8;

                              return (
                                <span className={`px-2 py-1 rounded-full text-xs font-medium ${att.holiday
                                  ? 'bg-blue-100 dark:bg-blue-900/30 text-blue-800 dark:text-blue-300' // Holiday/Sunday ke liye Blue theme
                                  : isTargetMet
                                    ? 'bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-300'
                                    : 'bg-red-100 dark:bg-red-900/30 text-red-800 dark:text-red-300'
                                  }`}>
                                  {formatTimeHHMM(displayHours)}
                                </span>
                              );
                            })()
                          )}
                        </td>
                        {/* <td className="p-4 align-top">
                        {att.status === 'absent' ? (
                          <span className="text-slate-600">-</span>
                        ) : att.working_hours ? att.working_hours : att.total_hours > 0 ? (
                          <span className={`px-2 py-1 rounded-full text-xs font-medium ${att.working_hours ? att.working_hours : att.total_hours >= 9
                              ? 'bg-green-100 text-green-800' // Target meet
                              : 'bg-red-100 text-red-800'      // Shortfall
                            }`}>
                            {/* Agar 9 se kam hai, toh '-' sign aur value dikhayein
                            {att.working_hours ? att.working_hours : att.total_hours >= 9 ? '+' : '-'}
                            {formatTimeHHMM(Math.abs(att.working_hours ? att.working_hours : att.total_hours - 9))}
                          </span>
                        ) : (
                          '-'
                        )}
                      </td> */}
                        {/* <td className="p-4 align-top">
                        {att.status === 'absent' ? (
                          <span className="text-slate-600 dark:text-slate-300">-</span>
                        ) : (
                          (() => {
                            // 1. Agar working_hours null hai YA 0 hai, toh total_hours use karein
                            // (User live hai tab working_hours 0.0 hoga, isliye total_hours dikhayenge)
                            const actualHours = (att.working_hours && att.working_hours > 0)
                              ? att.working_hours
                              : (att.total_hours || 0);

                            if (actualHours <= 0) return <span className="text-slate-600 dark:text-slate-300">-</span>;

                            // 2. 9 hours target logic
                            const diff = actualHours - 9;
                            const isTargetMet = diff >= 0;

                            return (
                              <span className={`px-2 py-1 rounded-full text-sm font-medium ${isTargetMet
                                ? 'bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-300'
                                : 'bg-red-100 dark:bg-red-900/30 text-red-800 dark:text-red-300'
                                }`}>
                                {isTargetMet ? '+' : '-'}
                                {formatTimeHHMM(Math.abs(diff))}
                              </span>
                            );
                          })()
                        )}
                      </td> */}
                        <td className="p-4 align-top">
                          {att.status === 'absent' ? (
                            <span className="text-slate-600 dark:text-slate-300">-</span>
                          ) : (
                            // (() => {
                            //   // 1. Aaj ki date nikalne ka logic
                            //   const today = new Date();
                            //   today.setHours(0, 0, 0, 0);

                            //   const attDate = new Date(att.date);
                            //   attDate.setHours(0, 0, 0, 0);

                            //   const isToday = attDate.getTime() === today.getTime();

                            //   // 2. Logic: Agar aaj ka record hai toh total_hours lein, 
                            //   // warna aapka pehle wala logic use karein
                            //   const actualHours = isToday
                            //     ? (att.total_hours || 0)
                            //     : (att.working_hours && att.working_hours > 0 ? att.working_hours : (att.total_hours || 0));

                            //   if (actualHours <= 0) return <span className="text-slate-600 dark:text-slate-300">-</span>;

                            //   // 3. 9 hours target logic
                            //   const diff = actualHours - 9;
                            //   const isTargetMet = diff >= 0;
                            //   console.log("att.holiday ", att.holiday)
                            //   return (
                            //     <span className={`px-2 py-1 rounded-full text-xs font-medium ${att.holiday
                            //         ? 'bg-blue-100 dark:bg-blue-900/30 text-blue-800 dark:text-blue-300' // Holiday/Sunday ke liye Blue theme
                            //         : isTargetMet
                            //           ? 'bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-300'
                            //           : 'bg-red-100 dark:bg-red-900/30 text-red-800 dark:text-red-300'
                            //       }`}>
                            //       {/* Agar holiday hai YA target met hai, toh '+' dikhayein, warna '-' */}
                            //       {(att.holiday || isTargetMet) ? '+' : '-'}
                            //       {formatTimeHHMM(Math.abs(diff))}
                            //     </span>
                            //   );
                            // })()
                            (() => {
                              // 1. Date comparison logic
                              const today = new Date();
                              today.setHours(0, 0, 0, 0);
                              const attDate = new Date(att.date);
                              attDate.setHours(0, 0, 0, 0);
                              const isToday = attDate.getTime() === today.getTime();

                              // 2. Determine actual hours
                              const actualHours = isToday
                                ? (att.total_hours || 0)
                                : (att.working_hours && att.working_hours > 0 ? att.working_hours : (att.total_hours || 0));

                              if (actualHours <= 0) return <span className="text-slate-600 dark:text-slate-300">-</span>;

                              // 3. Dynamic Diff Logic
                              // Agar holiday hai toh 0 se minus karo (saare hours plus mein aayenge)
                              // Agar normal day hai toh 9 se minus karo
                              const diff = att.holiday ? actualHours : (actualHours - 8);
                              const isTargetMet = diff >= 0;

                              return (
                                <span className={`px-2 py-1 rounded-full text-xs font-medium ${att.holiday
                                  ? 'bg-blue-100 dark:bg-blue-900/30 text-blue-800 dark:text-blue-300'
                                  : isTargetMet
                                    ? 'bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-300'
                                    : 'bg-red-100 dark:bg-red-900/30 text-red-800 dark:text-red-300'
                                  }`}>
                                  {/* Holiday par hamesha '+' dikhayenge kyunki wo extra kaam hai */}
                                  {(att.holiday || isTargetMet) ? '+' : '-'}
                                  {formatTimeHHMM(Math.abs(diff))}
                                </span>
                              );
                            })()
                          )}
                        </td>
                        {(user?.role === 'manager' || user?.role === 'ceo') && (
                          <td className="p-4 align-top">
                            {att.status === 'absent' ? (
                              <span className="px-2 py-1 rounded-full text-xs font-medium bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-200">Inactive</span>
                            ) : att.check_in && !att.check_out ? (
                              <span className="px-2 py-1 rounded-full text-xs font-medium bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-300">Active</span>
                            ) : (
                              <span className="px-2 py-1 rounded-full text-xs font-medium bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-200">Inactive</span>
                            )}
                          </td>
                        )}
                        <td className="p-4 align-top">
                          <span className={`px-2 py-1 rounded-full text-xs font-medium ${att.status === 'present' ? 'bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-300' : 'bg-red-100 dark:bg-red-900/30 text-red-800 dark:text-red-300'}`}>
                            {att.status}
                          </span>
                        </td>
                      </tr>
                    ))
                  );
                })()}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AttendanceView;
