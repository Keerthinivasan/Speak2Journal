
import React, { useState, useMemo } from 'react';
import { ChevronLeft, ChevronRight, X, Clock, Flame } from 'lucide-react';
import { JournalEntry, MoodOption } from '../types';

interface MoodCalendarProps {
  entries: JournalEntry[];
  onDateClick: (date: Date) => void;
  moodOptions: MoodOption[];
}

const MoodCalendar: React.FC<MoodCalendarProps> = ({ entries, onDateClick, moodOptions }) => {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [selectedDayInfo, setSelectedDayInfo] = useState<{ date: Date; entries: JournalEntry[] } | null>(null);

  const daysInMonth = useMemo(() => {
    const year = currentDate.getFullYear();
    const month = currentDate.getMonth();
    const days = new Date(year, month + 1, 0).getDate();
    const firstDay = new Date(year, month, 1).getDay();
    return { days, firstDay, year, month };
  }, [currentDate]);

  // Map entries to dates (YYYY-MM-DD)
  const entriesByDate = useMemo(() => {
    const map: Record<string, JournalEntry[]> = {};
    entries.forEach(entry => {
      const date = new Date(entry.createdAt);
      const key = `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`;
      if (!map[key]) map[key] = [];
      map[key].push(entry);
    });
    return map;
  }, [entries]);

  const handlePrevMonth = () => {
    setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() - 1, 1));
    setSelectedDayInfo(null);
  };

  const handleNextMonth = () => {
    setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 1));
    setSelectedDayInfo(null);
  };

  const handleDayClick = (date: Date, dayEntries: JournalEntry[]) => {
    if (dayEntries.length > 0) {
      setSelectedDayInfo({ date, entries: dayEntries });
      onDateClick(date);
    } else {
      // If no entries for this date, allow creating a new one
      onDateClick(date);
    }
  };

  const getMoodDetails = (moodName: string | undefined) => {
    if (!moodName) return null;
    return moodOptions.find(m => m.label === moodName);
  };

  const renderDays = () => {
    const { days, firstDay, year, month } = daysInMonth;
    const calendarDays = [];

    // Empty slots for previous month
    for (let i = 0; i < firstDay; i++) {
      calendarDays.push(<div key={`empty-${i}`} className="h-24 bg-slate-50/30 dark:bg-slate-900/30"></div>);
    }

    // Actual days
    for (let d = 1; d <= days; d++) {
      const dateKey = `${year}-${month}-${d}`;
      
      // Previous day key for streak calculation
      const prevDate = new Date(year, month, d - 1);
      const prevKey = `${prevDate.getFullYear()}-${prevDate.getMonth()}-${prevDate.getDate()}`;
      
      const dayEntries = entriesByDate[dateKey] || [];
      const prevEntries = entriesByDate[prevKey];
      
      const currentDayDate = new Date(year, month, d);
      const isSelected = selectedDayInfo?.date.toDateString() === currentDayDate.toDateString();
      const isToday = new Date().toDateString() === currentDayDate.toDateString();
      
      // Determine Dominant Mood
      let dominantMood: MoodOption | null = null;
      if (dayEntries.length > 0) {
        // Simple logic: take the mood of the latest entry, or count frequency if needed
        // Here taking the latest entry's mood for the day's "vibe"
        const latestMood = dayEntries[dayEntries.length - 1].analysis?.mood;
        dominantMood = getMoodDetails(latestMood) || null;
      }

      // Streak Logic: If today has entries AND yesterday had entries
      const isStreak = dayEntries.length > 0 && prevEntries && prevEntries.length > 0;

      calendarDays.push(
        <div 
          key={d} 
          onClick={() => handleDayClick(currentDayDate, dayEntries)}
          className={`
            h-24 border-t border-l border-slate-100 dark:border-slate-700 p-2 relative transition-all duration-200 cursor-pointer
            ${dayEntries.length > 0 ? 'hover:brightness-95 dark:hover:brightness-110' : 'hover:bg-slate-50 dark:hover:bg-slate-800/50'}
            ${dominantMood ? dominantMood.calendarColor : 'bg-slate-50 dark:bg-slate-900'}
            ${isSelected ? 'ring-2 ring-indigo-500 ring-inset z-10' : ''}
          `}
        >
          <div className="flex justify-between items-start">
            <span className={`text-sm font-medium block w-6 h-6 flex items-center justify-center rounded-full ${
              isToday
                ? 'bg-indigo-600 text-white shadow-md' 
                : dominantMood ? 'text-slate-800 dark:text-white/90' : 'text-slate-500 dark:text-slate-400'
            }`}>
              {d}
            </span>
            {isStreak && (
              <div className="animate-pulse" title="Streak Active!">
                <Flame size={16} className="text-orange-500 fill-orange-500" />
              </div>
            )
          }</div>
          
          {dayEntries.length > 0 && dominantMood && (
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
              <span className="text-4xl filter drop-shadow-sm transform transition-transform group-hover:scale-110">
                {dominantMood.emoji}
              </span>
            </div>
          )}

          {dayEntries.length > 1 && (
             <div className="absolute bottom-2 right-2 bg-black/10 dark:bg-black/30 px-1.5 py-0.5 rounded-md text-[10px] font-bold text-slate-700 dark:text-white/80">
               +{dayEntries.length - 1}
             </div>
          )}
        </div>
      );
    }

    return calendarDays;
  };

  return (
    <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-xl border border-slate-200 dark:border-slate-700 overflow-hidden relative min-h-[600px] flex flex-col transition-colors duration-300">
      {/* Header */}
      <div className="p-6 flex items-center justify-between border-b border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 z-10">
        <button onClick={handlePrevMonth} className="p-2 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-full text-slate-600 dark:text-slate-300 transition-colors">
          <ChevronLeft size={24} />
        </button>
        <h2 className="text-xl font-bold text-slate-800 dark:text-white tracking-tight">
          {currentDate.toLocaleString('default', { month: 'long', year: 'numeric' })}
        </h2>
        <button onClick={handleNextMonth} className="p-2 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-full text-slate-600 dark:text-slate-300 transition-colors">
          <ChevronRight size={24} />
        </button>
      </div>

      {/* Days Header */}
      <div className="grid grid-cols-7 bg-slate-50 dark:bg-slate-900/80 border-b border-slate-200 dark:border-slate-700">
        {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(day => (
          <div key={day} className="py-3 text-center text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider">
            {day}
          </div>
        ))}
      </div>

      {/* Calendar Grid */}
      <div className="grid grid-cols-7 overflow-y-auto flex-grow bg-white dark:bg-slate-800">
        {renderDays()}
      </div>

      {/* Entry Detail Modal Overlay */}
      {selectedDayInfo && (
        <div className="absolute inset-0 z-30 flex items-center justify-center bg-slate-900/40 dark:bg-black/60 backdrop-blur-sm p-4 animate-in fade-in duration-200" onClick={() => setSelectedDayInfo(null)}>
           <div 
             className="bg-white dark:bg-slate-800 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-700 w-full max-w-sm overflow-hidden flex flex-col max-h-[85%] animate-in slide-in-from-bottom-4 duration-300" 
             onClick={(e) => e.stopPropagation()}
           >
             <div className="p-5 border-b border-slate-100 dark:border-slate-700 flex justify-between items-center bg-slate-50/50 dark:bg-slate-900/50">
               <div>
                 <h3 className="font-bold text-lg text-slate-800 dark:text-white">
                    {selectedDayInfo.date.toLocaleDateString(undefined, { weekday: 'long', month: 'short', day: 'numeric' })}
                 </h3>
                 <p className="text-sm text-slate-500 dark:text-slate-400">{selectedDayInfo.entries.length} entries</p>
               </div>
               <button onClick={() => setSelectedDayInfo(null)} className="text-slate-400 hover:text-slate-700 dark:hover:text-white p-2 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-full transition-colors">
                 <X size={20} />
               </button>
             </div>
             
             <div className="overflow-y-auto p-4 space-y-3 custom-scrollbar">
               {selectedDayInfo.entries.map(entry => {
                  const mood = entry.analysis?.mood || 'Neutral';
                  const moodOption = getMoodDetails(mood);
                  const time = new Date(entry.createdAt).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'});
                  
                  return (
                    <div key={entry.id} className="group bg-white dark:bg-slate-700/30 border border-slate-100 dark:border-slate-700 rounded-xl p-4 hover:border-indigo-300 dark:hover:border-indigo-500/50 transition-all shadow-sm hover:shadow-md">
                      <div className="flex items-start gap-4">
                        <div className="text-3xl flex-shrink-0 bg-slate-50 dark:bg-slate-800 w-12 h-12 flex items-center justify-center rounded-full shadow-inner">
                          {moodOption ? moodOption.emoji : '😐'}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex justify-between items-start">
                             <h4 className="text-base font-bold text-slate-800 dark:text-slate-100 truncate pr-2">
                               {entry.analysis?.title || "Untitled"}
                             </h4>
                             <span className="text-[10px] font-mono text-slate-400 dark:text-slate-500 whitespace-nowrap flex items-center mt-1">
                               <Clock size={10} className="mr-1" /> {time}
                             </span>
                          </div>
                          <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2 mt-1 mb-2">
                             {entry.analysis?.refinedContent || entry.rawContent}
                          </p>
                          <div className="flex items-center gap-2">
                             <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${moodOption ? moodOption.textColor : 'text-slate-500'} bg-slate-100 dark:bg-slate-800/50`}>
                               {mood}
                             </span>
                             {/* Added Reaction Emoji Display */}
                             {entry.reaction && (
                               <span className="text-sm bg-slate-50 dark:bg-slate-900 px-1.5 py-0.5 rounded-full shadow-sm border border-slate-100 dark:border-slate-700">
                                 {entry.reaction}
                               </span>
                             )}
                             {entry.isFavorite && <span className="text-xs text-yellow-500">★ Favorite</span>}
                          </div>
                        </div>
                      </div>
                    </div>
                  );
               })}
             </div>
           </div>
        </div>
      )}
    </div>
  );
};

export default MoodCalendar;
