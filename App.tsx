
import React, { useState, useEffect, useMemo } from 'react';
import {
  Mic,
  Book,
  BarChart3,
  Plus,
  ChevronLeft,
  Sparkles,
  Calendar as CalendarIcon,
  Tag,
  Smile,
  CheckCircle2,
  Loader2,
  Trash2,
  Settings,
  Download,
  FileText,
  Table,
  Moon,
  Sun,
  Heart,
  Zap,
  Coffee,
  Lightbulb,
  Star,
  Archive,
  Eye,
  Filter,
  Flame,
  ArrowRight,
  X,
  Monitor,
  Palette,
  LogOut,
  Undo2,
  MapPin,
  Bell,
  Mail,
  Lock,
  LogIn,
  AlertCircle,
  Chrome,
  Github
} from 'lucide-react';
import VoiceRecorder from './components/VoiceRecorder';
import StatsChart from './components/StatsChart';
import MoodCalendar from './components/MoodCalendar';
import { analyzeJournalEntry } from './services/geminiService';
import { JournalEntry, ViewState, ChartDataPoint, Theme, JournalTemplate, MoodOption } from './types';

const STORAGE_KEY = 'speak2journal_entries';
const THEME_KEY = 'speak2journal_theme';
const MOOD_CONFIG_KEY = 'speak2journal_mood_config';
const SETTINGS_KEY = 'speak2journal_settings';

const TEMPLATES: JournalTemplate[] = [
  { id: 'gratitude', label: 'Gratitude', icon: 'Heart', prompt: "Today I am grateful for... because..." },
  { id: 'reflection', label: 'Daily Reflection', icon: 'Coffee', prompt: "Today's main challenge was... I handled it by..." },
  { id: 'standup', label: 'Standup', icon: 'Zap', prompt: "Yesterday I... Today I will... My blockers are..." },
  { id: 'ideas', label: 'Brainstorm', icon: 'Lightbulb', prompt: "I have a new idea about..." },
];

// Defined palettes for customization
const COLOR_PALETTES: Record<string, {
  label: string;
  base: string; // tailwind color name e.g. 'green'
  color: string;
  calendarColor: string;
  textColor: string;
}> = {
  green: {
    label: 'Fresh Green',
    base: 'green',
    color: 'bg-green-100 text-green-600 border-green-200 hover:bg-green-200',
    calendarColor: 'bg-green-50 dark:bg-green-900/20',
    textColor: 'text-green-600 dark:text-green-400'
  },
  blue: {
    label: 'Calm Blue',
    base: 'blue',
    color: 'bg-blue-100 text-blue-600 border-blue-200 hover:bg-blue-200',
    calendarColor: 'bg-blue-50 dark:bg-blue-900/20',
    textColor: 'text-blue-600 dark:text-blue-400'
  },
  red: {
    label: 'Intense Red',
    base: 'red',
    color: 'bg-red-100 text-red-600 border-red-200 hover:bg-red-200',
    calendarColor: 'bg-red-50 dark:bg-red-900/20',
    textColor: 'text-red-600 dark:text-red-400'
  },
  yellow: {
    label: 'Sunny Yellow',
    base: 'yellow',
    color: 'bg-yellow-100 text-yellow-600 border-yellow-200 hover:bg-yellow-200',
    calendarColor: 'bg-yellow-50 dark:bg-yellow-900/20',
    textColor: 'text-yellow-600 dark:text-yellow-400'
  },
  indigo: {
    label: 'Deep Indigo',
    base: 'indigo',
    color: 'bg-indigo-100 text-indigo-600 border-indigo-200 hover:bg-indigo-200',
    calendarColor: 'bg-indigo-50 dark:bg-indigo-900/20',
    textColor: 'text-indigo-600 dark:text-indigo-400'
  },
  purple: {
    label: 'Royal Purple',
    base: 'purple',
    color: 'bg-purple-100 text-purple-600 border-purple-200 hover:bg-purple-200',
    calendarColor: 'bg-purple-50 dark:bg-purple-900/20',
    textColor: 'text-purple-600 dark:text-purple-400'
  },
  pink: {
    label: 'Playful Pink',
    base: 'pink',
    color: 'bg-pink-100 text-pink-600 border-pink-200 hover:bg-pink-200',
    calendarColor: 'bg-pink-50 dark:bg-pink-900/20',
    textColor: 'text-pink-600 dark:text-pink-400'
  },
  orange: {
    label: 'Energetic Orange',
    base: 'orange',
    color: 'bg-orange-100 text-orange-600 border-orange-200 hover:bg-orange-200',
    calendarColor: 'bg-orange-50 dark:bg-orange-900/20',
    textColor: 'text-orange-600 dark:text-orange-400'
  },
  teal: {
    label: 'Soothing Teal',
    base: 'teal',
    color: 'bg-teal-100 text-teal-600 border-teal-200 hover:bg-teal-200',
    calendarColor: 'bg-teal-50 dark:bg-teal-900/20',
    textColor: 'text-teal-600 dark:text-teal-400'
  },
  slate: {
    label: 'Neutral Gray',
    base: 'slate',
    color: 'bg-slate-100 text-slate-600 border-slate-200 hover:bg-slate-200',
    calendarColor: 'bg-slate-50 dark:bg-slate-800',
    textColor: 'text-slate-600 dark:text-slate-400'
  }
};

const DEFAULT_MOOD_OPTIONS: MoodOption[] = [
  { label: 'Happy', emoji: '😀', ...COLOR_PALETTES.green },
  { label: 'Excited', emoji: '🤩', ...COLOR_PALETTES.yellow },
  { label: 'Sad', emoji: '😔', ...COLOR_PALETTES.blue },
  { label: 'Angry', emoji: '😡', ...COLOR_PALETTES.red },
  { label: 'Deeply Sad', emoji: '😢', ...COLOR_PALETTES.indigo },
];

const REACTION_OPTIONS = [
  { label: 'Like', emoji: '👍' },
  { label: 'Love', emoji: '❤️' },
  { label: 'Funny', emoji: '😂' },
  { label: 'Wow', emoji: '😮' },
  { label: 'Sad', emoji: '😢' },
  { label: 'Insightful', emoji: '💡' },
];

const App: React.FC = () => {
  const [view, setView] = useState<ViewState>(ViewState.LOGIN);
  const [entries, setEntries] = useState<JournalEntry[]>([]);
  const [themePreference, setThemePreference] = useState<Theme>('system');
  const [systemIsDark, setSystemIsDark] = useState(false);
  const [moodOptions, setMoodOptions] = useState<MoodOption[]>(DEFAULT_MOOD_OPTIONS);
  
  // Login State
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [loginError, setLoginError] = useState('');

  // Creation State
  const [creationStep, setCreationStep] = useState<'MOOD' | 'RECORD'>('MOOD');
  const [currentText, setCurrentText] = useState('');
  const [entryTitle, setEntryTitle] = useState('');
  const [peopleText, setPeopleText] = useState('');
  const [locationText, setLocationText] = useState('');
  const [currentLocation, setCurrentLocation] = useState<{ latitude: number; longitude: number; accuracy: number } | null>(null);
  // Additional settings
  const [autoSave, setAutoSave] = useState(true);
  const [voiceFeedback, setVoiceFeedback] = useState(true);
  const [dailyReminder, setDailyReminder] = useState(false);
  const [reminderTime, setReminderTime] = useState('19:00');
  const [fontSize, setFontSize] = useState<'small' | 'medium' | 'large'>('medium');
  const [autoLocation, setAutoLocation] = useState(false);
  const [enableTemplates, setEnableTemplates] = useState(true);
  const [wordCountGoal, setWordCountGoal] = useState(200);
  const [notificationsEnabled, setNotificationsEnabled] = useState(true);
  const [selectedMood, setSelectedMood] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);

  // Filter State
  const [showFavoritesOnly, setShowFavoritesOnly] = useState(false);

  const [selectedEntry, setSelectedEntry] = useState<JournalEntry | null>(null);
  const [memoryEntry, setMemoryEntry] = useState<JournalEntry | null>(null);

  // Determine effective theme (light or dark)
  const isDarkMode = useMemo(() => {
    if (themePreference === 'system') {
      return systemIsDark;
    }
    return themePreference === 'dark';
  }, [themePreference, systemIsDark]);

  // Initialize Theme & Listen for System Changes
  useEffect(() => {
    // 1. Load preference from storage
    const savedTheme = localStorage.getItem(THEME_KEY) as Theme | null;
    if (savedTheme) {
      setThemePreference(savedTheme);
    }

    // 2. Load mood config from database or localStorage as fallback
    const loadMoodConfig = () => {
      try {
        if ((window as any).AndroidVoice && typeof (window as any).AndroidVoice.getSetting === 'function') {
          // Set up callback for when mood config is loaded
          (window as any).onSettingLoaded = (key: string, value: string) => {
            if (key === MOOD_CONFIG_KEY && value) {
              try {
                const parsedMoodConfig = JSON.parse(value);
                setMoodOptions(parsedMoodConfig);
              } catch (e) {
                console.error("Failed to parse mood config from database", e);
                // Fallback to localStorage
                loadMoodConfigFromLocalStorage();
              }
            }
          };
          
          // Set up callback for when mood config load fails
          (window as any).onSettingLoadError = (key: string, error: string) => {
            console.error(`Error loading mood config ${key} from database:`, error);
            // Fallback to localStorage
            loadMoodConfigFromLocalStorage();
          };
          
          // Request mood config from database
          (window as any).AndroidVoice.getSetting(MOOD_CONFIG_KEY);
        } else {
          // Fallback to localStorage if Android interface is not available
          loadMoodConfigFromLocalStorage();
        }
      } catch (e) {
        console.error("Failed to load mood config", e);
        // Fallback to localStorage
        loadMoodConfigFromLocalStorage();
      }
    };
    
    const loadMoodConfigFromLocalStorage = () => {
      const savedMoodConfig = localStorage.getItem(MOOD_CONFIG_KEY);
      if (savedMoodConfig) {
        try {
          setMoodOptions(JSON.parse(savedMoodConfig));
        } catch (e) {
          console.error("Failed to load mood config from localStorage", e);
        }
      }
    };
    
    loadMoodConfig();

    // 3. Load settings from database or localStorage as fallback
    const loadSettings = () => {
      try {
        if ((window as any).AndroidVoice && typeof (window as any).AndroidVoice.getSetting === 'function') {
          // Set up callback for when settings are loaded
          (window as any).onSettingLoaded = (key: string, value: string) => {
            if (key === SETTINGS_KEY && value) {
              try {
                const settings = JSON.parse(value);
                setAutoSave(settings.autoSave ?? true);
                setVoiceFeedback(settings.voiceFeedback ?? true);
                setDailyReminder(settings.dailyReminder ?? false);
                setReminderTime(settings.reminderTime ?? '19:00');
                setFontSize(settings.fontSize ?? 'medium');
                setAutoLocation(settings.autoLocation ?? false);
                setEnableTemplates(settings.enableTemplates ?? true);
                setWordCountGoal(settings.wordCountGoal ?? 200);
                setNotificationsEnabled(settings.notificationsEnabled ?? true);
              } catch (e) {
                console.error("Failed to parse settings from database", e);
                // Fallback to localStorage
                loadSettingsFromLocalStorage();
              }
            }
          };
          
          // Set up callback for when settings load fails
          (window as any).onSettingLoadError = (key: string, error: string) => {
            console.error(`Error loading settings ${key} from database:`, error);
            // Fallback to localStorage
            loadSettingsFromLocalStorage();
          };
          
          // Request settings from database
          (window as any).AndroidVoice.getSetting(SETTINGS_KEY);
        } else {
          // Fallback to localStorage if Android interface is not available
          loadSettingsFromLocalStorage();
        }
      } catch (e) {
        console.error("Failed to load settings", e);
        // Fallback to localStorage
        loadSettingsFromLocalStorage();
      }
    };
    
    const loadSettingsFromLocalStorage = () => {
      const savedSettings = localStorage.getItem(SETTINGS_KEY);
      if (savedSettings) {
        try {
          const settings = JSON.parse(savedSettings);
          setAutoSave(settings.autoSave ?? true);
          setVoiceFeedback(settings.voiceFeedback ?? true);
          setDailyReminder(settings.dailyReminder ?? false);
          setReminderTime(settings.reminderTime ?? '19:00');
          setFontSize(settings.fontSize ?? 'medium');
          setAutoLocation(settings.autoLocation ?? false);
          setEnableTemplates(settings.enableTemplates ?? true);
          setWordCountGoal(settings.wordCountGoal ?? 200);
          setNotificationsEnabled(settings.notificationsEnabled ?? true);
        } catch (e) {
          console.error("Failed to load settings from localStorage", e);
        }
      }
    };
    
    loadSettings();

    // 4. Check system preference
    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
    setSystemIsDark(mediaQuery.matches);

    // 5. Listener for system changes
    const handler = (e: MediaQueryListEvent) => setSystemIsDark(e.matches);
    mediaQuery.addEventListener('change', handler);

    // 6. Setup location handlers
    (window as any).onLocationReceived = (location: { latitude: number; longitude: number; accuracy: number }) => {
      console.log('Location received:', location);
      setCurrentLocation(location);
      // Convert coordinates to a readable location name
      setLocationText(`${location.latitude.toFixed(4)}, ${location.longitude.toFixed(4)}`);
    };

    (window as any).onLocationError = (error: string) => {
      console.error('Location error:', error);
      setLocationText('Location unavailable');
    };

    // 7. Request permissions immediately when app opens
    requestPermissions();
    
    // 8. Auto-fetch location on app start if enabled
    if (autoLocation) {
      setTimeout(() => {
        requestCurrentLocation();
      }, 1000); // Small delay to ensure WebView is fully loaded
    }

    return () => {
      mediaQuery.removeEventListener('change', handler);
      delete (window as any).onLocationReceived;
      delete (window as any).onLocationError;
    };
  }, [autoLocation]);

  // Apply theme class to DOM
  useEffect(() => {
    const root = window.document.documentElement;
    root.classList.remove('light', 'dark');
    root.classList.add(isDarkMode ? 'dark' : 'light');
  }, [isDarkMode]);

  // Change Theme Preference
  const handleThemeChange = (newTheme: Theme) => {
    setThemePreference(newTheme);
    localStorage.setItem(THEME_KEY, newTheme);
  };

  // Toggle Button Logic (Header)
  const toggleTheme = () => {
    // If currently using system theme, switch to manual dark mode
    if (themePreference === 'system') {
      handleThemeChange('dark');
    } else if (themePreference === 'dark') {
      // If currently using dark mode, switch to light mode
      handleThemeChange('light');
    } else {
      // If currently using light mode, switch back to system
      handleThemeChange('system');
    }
  };

  // Load entries from database or localStorage as fallback
  useEffect(() => {
    const loadEntries = async () => {
      try {
        // Try to load from database first
        if ((window as any).AndroidVoice && typeof (window as any).AndroidVoice.getAllJournalEntries === 'function') {
          // Set up callback for when entries are loaded
          (window as any).onEntriesLoaded = (entriesJson: string) => {
            try {
              const parsedEntries: JournalEntry[] = JSON.parse(entriesJson);
              setEntries(parsedEntries);
              if (parsedEntries.length > 0) {
                checkForMemories(parsedEntries);
              }
            } catch (e) {
              console.error("Failed to parse entries from database", e);
              // Fallback to localStorage
              loadFromLocalStorage();
            }
          };
          
          // Set up callback for when entries fail to load
          (window as any).onEntriesLoadError = (error: string) => {
            console.error("Failed to load entries from database", error);
            // Fallback to localStorage
            loadFromLocalStorage();
          };
          
          // Request entries from database
          (window as any).AndroidVoice.getAllJournalEntries();
        } else {
          // Fallback to localStorage if Android interface is not available
          loadFromLocalStorage();
        }
      } catch (e) {
        console.error("Failed to load entries", e);
        // Fallback to localStorage
        loadFromLocalStorage();
      }
    };
    
    const loadFromLocalStorage = () => {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        try {
          const parsedEntries: JournalEntry[] = JSON.parse(saved);
          setEntries(parsedEntries);
          if (parsedEntries.length > 0) {
            checkForMemories(parsedEntries);
          }
        } catch (e) {
          console.error("Failed to load entries from localStorage", e);
        }
      }
    };
    
    loadEntries();
  }, []);

  // Save entries to database or localStorage as fallback
  useEffect(() => {
    const saveEntries = async () => {
      try {
        // Try to save to database first
        if ((window as any).AndroidVoice && typeof (window as any).AndroidVoice.saveJournalEntry === 'function') {
          // Set up callback for when entry is saved
          (window as any).onEntrySaved = (id: string, success: boolean) => {
            if (!success) {
              console.error(`Failed to save entry ${id} to database`);
              // Fallback to localStorage
              localStorage.setItem(STORAGE_KEY, JSON.stringify(entries));
            }
          };
          
          // Set up callback for when entry save fails
          (window as any).onEntrySaveError = (id: string, error: string) => {
            console.error(`Error saving entry ${id} to database:`, error);
            // Fallback to localStorage
            localStorage.setItem(STORAGE_KEY, JSON.stringify(entries));
          };
          
          // Save each entry to database
          entries.forEach(entry => {
            const analysisJson = entry.analysis ? JSON.stringify(entry.analysis) : null;
            const peopleJson = entry.people ? JSON.stringify(entry.people) : null;
            
            (window as any).AndroidVoice.saveJournalEntry(
              entry.id,
              entry.createdAt,
              entry.rawContent,
              analysisJson,
              entry.isFavorite || false,
              entry.isHidden || false,
              entry.reaction || null,
              peopleJson,
              entry.location || null
            );
          });
        } else {
          // Fallback to localStorage if Android interface is not available
          localStorage.setItem(STORAGE_KEY, JSON.stringify(entries));
        }
      } catch (e) {
        console.error("Failed to save entries to database", e);
        // Fallback to localStorage
        localStorage.setItem(STORAGE_KEY, JSON.stringify(entries));
      }
    };
    
    if (entries.length > 0) {
      saveEntries();
    }
  }, [entries]);

  // Save mood config to database or localStorage as fallback
  useEffect(() => {
    const saveMoodConfig = async () => {
      try {
        // Try to save to database first
        if ((window as any).AndroidVoice && typeof (window as any).AndroidVoice.saveSetting === 'function') {
          // Set up callback for when setting is saved
          (window as any).onSettingSaved = (key: string, success: boolean) => {
            if (!success) {
              console.error(`Failed to save mood config ${key} to database`);
              // Fallback to localStorage
              localStorage.setItem(MOOD_CONFIG_KEY, JSON.stringify(moodOptions));
            }
          };
          
          // Set up callback for when setting save fails
          (window as any).onSettingSaveError = (key: string, error: string) => {
            console.error(`Error saving mood config ${key} to database:`, error);
            // Fallback to localStorage
            localStorage.setItem(MOOD_CONFIG_KEY, JSON.stringify(moodOptions));
          };
          
          // Save mood config to database
          const moodConfigJson = JSON.stringify(moodOptions);
          (window as any).AndroidVoice.saveSetting(MOOD_CONFIG_KEY, moodConfigJson);
        } else {
          // Fallback to localStorage if Android interface is not available
          localStorage.setItem(MOOD_CONFIG_KEY, JSON.stringify(moodOptions));
        }
      } catch (e) {
        console.error("Failed to save mood config to database", e);
        // Fallback to localStorage
        localStorage.setItem(MOOD_CONFIG_KEY, JSON.stringify(moodOptions));
      }
    };
    
    saveMoodConfig();
  }, [moodOptions]);

  // Save settings to database or localStorage as fallback
  useEffect(() => {
    const saveSettings = async () => {
      try {
        const settings = {
          autoSave,
          voiceFeedback,
          dailyReminder,
          reminderTime,
          fontSize,
          autoLocation,
          enableTemplates,
          wordCountGoal,
          notificationsEnabled
        };
        
        // Try to save to database first
        if ((window as any).AndroidVoice && typeof (window as any).AndroidVoice.saveSetting === 'function') {
          // Set up callback for when setting is saved
          (window as any).onSettingSaved = (key: string, success: boolean) => {
            if (!success) {
              console.error(`Failed to save setting ${key} to database`);
              // Fallback to localStorage
              localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
            }
          };
          
          // Set up callback for when setting save fails
          (window as any).onSettingSaveError = (key: string, error: string) => {
            console.error(`Error saving setting ${key} to database:`, error);
            // Fallback to localStorage
            localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
          };
          
          // Save settings to database
          const settingsJson = JSON.stringify(settings);
          (window as any).AndroidVoice.saveSetting(SETTINGS_KEY, settingsJson);
        } else {
          // Fallback to localStorage if Android interface is not available
          localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
        }
      } catch (e) {
        console.error("Failed to save settings to database", e);
        // Fallback to localStorage
        localStorage.setItem(SETTINGS_KEY, JSON.stringify({
          autoSave,
          voiceFeedback,
          dailyReminder,
          reminderTime,
          fontSize,
          autoLocation,
          enableTemplates,
          wordCountGoal,
          notificationsEnabled
        }));
      }
    };
    
    saveSettings();
  }, [autoSave, voiceFeedback, dailyReminder, reminderTime, fontSize, autoLocation, enableTemplates, wordCountGoal, notificationsEnabled]);

  const handleMoodColorChange = (moodLabel: string, paletteKey: string) => {
    const palette = COLOR_PALETTES[paletteKey];
    if (!palette) return;

    setMoodOptions(prev => prev.map(mood => {
      if (mood.label === moodLabel) {
        return {
          ...mood,
          color: palette.color,
          calendarColor: palette.calendarColor,
          textColor: palette.textColor
        };
      }
      return mood;
    }));
  };

  const resetMoodDefaults = () => {
    setMoodOptions(DEFAULT_MOOD_OPTIONS);
  };

  const requestCurrentLocation = () => {
    console.log('Requesting current location');
    // Check if we're running in the Android app
    if ((window as any).AndroidVoice && typeof (window as any).AndroidVoice.getCurrentLocation === 'function') {
      try {
        (window as any).AndroidVoice.getCurrentLocation();
      } catch (error) {
        console.error('Failed to request location:', error);
        setLocationText('Location unavailable');
      }
    } else {
      console.log('Not running in Android app or location not available');
      setLocationText('Location not available');
    }
  };

  // Login Functions
  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setLoginError('');
    
    try {
      // Simple validation
      if (!email || !password) {
        setLoginError('Please enter both email and password');
        return;
      }
      
      // Email validation
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(email)) {
        setLoginError('Please enter a valid email address');
        return;
      }
      
      // Password validation (min 6 characters)
      if (password.length < 6) {
        setLoginError('Password must be at least 6 characters');
        return;
      }
      
      // Check if we're in the Android app with database support
      if ((window as any).AndroidVoice && typeof (window as any).AndroidVoice.getUserCredentials === 'function') {
        // Use database authentication
        const userAuthenticated = await authenticateUserWithDatabase(email, password);
        if (!userAuthenticated) {
          setLoginError('Invalid email or password');
          return;
        }
      } else {
        // Fallback to localStorage authentication
        const userAuthenticated = await authenticateUserWithLocalStorage(email, password);
        if (!userAuthenticated) {
          setLoginError('Invalid email or password');
          return;
        }
      }
      
      // Save credentials if "Remember Me" is checked
      if (rememberMe) {
        localStorage.setItem('rememberedEmail', email);
        // Save encrypted password (in a real app, this would be a secure token)
        localStorage.setItem('rememberedPassword', btoa(password)); // Base64 encoding for demo purposes only
      } else {
        localStorage.removeItem('rememberedEmail');
        localStorage.removeItem('rememberedPassword');
      }
      
      // Set view to landing page after successful login
      setView(ViewState.LANDING);
      
      // Request location and microphone permissions after login
      requestPermissions();
    } catch (error) {
      setLoginError('Login failed. Please try again.');
      console.error('Login error:', error);
    } finally {
      setIsLoading(false);
    }
  };
  
  // Database authentication
  const authenticateUserWithDatabase = async (email: string, password: string): Promise<boolean> => {
    return new Promise((resolve) => {
      // Set up callback for when user credentials are checked
      (window as any).onUserAuthenticated = (authenticated: boolean) => {
        resolve(authenticated);
      };
      
      // Set up callback for when authentication fails
      (window as any).onAuthenticationError = (error: string) => {
        console.error('Authentication error:', error);
        resolve(false);
      };
      
      // Request authentication from database
      try {
        (window as any).AndroidVoice.authenticateUser(email, btoa(password)); // Base64 encoding for demo purposes
      } catch (e) {
        console.error('Failed to call authenticateUser:', e);
        resolve(false);
      }
    });
  };
  
  // LocalStorage authentication (fallback)
  const authenticateUserWithLocalStorage = async (email: string, password: string): Promise<boolean> => {
    // In a real app, this would check against stored credentials
    // For demo purposes, we'll accept any valid email with a valid password
    
    // Check if user exists in localStorage
    const storedUsers = localStorage.getItem('users');
    if (storedUsers) {
      try {
        const users = JSON.parse(storedUsers);
        const user = users.find((u: any) => u.email === email);
        if (user) {
          // In a real app, we would compare hashed passwords
          // For demo, we'll just check if password matches
          return user.password === btoa(password); // Base64 encoded password
        }
      } catch (e) {
        console.error('Failed to parse stored users:', e);
      }
    }
    
    // If no users exist, create a new user (demo purposes)
    const users = storedUsers ? JSON.parse(storedUsers) : [];
    users.push({ email, password: btoa(password) }); // Store base64 encoded password
    localStorage.setItem('users', JSON.stringify(users));
    
    return true;
  };
  
  // Register new user
  const registerUser = async (email: string, password: string): Promise<boolean> => {
    // Check if we're in the Android app with database support
    if ((window as any).AndroidVoice && typeof (window as any).AndroidVoice.registerUser === 'function') {
      return new Promise((resolve) => {
        // Set up callback for when user is registered
        (window as any).onUserRegistered = (success: boolean) => {
          resolve(success);
        };
        
        // Set up callback for when registration fails
        (window as any).onRegistrationError = (error: string) => {
          console.error('Registration error:', error);
          resolve(false);
        };
        
        // Request user registration
        try {
          (window as any).AndroidVoice.registerUser(email, btoa(password)); // Base64 encoding for demo purposes
        } catch (e) {
          console.error('Failed to call registerUser:', e);
          resolve(false);
        }
      });
    } else {
      // Fallback to localStorage registration
      const storedUsers = localStorage.getItem('users');
      const users = storedUsers ? JSON.parse(storedUsers) : [];
      
      // Check if user already exists
      const userExists = users.some((u: any) => u.email === email);
      if (userExists) {
        return false; // User already exists
      }
      
      // Add new user
      users.push({ email, password: btoa(password) }); // Store base64 encoded password
      localStorage.setItem('users', JSON.stringify(users));
      return true;
    }
  };
  
  // Load remembered credentials on component mount
  useEffect(() => {
    const rememberedEmail = localStorage.getItem('rememberedEmail');
    const rememberedPassword = localStorage.getItem('rememberedPassword');
    if (rememberedEmail && rememberedPassword) {
      setEmail(rememberedEmail);
      setPassword(atob(rememberedPassword)); // Decode base64 password
      setRememberMe(true);
    }
  }, []);
  
  const handleSignUp = async () => {
    // Validate inputs first
    if (!email || !password) {
      setLoginError('Please enter both email and password');
      return;
    }
    
    // Email validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      setLoginError('Please enter a valid email address');
      return;
    }
    
    // Password validation (min 6 characters)
    if (password.length < 6) {
      setLoginError('Password must be at least 6 characters');
      return;
    }
    
    try {
      setIsLoading(true);
      setLoginError('');
      
      // Check if we're in the Android app with database support
      if ((window as any).AndroidVoice && typeof (window as any).AndroidVoice.registerUser === 'function') {
        // Use database registration
        const userRegistered = await registerUser(email, password);
        if (!userRegistered) {
          setLoginError('User already exists or registration failed');
          return;
        }
      } else {
        // Fallback to localStorage registration
        const userRegistered = await registerUser(email, password);
        if (!userRegistered) {
          setLoginError('User already exists');
          return;
        }
      }
      
      // Save credentials if "Remember Me" is checked
      if (rememberMe) {
        localStorage.setItem('rememberedEmail', email);
        localStorage.setItem('rememberedPassword', btoa(password)); // Base64 encoding for demo purposes only
      } else {
        localStorage.removeItem('rememberedEmail');
        localStorage.removeItem('rememberedPassword');
      }
      
      // Set view to landing page after successful registration
      setView(ViewState.LANDING);
      
      // Request location and microphone permissions after registration
      requestPermissions();
    } catch (error) {
      setLoginError('Registration failed. Please try again.');
      console.error('Registration error:', error);
    } finally {
      setIsLoading(false);
    }
  };
  
  const handleForgotPassword = () => {
    alert('Password reset functionality would be implemented here');
  };
  
  const requestPermissions = () => {
    console.log('Requesting permissions...');
    
    // Request location permission
    if ((window as any).AndroidVoice && typeof (window as any).AndroidVoice.requestLocationPermission === 'function') {
      try {
        console.log('Requesting location permission...');
        (window as any).AndroidVoice.requestLocationPermission();
      } catch (error) {
        console.log('Location permission request failed:', error);
      }
    } else {
      console.log('Location permission not available in this environment');
    }
    
    // Request microphone permission
    if ((window as any).AndroidVoice && typeof (window as any).AndroidVoice.requestMicrophonePermission === 'function') {
      try {
        console.log('Requesting microphone permission...');
        (window as any).AndroidVoice.requestMicrophonePermission();
      } catch (error) {
        console.log('Microphone permission request failed:', error);
      }
    } else {
      console.log('Microphone permission not available in this environment');
    }
  };
  
  // Load remembered email on component mount
  useEffect(() => {
    const rememberedEmail = localStorage.getItem('rememberedEmail');
    if (rememberedEmail) {
      setEmail(rememberedEmail);
      setRememberMe(true);
    }
  }, []);

  const getMoodStyle = (label: string | undefined) => {
    if (!label) return null;
    return moodOptions.find(m => m.label === label);
  };

  // Calculate Streak
  const currentStreak = useMemo(() => {
    if (entries.length === 0) return 0;

    const sorted = [...entries]
      .filter(e => !e.isHidden)
      .sort((a, b) => b.createdAt - a.createdAt);

    let streak = 0;
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    let lastDate = today;

    const hasEntryToday = sorted.some(e => {
      const d = new Date(e.createdAt);
      d.setHours(0, 0, 0, 0);
      return d.getTime() === today.getTime();
    });

    if (!hasEntryToday) {
      lastDate.setDate(lastDate.getDate() - 1);
    }

    const uniqueDates = new Set(sorted.map(e => new Date(e.createdAt).setHours(0, 0, 0, 0)));

    let checkDate = new Date();
    checkDate.setHours(0, 0, 0, 0);
    if (!hasEntryToday) checkDate.setDate(checkDate.getDate() - 1);

    while (uniqueDates.has(checkDate.getTime())) {
      streak++;
      checkDate.setDate(checkDate.getDate() - 1);
    }

    return streak;
  }, [entries]);

  const checkForMemories = (loadedEntries: JournalEntry[]) => {
    const validEntries = loadedEntries.filter(e => !e.isHidden);
    if (validEntries.length === 0) return;

    const today = new Date();
    const oneYearAgo = validEntries.find(e => {
      const d = new Date(e.createdAt);
      return d.getDate() === today.getDate() && d.getMonth() === today.getMonth() && d.getFullYear() !== today.getFullYear();
    });

    if (oneYearAgo) {
      setMemoryEntry(oneYearAgo);
      return;
    }

    if (Math.random() > 0.7 && validEntries.length > 5) {
      const random = validEntries[Math.floor(Math.random() * validEntries.length)];
      setMemoryEntry(random);
    }
  };

  const startNewEntry = () => {
    setCurrentText('');
    setEntryTitle('');
    setPeopleText('');
    setLocationText('');
    setSelectedMood('');
    setCreationStep('MOOD');
    setView(ViewState.CREATE);
    
    // Auto-fetch location if enabled
    if (autoLocation) {
      requestCurrentLocation();
    }
  };

  const handleMoodSelection = (mood: string) => {
    setSelectedMood(mood);
    setCreationStep('RECORD');
  };

  const handleSaveEntry = async () => {
    if (!currentText.trim()) return;

    setIsProcessing(true);
    try {
      const analysis = await analyzeJournalEntry(currentText);

      if (entryTitle.trim()) {
        analysis.title = entryTitle.trim();
      } else {
        // If no title provided, ensure we have a meaningful title
        if (!analysis.title || analysis.title === "Untitled Entry") {
          // Generate title based on mood or content if AI didn't provide a good one
          if (selectedMood) {
            const date = new Date().toLocaleDateString(undefined, { weekday: 'long', month: 'short', day: 'numeric' });
            analysis.title = `${selectedMood} - ${date}`;
          } else {
            // Create a title from the first few words of the content
            const contentPreview = currentText.trim().split(' ').slice(0, 5).join(' ');
            analysis.title = contentPreview.length < currentText.trim().length ? contentPreview + '...' : contentPreview;
            
            // If still empty or too short, use a generic title with date
            if (analysis.title.length < 3) {
              const date = new Date().toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
              analysis.title = `Journal Entry - ${date}`;
            }
          }
        }
      }

      if (selectedMood) {
        analysis.mood = selectedMood;
      }

      const newEntry: JournalEntry = {
        id: Date.now().toString(),
        createdAt: Date.now(),
        rawContent: currentText,
        analysis,
        isFavorite: false,
        isHidden: false,
        people: peopleText.split(',').map(p => p.trim()).filter(p => p),
        location: locationText.trim()
      };

      setEntries(prev => [newEntry, ...prev]);
      setCurrentText('');
      setEntryTitle('');
      setPeopleText('');
      setLocationText('');
      setSelectedMood('');
      setView(ViewState.LIST);
    } catch (err) {
      console.error("Error processing entry:", err);
      alert("Failed to process entry with AI. Please check your API key or try again.");
    } finally {
      setIsProcessing(false);
    }
  };

  const toggleFavorite = (id: string) => {
    setEntries(prev => prev.map(e => e.id === id ? { ...e, isFavorite: !e.isFavorite } : e));
    if (selectedEntry && selectedEntry.id === id) {
      setSelectedEntry(prev => prev ? { ...prev, isFavorite: !prev.isFavorite } : null);
    }
  };

  const toggleReaction = (id: string, emoji: string) => {
    setEntries(prev => prev.map(e =>
      e.id === id
        ? { ...e, reaction: e.reaction === emoji ? undefined : emoji }
        : e
    ));

    if (selectedEntry?.id === id) {
      setSelectedEntry(prev => prev ? {
        ...prev,
        reaction: prev.reaction === emoji ? undefined : emoji
      } : null);
    }
  };

  const toggleArchive = (id: string) => {
    const entry = entries.find(e => e.id === id);
    const isArchiving = !entry?.isHidden;

    if (isArchiving) {
      if (!confirm("Archive this entry? It will be moved to 'Archived Items' in Settings.")) return;
      setView(ViewState.LIST);
    }

    setEntries(prev => prev.map(e => e.id === id ? { ...e, isHidden: !e.isHidden } : e));
    if (selectedEntry && selectedEntry.id === id) {
      setSelectedEntry(null);
    }
  };

  const handleDeleteEntry = (id: string) => {
    if (confirm('Are you sure you want to permanently delete this entry? This cannot be undone.')) {
      setEntries(prev => prev.filter(e => e.id !== id));
      if (selectedEntry?.id === id) {
        setSelectedEntry(null);
        setView(ViewState.LIST);
      }
    }
  };

  const handleSignOut = () => {
    if (confirm("Are you sure you want to sign out?")) {
      setView(ViewState.LOGIN);
    }
  };

  const handleDateClick = (date: Date) => {
    console.log("Date clicked:", date);
    // Set the date for a new entry
    setCurrentText('');
    setEntryTitle('');
    setPeopleText('');
    setLocationText('');
    setSelectedMood('');
    setCreationStep('MOOD');
    setView(ViewState.CREATE);
    
    // Auto-fetch location if enabled
    if (autoLocation) {
      requestCurrentLocation();
    }
  };

  const exportToCSV = () => {
    const visibleEntries = entries.filter(e => !e.isHidden);
    const headers = ['Date', 'Title', 'Mood', 'Sentiment', 'Content', 'Tags', 'Favorite', 'Reaction'];
    const rows = visibleEntries.map(e => [
      new Date(e.createdAt).toISOString(),
      `"${(e.analysis?.title || 'Untitled').replace(/"/g, '""')}"`,
      e.analysis?.mood || '',
      e.analysis?.sentimentScore || 0,
      `"${(e.analysis?.refinedContent || e.rawContent).replace(/"/g, '""')}"`,
      `"${(e.analysis?.tags || []).join(', ')}"`,
      e.isFavorite ? 'Yes' : 'No',
      e.reaction || ''
    ]);

    const csvContent = [
      headers.join(','),
      ...rows.map(r => r.join(','))
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `journal_export_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const exportToTXT = () => {
    const visibleEntries = entries.filter(e => !e.isHidden);
    const content = visibleEntries.map(e => `
--------------------------------------------------
Date: ${new Date(e.createdAt).toLocaleString()}
Title: ${e.analysis?.title || 'Untitled'} ${e.isFavorite ? '[★]' : ''}
Mood: ${e.analysis?.mood || 'N/A'} | Sentiment: ${e.analysis?.sentimentScore || 0}/100
Tags: ${(e.analysis?.tags || []).join(', ')}
Reaction: ${e.reaction || 'None'}

${e.analysis?.refinedContent || e.rawContent}

Action Items:
${(e.analysis?.actionItems || []).map(i => `- ${i}`).join('\n')}
--------------------------------------------------
`).join('\n');

    const blob = new Blob([content], { type: 'text/plain;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `journal_export_${new Date().toISOString().split('T')[0]}.txt`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const chartData: ChartDataPoint[] = useMemo(() => {
    return [...entries]
      .filter(e => !e.isHidden)
      .reverse()
      .map(e => ({
        date: new Date(e.createdAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric' }),
        score: e.analysis?.sentimentScore || 50,
        mood: e.analysis?.mood || 'Neutral'
      }));
  }, [entries]);

  const renderHeader = () => (
    <header className="sticky top-0 z-50 bg-white/80 dark:bg-slate-900/80 backdrop-blur-md border-b border-slate-200 dark:border-slate-800 px-6 py-4 flex justify-between items-center transition-colors duration-300">
      <div className="flex items-center space-x-2 cursor-pointer" onClick={() => setView(ViewState.LIST)}>
        <div className="bg-indigo-600 text-white p-2 rounded-lg shadow-lg shadow-indigo-500/20">
          <Mic size={20} />
        </div>
        <h1 className="text-xl font-bold text-slate-800 dark:text-white tracking-tight hidden sm:block">Speak2Journal</h1>
      </div>

      <div className="flex items-center space-x-3">
        <div
          onClick={toggleTheme}
          className="relative w-14 h-8 bg-slate-200 dark:bg-slate-700 rounded-full cursor-pointer transition-colors duration-300 shadow-inner border border-slate-300 dark:border-slate-600"
          title={`Click to switch: ${themePreference === 'system' ? 'System' : themePreference === 'dark' ? 'Dark' : 'Light'} → ${themePreference === 'system' ? 'Dark' : themePreference === 'dark' ? 'Light' : 'System'}`}
          aria-label="Toggle theme mode"
        >
          <div className={`absolute top-1 left-1 w-6 h-6 rounded-full bg-white shadow-md transform transition-transform duration-300 flex items-center justify-center ${isDarkMode ? 'translate-x-6' : 'translate-x-0'}`}>
            {isDarkMode ? <Moon size={14} className="text-indigo-500" /> : <Sun size={14} className="text-orange-500" />}
          </div>
        </div>

        <nav className="flex items-center space-x-1 bg-slate-100 dark:bg-slate-800 p-1 rounded-xl overflow-x-auto">
          <button
            onClick={() => setView(ViewState.LIST)}
            className={`p-2 rounded-lg transition-all ${view === ViewState.LIST ? 'bg-white dark:bg-slate-700 shadow-sm text-indigo-600 dark:text-indigo-400' : 'text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200'}`}
            title="Journal Entries"
          >
            <Book size={20} />
          </button>
          <button
            onClick={startNewEntry}
            className={`p-2 rounded-lg transition-all ${view === ViewState.CREATE ? 'bg-white dark:bg-slate-700 shadow-sm text-indigo-600 dark:text-indigo-400' : 'text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200'}`}
            title="New Entry"
          >
            <Plus size={20} />
          </button>
          <button
            onClick={() => setView(ViewState.STATS)}
            className={`p-2 rounded-lg transition-all ${view === ViewState.STATS ? 'bg-white dark:bg-slate-700 shadow-sm text-indigo-600 dark:text-indigo-400' : 'text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200'}`}
            title="Statistics"
          >
            <BarChart3 size={20} />
          </button>
          <button
            onClick={() => setView(ViewState.CALENDAR)}
            className={`p-2 rounded-lg transition-all ${view === ViewState.CALENDAR ? 'bg-white dark:bg-slate-700 shadow-sm text-indigo-600 dark:text-indigo-400' : 'text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200'}`}
            title="Mood Calendar"
          >
            <CalendarIcon size={20} />
          </button>
          <button
            onClick={() => setView(ViewState.SETTINGS)}
            className={`p-2 rounded-lg transition-all ${view === ViewState.SETTINGS ? 'bg-white dark:bg-slate-700 shadow-sm text-indigo-600 dark:text-indigo-400' : 'text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200'}`}
            title="Settings"
          >
            <Settings size={20} />
          </button>
        </nav>
      </div>
    </header>
  );

  const renderLanding = () => (
    <div className="min-h-screen flex flex-col items-center justify-center p-6 bg-slate-50 dark:bg-slate-900 animate-fade-in text-center">
      <div className="bg-indigo-600 text-white p-6 rounded-2xl shadow-xl shadow-indigo-500/20 mb-8">
        <Mic size={48} />
      </div>
      <h1 className="text-4xl font-bold text-slate-900 dark:text-white mb-4">Speak2Journal</h1>
      <p className="text-xl text-slate-600 dark:text-slate-300 mb-12 max-w-md">
        Your voice is the most powerful tool for reflection. Capture your thoughts instantly.
      </p>
      <button
        onClick={() => setView(ViewState.LIST)}
        className="bg-indigo-600 hover:bg-indigo-700 text-white text-lg font-semibold px-8 py-4 rounded-full shadow-lg shadow-indigo-200 dark:shadow-indigo-900/50 transition-all hover:scale-105 flex items-center"
      >
        Start Journaling <ArrowRight className="ml-2" />
      </button>

      <div className="mt-16 flex space-x-8 text-slate-400 text-sm">
        <span className="flex items-center"><Sparkles size={14} className="mr-1" /> AI Powered</span>
        <span className="flex items-center"><Heart size={14} className="mr-1" /> Mood Tracking</span>
        <span className="flex items-center"><Shield size={14} className="mr-1" /> Private</span>
      </div>
    </div>
  );

  // Icon for privacy in landing
  const Shield = ({ size, className }: { size: number, className: string }) => (
    <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
    </svg>
  );

  const renderLogin = () => (
    <div className="min-h-screen flex items-center justify-center p-4 bg-gradient-to-br from-cyan-50 via-blue-50 to-indigo-100 dark:from-slate-900 dark:via-slate-800 dark:to-slate-900 animate-fade-in">
      <div className="w-full max-w-2xl grid md:grid-cols-2 gap-8 items-center">
        {/* Left Side - Branding */}
        <div className="hidden md:flex flex-col justify-center p-8 text-white rounded-3xl bg-gradient-to-br from-indigo-600 to-purple-700 shadow-2xl">
          <div className="mb-6">
            <div className="bg-white/20 p-4 rounded-2xl w-20 h-20 flex items-center justify-center mb-6">
              <Mic size={40} className="drop-shadow-lg" />
            </div>
            <h1 className="text-4xl font-bold mb-3">Speak2Journal</h1>
            <p className="text-indigo-100 text-lg">Transform your voice into meaningful journal entries</p>
          </div>
          
          <div className="mt-8 space-y-4">
            <div className="flex items-center">
              <div className="bg-white/20 p-2 rounded-lg mr-4">
                <Sparkles size={20} />
              </div>
              <div>
                <h3 className="font-semibold">AI-Powered Insights</h3>
                <p className="text-indigo-200 text-sm">Get meaningful analysis of your thoughts</p>
              </div>
            </div>
            
            <div className="flex items-center">
              <div className="bg-white/20 p-2 rounded-lg mr-4">
                <Lock size={20} />
              </div>
              <div>
                <h3 className="font-semibold">Private & Secure</h3>
                <p className="text-indigo-200 text-sm">Your data stays on your device</p>
              </div>
            </div>
            
            <div className="flex items-center">
              <div className="bg-white/20 p-2 rounded-lg mr-4">
                <Mic size={20} />
              </div>
              <div>
                <h3 className="font-semibold">Voice Recording</h3>
                <p className="text-indigo-200 text-sm">Speak naturally, we'll handle the rest</p>
              </div>
            </div>
          </div>
        </div>
        
        {/* Right Side - Login Form */}
        <div className="bg-white dark:bg-slate-800 rounded-3xl shadow-2xl border border-slate-200/50 dark:border-slate-700/50 p-8 transition-all duration-300">
          <div className="text-center mb-8">
            <div className="md:hidden mx-auto bg-gradient-to-r from-indigo-600 to-purple-600 text-white p-4 rounded-2xl shadow-xl w-16 h-16 flex items-center justify-center mb-4">
              <Mic size={32} />
            </div>
            <h2 className="text-3xl font-bold text-slate-800 dark:text-white mb-2">Welcome Back</h2>
            <p className="text-slate-500 dark:text-slate-400">Sign in to your journal</p>
          </div>
          
          {loginError && (
            <div className="mb-6 p-4 bg-red-50 dark:bg-red-900/20 text-red-700 dark:text-red-300 rounded-xl text-sm flex items-center border border-red-200 dark:border-red-900/50">
              <AlertCircle size={18} className="mr-2 flex-shrink-0" />
              <span>{loginError}</span>
            </div>
          )}

          <form onSubmit={handleLogin}>
            <div className="mb-5">
              <label htmlFor="email" className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">Email Address</label>
              <input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 focus:border-indigo-500 dark:focus:border-indigo-400 focus:ring-2 focus:ring-indigo-200 dark:focus:ring-indigo-900 outline-none transition-all text-slate-800 dark:text-slate-100 placeholder-slate-400"
                placeholder="you@example.com"
              />
            </div>

            <div className="mb-5">
              <div className="flex justify-between items-center mb-2">
                <label htmlFor="password" className="block text-sm font-medium text-slate-700 dark:text-slate-300">Password</label>
                <button 
                  type="button"
                  onClick={handleForgotPassword}
                  className="text-sm text-indigo-600 dark:text-indigo-400 hover:underline"
                >
                  Forgot?
                </button>
              </div>
              <input
                id="password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 focus:border-indigo-500 dark:focus:border-indigo-400 focus:ring-2 focus:ring-indigo-200 dark:focus:ring-indigo-900 outline-none transition-all text-slate-800 dark:text-slate-100 placeholder-slate-400"
                placeholder="••••••••"
              />
            </div>

            <div className="flex items-center mb-6">
              <input
                id="remember"
                type="checkbox"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
                className="w-4 h-4 text-indigo-600 bg-white border-slate-300 rounded focus:ring-indigo-500 dark:focus:ring-indigo-600 dark:ring-offset-slate-800 focus:ring-2 dark:bg-slate-700 dark:border-slate-600"
              />
              <label htmlFor="remember" className="ml-2 text-sm text-slate-700 dark:text-slate-300">Remember me</label>
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="w-full bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700 disabled:bg-slate-300 dark:disabled:bg-slate-700 text-white font-semibold py-3 px-4 rounded-xl shadow-md transition-all duration-200 flex items-center justify-center"
            >
              {isLoading ? (
                <>
                  <Loader2 className="animate-spin mr-2" size={20} />
                  Signing in...
                </>
              ) : (
                'Sign In'
              )}
            </button>
          </form>

          <div className="mt-6 text-center">
            <p className="text-slate-600 dark:text-slate-400 text-sm">
              Don't have an account?{' '}
              <button 
                onClick={handleSignUp}
                className="text-indigo-600 dark:text-indigo-400 font-medium hover:underline"
              >
                Sign up
              </button>
            </p>
          </div>
          
          <div className="mt-8 pt-6 border-t border-slate-100 dark:border-slate-700 text-center">
            <div className="flex items-center justify-center space-x-4 text-slate-400 dark:text-slate-500 text-xs">
              <span className="flex items-center"><Shield size={12} className="mr-1" /> Secure</span>
              <span className="flex items-center"><Heart size={12} className="mr-1" /> Private</span>
              <span className="flex items-center"><Sparkles size={12} className="mr-1" /> AI Powered</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );

  const renderMoodSelector = () => (
    <div className="max-w-xl mx-auto px-6 py-12 animate-fade-in flex flex-col items-center text-center">
      <div className="mb-8">
        <div className="flex items-center justify-center space-x-2 text-orange-500 dark:text-orange-400 mb-4 bg-orange-50 dark:bg-orange-900/20 px-4 py-2 rounded-full">
          <Flame size={24} fill="currentColor" />
          <span className="text-lg font-bold">{currentStreak} Day Streak!</span>
        </div>
        <h2 className="text-4xl font-bold text-slate-800 dark:text-white mb-3">How's your day?</h2>
        <p className="text-slate-500 dark:text-slate-400 text-lg">Select a mood to begin your entry.</p>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 w-full">
        {moodOptions.map((option) => (
          <button
            key={option.label}
            onClick={() => handleMoodSelection(option.label)}
            className={`group p-6 rounded-2xl border-2 transition-all transform hover:scale-105 ${option.color} bg-opacity-10 hover:bg-opacity-30 border-opacity-20 hover:border-opacity-50`}
          >
            <span className="text-4xl mb-2 block group-hover:scale-110 transition-transform duration-200">{option.emoji}</span>
            <span className="font-semibold">{option.label}</span>
          </button>
        ))}
      </div>

      <button
        onClick={() => setCreationStep('RECORD')}
        className="mt-12 text-slate-400 dark:text-slate-500 hover:text-slate-600 dark:hover:text-slate-300 font-medium flex items-center text-sm"
      >
        Skip for now <ArrowRight size={16} className="ml-1" />
      </button>
    </div>
  );

  const renderRecorder = () => {
    const moodStyle = getMoodStyle(selectedMood);

    return (
      <div className="max-w-3xl mx-auto px-6 py-8 animate-fade-in">
        <div className="flex items-center justify-between mb-8">
          <button onClick={() => setCreationStep('MOOD')} className="text-slate-500 hover:text-indigo-600 flex items-center text-sm font-medium">
            <ChevronLeft size={16} className="mr-1" /> Back to Mood
          </button>
          <div className="flex items-center space-x-2 text-sm font-medium text-slate-500 dark:text-slate-400 bg-slate-100 dark:bg-slate-800 px-3 py-1 rounded-full">
            <CalendarIcon size={14} />
            <span>{new Date().toLocaleDateString()}</span>
          </div>
        </div>

        <div className="text-center mb-6">
          <h2 className="text-3xl font-bold text-slate-800 dark:text-white mb-2">Record Entry</h2>
          {selectedMood && moodStyle && (
            <p className={`${moodStyle.textColor} font-medium flex items-center justify-center`}>
              Feeling {selectedMood}
              <span className="ml-2">{moodStyle.emoji}</span>
            </p>
          )}
        </div>

        <div className="mb-6 max-w-xl mx-auto">
          <h3 className="text-sm font-semibold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-3 text-center">Templates</h3>
          <div className="flex flex-wrap justify-center gap-2 mb-6">
            {TEMPLATES.map(template => (
              <button
                key={template.id}
                onClick={() => setCurrentText(template.prompt)}
                className="flex items-center space-x-2 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:border-indigo-400 dark:hover:border-indigo-500 text-slate-600 dark:text-slate-300 px-3 py-2 rounded-full text-sm transition-all hover:-translate-y-0.5 shadow-sm"
              >
                {template.icon === 'Heart' && <Heart size={14} className="text-pink-500" />}
                {template.icon === 'Zap' && <Zap size={14} className="text-yellow-500" />}
                {template.icon === 'Coffee' && <Coffee size={14} className="text-amber-700" />}
                {template.icon === 'Lightbulb' && <Lightbulb size={14} className="text-blue-500" />}
                <span>{template.label}</span>
              </button>
            ))}
          </div>

          <label htmlFor="title" className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">Title (Optional)</label>
          <input
            type="text"
            id="title"
            value={entryTitle}
            onChange={(e) => setEntryTitle(e.target.value)}
            placeholder="E.g., Project Reflection, Daily Standup..."
            className="w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 focus:border-indigo-500 dark:focus:border-indigo-400 focus:ring-2 focus:ring-indigo-200 dark:focus:ring-indigo-900 outline-none transition-all text-slate-800 dark:text-slate-100 placeholder-slate-400 mb-4"
          />

          <label htmlFor="people" className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">People (comma separated)</label>
          <div className="relative mb-4">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <Smile size={18} className="text-slate-400" />
            </div>
            <input
              type="text"
              id="people"
              value={peopleText}
              onChange={(e) => setPeopleText(e.target.value)}
              placeholder="John, Sarah, Team..."
              className="w-full pl-10 pr-4 py-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 focus:border-indigo-500 dark:focus:border-indigo-400 focus:ring-2 focus:ring-indigo-200 dark:focus:ring-indigo-900 outline-none transition-all text-slate-800 dark:text-slate-100 placeholder-slate-400"
            />
          </div>

          <label htmlFor="location" className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">Location</label>
          <div className="relative">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <MapPin size={18} className="text-slate-400" />
            </div>
            <input
              type="text"
              id="location"
              value={locationText}
              onChange={(e) => setLocationText(e.target.value)}
              placeholder="Home, Office, Park..."
              className="w-full pl-10 pr-24 py-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 focus:border-indigo-500 dark:focus:border-indigo-400 focus:ring-2 focus:ring-indigo-200 dark:focus:ring-indigo-900 outline-none transition-all text-slate-800 dark:text-slate-100 placeholder-slate-400"
            />
            <button
              onClick={requestCurrentLocation}
              className="absolute inset-y-0 right-0 px-3 flex items-center text-sm font-medium text-indigo-600 dark:text-indigo-400 hover:text-indigo-800 dark:hover:text-indigo-300"
            >
              Get Current
            </button>
          </div>
        </div>

        <VoiceRecorder
          onTranscriptUpdate={setCurrentText}
          initialText={currentText}
        />

        <div className="flex justify-center mt-8">
          <button
            onClick={handleSaveEntry}
            disabled={!currentText.trim() || isProcessing}
            className="group relative flex items-center space-x-3 bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-300 dark:disabled:bg-slate-700 text-white px-8 py-4 rounded-full font-semibold text-lg shadow-lg shadow-indigo-200 dark:shadow-indigo-900/50 transition-all hover:scale-105 disabled:scale-100 disabled:shadow-none"
          >
            {isProcessing ? (
              <>
                <Loader2 className="animate-spin" size={24} />
                <span>Processing...</span>
              </>
            ) : (
              <>
                <Sparkles size={24} className="group-hover:text-yellow-300 transition-colors" />
                <span>Save & Analyze</span>
              </>
            )}
          </button>
        </div>
      </div>
    );
  };

  const renderCreate = () => {
    if (creationStep === 'MOOD') return renderMoodSelector();
    return renderRecorder();
  };

  const renderList = () => {
    const visibleEntries = entries.filter(e => {
      if (e.isHidden) return false;
      if (showFavoritesOnly && !e.isFavorite) return false;
      return true;
    });

    return (
      <div className="max-w-4xl mx-auto px-6 py-8">
        {memoryEntry && !showFavoritesOnly && (
          <div className="mb-8 bg-gradient-to-r from-pink-50 to-purple-50 dark:from-slate-800 dark:to-slate-800 border border-pink-100 dark:border-pink-900/30 rounded-xl p-1 shadow-sm relative overflow-hidden animate-slide-in-top">
            <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-pink-400 to-purple-500"></div>
            <div className="p-4 sm:flex items-center justify-between relative z-10">
              <div className="flex items-start space-x-4">
                <div className="bg-white dark:bg-slate-700 p-3 rounded-full shadow-sm text-pink-500 dark:text-pink-400 hidden sm:block">
                  <Sparkles size={20} />
                </div>
                <div>
                  <p className="text-xs font-bold text-pink-500 dark:text-pink-400 uppercase tracking-wider mb-1">Enjoy Memories</p>
                  <h3 className="text-lg font-bold text-slate-800 dark:text-white">Rediscover this moment</h3>
                  <p className="text-slate-600 dark:text-slate-300 text-sm line-clamp-1 mt-1">
                    {memoryEntry.analysis?.title || "Untitled Memory"} • {new Date(memoryEntry.createdAt).toLocaleDateString()}
                  </p>
                </div>
              </div>
              <div className="mt-4 sm:mt-0 flex space-x-2">
                <button
                  onClick={() => { setSelectedEntry(memoryEntry); setView(ViewState.VIEW); }}
                  className="px-4 py-2 bg-white dark:bg-slate-700 text-slate-700 dark:text-white text-sm font-medium rounded-lg hover:shadow-md transition-all"
                >
                  View Memory
                </button>
                <button
                  onClick={() => setMemoryEntry(null)}
                  className="p-2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                >
                  <span className="sr-only">Dismiss</span>
                  <X size={20} />
                </button>
              </div>
            </div>
          </div>
        )}

        <div className="flex flex-col sm:flex-row justify-between items-end mb-8 gap-4">
          <div>
            <h2 className="text-2xl font-bold text-slate-800 dark:text-white">Your Journal</h2>
            <p className="text-slate-500 dark:text-slate-400 text-sm mt-1">{visibleEntries.length} entries</p>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={() => setShowFavoritesOnly(!showFavoritesOnly)}
              className={`flex items-center space-x-2 px-3 py-2 rounded-lg text-sm font-medium transition-colors border ${showFavoritesOnly
                ? 'bg-yellow-50 border-yellow-200 text-yellow-700 dark:bg-yellow-900/20 dark:border-yellow-900 dark:text-yellow-500'
                : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700'
                }`}
            >
              {showFavoritesOnly ? <Star size={16} fill="currentColor" /> : <Filter size={16} />}
              <span>{showFavoritesOnly ? 'Favorites' : 'Filter'}</span>
            </button>

            <button
              onClick={startNewEntry}
              className="bg-indigo-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-indigo-700 transition-colors flex items-center shadow-md shadow-indigo-200 dark:shadow-none border border-transparent"
            >
              <Plus size={16} className="mr-1" /> New Entry
            </button>
          </div>
        </div>

        {visibleEntries.length === 0 ? (
          <div className="text-center py-20 bg-white dark:bg-slate-800 rounded-2xl border border-dashed border-slate-300 dark:border-slate-700">
            <div className="bg-indigo-50 dark:bg-indigo-900/30 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4 text-indigo-500 dark:text-indigo-400">
              <Mic size={32} />
            </div>
            <h3 className="text-lg font-medium text-slate-900 dark:text-white">
              {showFavoritesOnly ? 'No favorite entries found' : 'No entries yet'}
            </h3>
            <p className="text-slate-500 dark:text-slate-400 mb-6">
              {showFavoritesOnly ? 'Star an entry to see it here.' : 'Start your first voice journal today.'}
            </p>
            {!showFavoritesOnly && (
              <button
                onClick={startNewEntry}
                className="text-indigo-600 dark:text-indigo-400 font-medium hover:underline"
              >
                Start recording &rarr;
              </button>
            )}
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-2">
            {visibleEntries.map(entry => {
              const moodStyle = getMoodStyle(entry.analysis?.mood);
              return (
                <div
                  key={entry.id}
                  className="bg-white dark:bg-slate-800 p-5 rounded-xl border border-slate-200 dark:border-slate-700 hover:border-indigo-300 dark:hover:border-indigo-500 hover:shadow-md transition-all cursor-pointer group flex flex-col h-full relative"
                  onClick={() => { setSelectedEntry(entry); setView(ViewState.VIEW); }}
                >
                  <div className="flex justify-between items-start mb-3">
                    <span className="text-xs font-medium text-slate-400 dark:text-slate-500 uppercase tracking-wider flex items-center">
                      <CalendarIcon size={12} className="mr-1" />
                      {new Date(entry.createdAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          toggleFavorite(entry.id);
                        }}
                        className={`p-1 rounded-full transition-colors ${entry.isFavorite ? 'text-yellow-400 hover:text-yellow-500' : 'text-slate-300 hover:text-yellow-400'}`}
                      >
                        <Star size={16} fill={entry.isFavorite ? "currentColor" : "none"} />
                      </button>
                      <span className={`text-xs px-2 py-1 rounded-full font-medium ${moodStyle ? moodStyle.calendarColor + ' ' + moodStyle.textColor : 'bg-slate-100 text-slate-600'}`}>
                        {entry.analysis?.mood || 'New'}
                      </span>
                    </div>
                  </div>

                  <h3 className="text-lg font-bold text-slate-800 dark:text-slate-100 mb-2 line-clamp-1 group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors">
                    {entry.analysis?.title || "Untitled Entry"}
                  </h3>

                  <p className="text-slate-600 dark:text-slate-300 text-sm line-clamp-3 mb-4 flex-grow">
                    {entry.analysis?.refinedContent || entry.rawContent}
                  </p>

                  <div className="flex flex-wrap gap-2 mt-auto">
                    {entry.reaction && (
                      <span className="text-xs bg-slate-100 dark:bg-slate-700 px-2 py-1 rounded-full">{entry.reaction}</span>
                    )}
                    {entry.analysis?.tags.slice(0, 3).map(tag => (
                      <span key={tag} className="text-xs text-slate-500 dark:text-slate-400 bg-slate-100 dark:bg-slate-700 px-2 py-1 rounded-md">
                        #{tag}
                      </span>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    );
  };

  const renderEntryDetail = () => {
    if (!selectedEntry) return null;
    const { analysis, rawContent, createdAt } = selectedEntry;
    const moodStyle = getMoodStyle(analysis?.mood);

    return (
      <div className="max-w-3xl mx-auto px-6 py-8 animate-fade-in">
        <button
          onClick={() => setView(ViewState.LIST)}
          className="flex items-center text-slate-500 dark:text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-400 mb-6 transition-colors"
        >
          <ChevronLeft size={20} className="mr-1" /> Back to list
        </button>

        <article className="bg-white dark:bg-slate-800 rounded-2xl shadow-sm border border-slate-200 dark:border-slate-700 overflow-hidden transition-colors duration-300">
          {/* Header Banner */}
          <div className="bg-gradient-to-r from-indigo-50 to-blue-50 dark:from-indigo-900/30 dark:to-blue-900/30 p-8 border-b border-indigo-100 dark:border-slate-700">
            <div className="flex justify-between items-start">
              <div>
                <div className="flex items-center space-x-3 mb-3">
                  <span className="text-sm font-medium text-slate-500 dark:text-slate-400 flex items-center">
                    <CalendarIcon size={14} className="mr-1" />
                    {new Date(createdAt).toLocaleString()}
                  </span>
                  {analysis?.mood && (
                    <span className={`px-3 py-0.5 rounded-full text-sm font-semibold shadow-sm border flex items-center ${moodStyle ? `bg-white dark:bg-slate-800 ${moodStyle.textColor} border-slate-200 dark:border-slate-600` : 'text-indigo-600'}`}>
                      {moodStyle && <span className="mr-1">{moodStyle.emoji}</span>}
                      {analysis.mood}
                    </span>
                  )}
                </div>
                <h1 className="text-3xl font-bold text-slate-900 dark:text-white mb-2">
                  {analysis?.title || "Untitled Entry"}
                </h1>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => toggleFavorite(selectedEntry.id)}
                  className={`p-2 rounded-full transition-all bg-white dark:bg-slate-700 shadow-sm ${selectedEntry.isFavorite ? 'text-yellow-400' : 'text-slate-400 hover:text-yellow-400'}`}
                  title={selectedEntry.isFavorite ? "Unmark favorite" : "Mark as favorite"}
                >
                  <Star size={20} fill={selectedEntry.isFavorite ? "currentColor" : "none"} />
                </button>
                <button
                  onClick={() => toggleArchive(selectedEntry.id)}
                  className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 p-2 rounded-full bg-white dark:bg-slate-700 shadow-sm transition-all"
                  title="Archive entry"
                >
                  <Archive size={20} />
                </button>
              </div>
            </div>
          </div>

          <div className="p-8">
            <div className="mb-6">
              <h3 className="text-sm font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-3 flex items-center">
                <Sparkles size={14} className="mr-2 text-indigo-500 dark:text-indigo-400" />
                Refined & Polished
              </h3>
              <div className="prose prose-slate dark:prose-invert max-w-none text-slate-800 dark:text-slate-200 leading-relaxed text-lg">
                {analysis?.refinedContent}
              </div>
            </div>

            {/* Reaction Bar below Content */}
            <div className="flex items-center gap-3 mb-8 py-4 border-t border-b border-slate-100 dark:border-slate-700/50">
              <span className="text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider">
                Quick React
              </span>
              <div className="flex items-center gap-2">
                {REACTION_OPTIONS.map((option) => (
                  <button
                    key={option.label}
                    onClick={() => toggleReaction(selectedEntry.id, option.emoji)}
                    className={`
                     relative group w-9 h-9 flex items-center justify-center rounded-full text-lg transition-all duration-200
                     ${selectedEntry.reaction === option.emoji
                        ? 'bg-indigo-100 dark:bg-indigo-900/50 scale-110 shadow-sm border border-indigo-200 dark:border-indigo-500/30'
                        : 'hover:bg-slate-100 dark:hover:bg-slate-700 hover:scale-110 opacity-60 hover:opacity-100 grayscale hover:grayscale-0'}
                   `}
                    title={option.label}
                  >
                    <span className={selectedEntry.reaction === option.emoji ? '' : 'grayscale'}>
                      {option.emoji}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            {analysis?.actionItems && analysis.actionItems.length > 0 && (
              <div className="mb-8 bg-yellow-50 dark:bg-yellow-900/20 p-6 rounded-xl border border-yellow-100 dark:border-yellow-900/30">
                <h3 className="text-sm font-bold text-yellow-700 dark:text-yellow-500 uppercase tracking-wider mb-3 flex items-center">
                  <CheckCircle2 size={16} className="mr-2" />
                  Suggested Actions
                </h3>
                <ul className="space-y-2">
                  {analysis.actionItems.map((item, i) => (
                    <li key={i} className="flex items-start text-slate-700 dark:text-slate-300">
                      <span className="inline-block w-1.5 h-1.5 rounded-full bg-yellow-400 mt-2 mr-3 flex-shrink-0"></span>
                      {item}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-6 border-t border-slate-100 dark:border-slate-700">
              <div>
                <h4 className="text-xs font-bold text-slate-400 dark:text-slate-500 uppercase mb-2 flex items-center">
                  <Tag size={12} className="mr-1" /> Themes
                </h4>
                <div className="flex flex-wrap gap-2">
                  {analysis?.tags.map(tag => (
                    <span key={tag} className="bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300 px-3 py-1 rounded-lg text-sm font-medium">
                      {tag}
                    </span>
                  ))}
                </div>
              </div>
              <div>
                <h4 className="text-xs font-bold text-slate-400 dark:text-slate-500 uppercase mb-2">Original Transcript</h4>
                <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed bg-slate-50 dark:bg-slate-900 p-3 rounded-lg">
                  {rawContent}
                </p>
              </div>
            </div>
          </div>
        </article>
      </div>
    );
  };

  const renderStats = () => (
    <div className="max-w-4xl mx-auto px-6 py-8 animate-fade-in">
      <h2 className="text-2xl font-bold text-slate-800 dark:text-white mb-6">Insights & Mood</h2>
      <div className="grid gap-6">
        <StatsChart data={chartData} isDark={isDarkMode} />

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-white dark:bg-slate-800 p-6 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm">
            <h3 className="text-slate-500 dark:text-slate-400 text-sm font-medium mb-1">Current Streak</h3>
            <p className="text-3xl font-bold text-slate-800 dark:text-white flex items-center">
              {currentStreak} <Flame size={24} className="text-orange-500 ml-2" fill="currentColor" />
            </p>
          </div>
          <div className="bg-white dark:bg-slate-800 p-6 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm">
            <h3 className="text-slate-500 dark:text-slate-400 text-sm font-medium mb-1">Avg. Sentiment</h3>
            <p className="text-3xl font-bold text-indigo-600 dark:text-indigo-400">
              {entries.filter(e => !e.isHidden).length > 0
                ? Math.round(entries.filter(e => !e.isHidden).reduce((acc, curr) => acc + (curr.analysis?.sentimentScore || 50), 0) / entries.filter(e => !e.isHidden).length)
                : '-'}
            </p>
          </div>
          <div className="bg-white dark:bg-slate-800 p-6 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm">
            <h3 className="text-slate-500 dark:text-slate-400 text-sm font-medium mb-1">Most Common Mood</h3>
            <p className="text-3xl font-bold text-purple-600 dark:text-purple-400 capitalize">
              {entries.filter(e => !e.isHidden).length > 0 ? (() => {
                const moods = entries.filter(e => !e.isHidden).map(e => e.analysis?.mood || 'Neutral');
                return moods.sort((a, b) =>
                  moods.filter(v => v === a).length - moods.filter(v => v === b).length
                ).pop();
              })() : '-'}
            </p>
          </div>
        </div>
      </div>
    </div>
  );

  const renderCalendar = () => (
    <div className="max-w-4xl mx-auto px-6 py-8 animate-fade-in">
      <div className="mb-6">
        <h2 className="text-2xl font-bold text-slate-800 dark:text-white">Mood Calendar</h2>
        <p className="text-slate-500 dark:text-slate-400">Visualize your emotional journey over time.</p>
      </div>
      <MoodCalendar
        entries={entries.filter(e => !e.isHidden)}
        onDateClick={handleDateClick}
        moodOptions={moodOptions}
      />
    </div>
  );

  const renderSettings = () => {
    const hiddenEntries = entries.filter(e => e.isHidden);

    return (
      <div className="max-w-6xl mx-auto px-6 py-8 animate-fade-in pb-20">
        <div className="flex flex-col md:flex-row md:justify-between md:items-center mb-8 gap-4">
          <div>
            <h2 className="text-3xl font-bold text-slate-800 dark:text-white">Settings</h2>
            <p className="text-slate-500 dark:text-slate-400 mt-1">Customize your journaling experience</p>
          </div>
          <div className="bg-gradient-to-r from-indigo-500 to-purple-500 text-white px-5 py-3 rounded-xl flex items-center shadow-lg">
            <Settings size={24} className="mr-2" />
            <div>
              <div className="font-bold">Speak2Journal</div>
              <div className="text-xs opacity-80">Version 1.6</div>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Left Column - Appearance & Recording */}
          <div className="lg:col-span-2 space-y-8">
            {/* Appearance Section */}
            <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-lg overflow-hidden">
              <div className="p-6 border-b border-slate-100 dark:border-slate-700 bg-gradient-to-r from-indigo-50/50 to-purple-50/50 dark:from-slate-700/50 dark:to-slate-800/50">
                <h3 className="text-xl font-bold text-slate-800 dark:text-white mb-2 flex items-center">
                  <Palette size={24} className="mr-3 text-indigo-500" /> Appearance & Theme
                </h3>
                <p className="text-slate-500 dark:text-slate-400 text-sm">Customize the look and feel of your journal</p>
              </div>
              
              <div className="p-6">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
                  <button
                    onClick={() => handleThemeChange('light')}
                    className={`flex flex-col items-center justify-center p-6 rounded-2xl border-2 transition-all duration-300 transform hover:scale-105 ${themePreference === 'light' ? 'border-indigo-500 bg-indigo-50 dark:bg-indigo-900/20 shadow-md' : 'border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600'}`}
                  >
                    <div className="bg-white dark:bg-slate-800 p-3 rounded-full mb-3 shadow">
                      <Sun size={28} className={` ${themePreference === 'light' ? 'text-indigo-600 dark:text-indigo-400' : 'text-slate-400'}`} />
                    </div>
                    <span className={`text-lg font-semibold ${themePreference === 'light' ? 'text-indigo-700 dark:text-indigo-300' : 'text-slate-700 dark:text-slate-300'}`}>Light</span>
                    {themePreference === 'light' && <CheckCircle2 size={20} className="text-indigo-500 mt-2" />}
                  </button>

                  <button
                    onClick={() => handleThemeChange('dark')}
                    className={`flex flex-col items-center justify-center p-6 rounded-2xl border-2 transition-all duration-300 transform hover:scale-105 ${themePreference === 'dark' ? 'border-indigo-500 bg-indigo-50 dark:bg-indigo-900/20 shadow-md' : 'border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600'}`}
                  >
                    <div className="bg-slate-800 p-3 rounded-full mb-3 shadow">
                      <Moon size={28} className={` ${themePreference === 'dark' ? 'text-indigo-400' : 'text-slate-400'}`} />
                    </div>
                    <span className={`text-lg font-semibold ${themePreference === 'dark' ? 'text-indigo-700 dark:text-indigo-300' : 'text-slate-700 dark:text-slate-300'}`}>Dark</span>
                    {themePreference === 'dark' && <CheckCircle2 size={20} className="text-indigo-500 mt-2" />}
                  </button>

                  <button
                    onClick={() => handleThemeChange('system')}
                    className={`flex flex-col items-center justify-center p-6 rounded-2xl border-2 transition-all duration-300 transform hover:scale-105 ${themePreference === 'system' ? 'border-indigo-500 bg-indigo-50 dark:bg-indigo-900/20 shadow-md' : 'border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600'}`}
                  >
                    <div className="bg-gradient-to-r from-slate-200 to-slate-300 dark:from-slate-700 dark:to-slate-800 p-3 rounded-full mb-3 shadow">
                      <Monitor size={28} className={` ${themePreference === 'system' ? 'text-indigo-600 dark:text-indigo-400' : 'text-slate-400'}`} />
                    </div>
                    <span className={`text-lg font-semibold ${themePreference === 'system' ? 'text-indigo-700 dark:text-indigo-300' : 'text-slate-700 dark:text-slate-300'}`}>System</span>
                    {themePreference === 'system' && <CheckCircle2 size={20} className="text-indigo-500 mt-2" />}
                  </button>
                </div>

                <div className="space-y-4">
                  <div className="flex items-center justify-between p-4 bg-slate-50 dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-700">
                    <div>
                      <h4 className="font-semibold text-slate-800 dark:text-slate-200">Font Size</h4>
                      <p className="text-sm text-slate-500 dark:text-slate-400">Adjust text size for better readability</p>
                    </div>
                    <select 
                      value={fontSize}
                      onChange={(e) => setFontSize(e.target.value as 'small' | 'medium' | 'large')}
                      className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-4 py-2 text-base font-medium shadow-sm focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                    >
                      <option value="small">Small</option>
                      <option value="medium">Medium</option>
                      <option value="large">Large</option>
                    </select>
                  </div>
                </div>
              </div>
            </div>

            {/* Recording Settings */}
            <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-lg overflow-hidden">
              <div className="p-6 border-b border-slate-100 dark:border-slate-700 bg-gradient-to-r from-indigo-50/50 to-purple-50/50 dark:from-slate-700/50 dark:to-slate-800/50">
                <h3 className="text-xl font-bold text-slate-800 dark:text-white mb-2 flex items-center">
                  <Mic size={24} className="mr-3 text-indigo-500" /> Recording Preferences
                </h3>
                <p className="text-slate-500 dark:text-slate-400 text-sm">Configure your voice recording experience</p>
              </div>
              
              <div className="p-6">
                <div className="space-y-4">
                  <div className="flex items-center justify-between p-4 bg-slate-50 dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-700">
                    <div>
                      <h4 className="font-semibold text-slate-800 dark:text-slate-200">Auto-save Entries</h4>
                      <p className="text-sm text-slate-500 dark:text-slate-400">Automatically save entries after recording</p>
                    </div>
                    <button 
                      onClick={() => setAutoSave(!autoSave)}
                      className={`relative inline-flex h-7 w-12 items-center rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-indigo-500 ${autoSave ? 'bg-indigo-600' : 'bg-slate-300 dark:bg-slate-600'}`}
                    >
                      <span className={`inline-block h-5 w-5 transform rounded-full bg-white transition-transform ${autoSave ? 'translate-x-6' : 'translate-x-1'}`} />
                    </button>
                  </div>
                  
                  <div className="flex items-center justify-between p-4 bg-slate-50 dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-700">
                    <div>
                      <h4 className="font-semibold text-slate-800 dark:text-slate-200">Voice Feedback</h4>
                      <p className="text-sm text-slate-500 dark:text-slate-400">Play sound when recording starts/stops</p>
                    </div>
                    <button 
                      onClick={() => setVoiceFeedback(!voiceFeedback)}
                      className={`relative inline-flex h-7 w-12 items-center rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-indigo-500 ${voiceFeedback ? 'bg-indigo-600' : 'bg-slate-300 dark:bg-slate-600'}`}
                    >
                      <span className={`inline-block h-5 w-5 transform rounded-full bg-white transition-transform ${voiceFeedback ? 'translate-x-6' : 'translate-x-1'}`} />
                    </button>
                  </div>
                  
                  <div className="flex items-center justify-between p-4 bg-slate-50 dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-700">
                    <div>
                      <h4 className="font-semibold text-slate-800 dark:text-slate-200">Word Count Goal</h4>
                      <p className="text-sm text-slate-500 dark:text-slate-400">Target words per entry</p>
                    </div>
                    <div className="flex items-center">
                      <input 
                        type="range" 
                        min="50" 
                        max="1000" 
                        step="50"
                        value={wordCountGoal}
                        onChange={(e) => setWordCountGoal(parseInt(e.target.value) || 200)}
                        className="w-32 mr-3"
                      />
                      <span className="bg-indigo-100 dark:bg-indigo-900/30 text-indigo-700 dark:text-indigo-300 px-3 py-1 rounded-lg font-medium min-w-[60px] text-center">
                        {wordCountGoal}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
            
            {/* Export Section */}
            <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-lg overflow-hidden">
              <div className="p-6 border-b border-slate-100 dark:border-slate-700 bg-gradient-to-r from-indigo-50/50 to-purple-50/50 dark:from-slate-700/50 dark:to-slate-800/50">
                <h3 className="text-xl font-bold text-slate-800 dark:text-white mb-2 flex items-center">
                  <Download size={24} className="mr-3 text-indigo-500" /> Data Export
                </h3>
                <p className="text-slate-500 dark:text-slate-400 text-sm">Download your entire journal history</p>
              </div>
              
              <div className="p-6">
                <p className="text-slate-600 dark:text-slate-300 mb-5 text-sm">
                  Keep your memories safe offline. Export your journal entries to CSV or plain text formats.
                </p>
                
                <div className="flex flex-col sm:flex-row gap-4">
                  <button
                    onClick={exportToCSV}
                    className="flex items-center justify-center space-x-2 bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 dark:hover:bg-slate-600 text-slate-700 dark:text-slate-200 px-5 py-3 rounded-xl transition-colors font-medium shadow-sm flex-1"
                  >
                    <Table size={20} />
                    <span>Export as CSV</span>
                  </button>
                  
                  <button
                    onClick={exportToTXT}
                    className="flex items-center justify-center space-x-2 bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 dark:hover:bg-slate-600 text-slate-700 dark:text-slate-200 px-5 py-3 rounded-xl transition-colors font-medium shadow-sm flex-1"
                  >
                    <FileText size={20} />
                    <span>Export as Text File</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
          
          {/* Right Column - Location, Templates & Notifications */}
          <div className="space-y-8">
            {/* Location & Templates */}
            <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-lg overflow-hidden">
              <div className="p-6 border-b border-slate-100 dark:border-slate-700 bg-gradient-to-r from-indigo-50/50 to-purple-50/50 dark:from-slate-700/50 dark:to-slate-800/50">
                <h3 className="text-xl font-bold text-slate-800 dark:text-white mb-2 flex items-center">
                  <MapPin size={24} className="mr-3 text-indigo-500" /> Location & Templates
                </h3>
                <p className="text-slate-500 dark:text-slate-400 text-sm">Enhance your journaling with location and templates</p>
              </div>
              
              <div className="p-6">
                <div className="space-y-4">
                  <div className="flex items-center justify-between p-4 bg-slate-50 dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-700">
                    <div>
                      <h4 className="font-semibold text-slate-800 dark:text-slate-200">Auto-fetch Location</h4>
                      <p className="text-sm text-slate-500 dark:text-slate-400">Automatically detect your location</p>
                    </div>
                    <button 
                      onClick={() => setAutoLocation(!autoLocation)}
                      className={`relative inline-flex h-7 w-12 items-center rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-indigo-500 ${autoLocation ? 'bg-indigo-600' : 'bg-slate-300 dark:bg-slate-600'}`}
                    >
                      <span className={`inline-block h-5 w-5 transform rounded-full bg-white transition-transform ${autoLocation ? 'translate-x-6' : 'translate-x-1'}`} />
                    </button>
                  </div>
                  
                  <div className="flex items-center justify-between p-4 bg-slate-50 dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-700">
                    <div>
                      <h4 className="font-semibold text-slate-800 dark:text-slate-200">Quick Templates</h4>
                      <p className="text-sm text-slate-500 dark:text-slate-400">Enable journaling templates</p>
                    </div>
                    <button 
                      onClick={() => setEnableTemplates(!enableTemplates)}
                      className={`relative inline-flex h-7 w-12 items-center rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-indigo-500 ${enableTemplates ? 'bg-indigo-600' : 'bg-slate-300 dark:bg-slate-600'}`}
                    >
                      <span className={`inline-block h-5 w-5 transform rounded-full bg-white transition-transform ${enableTemplates ? 'translate-x-6' : 'translate-x-1'}`} />
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* Notifications */}
            <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-lg overflow-hidden">
              <div className="p-6 border-b border-slate-100 dark:border-slate-700 bg-gradient-to-r from-indigo-50/50 to-purple-50/50 dark:from-slate-700/50 dark:to-slate-800/50">
                <h3 className="text-xl font-bold text-slate-800 dark:text-white mb-2 flex items-center">
                  <Bell size={24} className="mr-3 text-indigo-500" /> Notifications
                </h3>
                <p className="text-slate-500 dark:text-slate-400 text-sm">Stay engaged with timely reminders</p>
              </div>
              
              <div className="p-6">
                <div className="space-y-4">
                  <div className="flex items-center justify-between p-4 bg-slate-50 dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-700">
                    <div>
                      <h4 className="font-semibold text-slate-800 dark:text-slate-200">Daily Reminder</h4>
                      <p className="text-sm text-slate-500 dark:text-slate-400">Get reminded to journal daily</p>
                    </div>
                    <button 
                      onClick={() => setDailyReminder(!dailyReminder)}
                      className={`relative inline-flex h-7 w-12 items-center rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-indigo-500 ${dailyReminder ? 'bg-indigo-600' : 'bg-slate-300 dark:bg-slate-600'}`}
                    >
                      <span className={`inline-block h-5 w-5 transform rounded-full bg-white transition-transform ${dailyReminder ? 'translate-x-6' : 'translate-x-1'}`} />
                    </button>
                  </div>
                  
                  {dailyReminder && (
                    <div className="flex items-center justify-between p-4 bg-slate-50 dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-700 ml-4">
                      <div>
                        <h4 className="font-semibold text-slate-800 dark:text-slate-200">Reminder Time</h4>
                        <p className="text-sm text-slate-500 dark:text-slate-400">When to remind you</p>
                      </div>
                      <input 
                        type="time" 
                        value={reminderTime}
                        onChange={(e) => setReminderTime(e.target.value)}
                        className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-2 text-base font-medium shadow-sm focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                      />
                    </div>
                  )}
                  
                  <div className="flex items-center justify-between p-4 bg-slate-50 dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-700">
                    <div>
                      <h4 className="font-semibold text-slate-800 dark:text-slate-200">Enable Notifications</h4>
                      <p className="text-sm text-slate-500 dark:text-slate-400">Allow app notifications</p>
                    </div>
                    <button 
                      onClick={() => setNotificationsEnabled(!notificationsEnabled)}
                      className={`relative inline-flex h-7 w-12 items-center rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-indigo-500 ${notificationsEnabled ? 'bg-indigo-600' : 'bg-slate-300 dark:bg-slate-600'}`}
                    >
                      <span className={`inline-block h-5 w-5 transform rounded-full bg-white transition-transform ${notificationsEnabled ? 'translate-x-6' : 'translate-x-1'}`} />
                    </button>
                  </div>
                </div>
              </div>
            </div>
            
            {/* Hidden/Archived Items Section */}
            <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-lg overflow-hidden">
              <div className="p-6 border-b border-slate-100 dark:border-slate-700 bg-gradient-to-r from-indigo-50/50 to-purple-50/50 dark:from-slate-700/50 dark:to-slate-800/50">
                <h3 className="text-xl font-bold text-slate-800 dark:text-white mb-2 flex items-center">
                  <Archive size={24} className="mr-3 text-indigo-500" /> Archived Items
                </h3>
                <p className="text-slate-500 dark:text-slate-400 text-sm">Manage entries you have archived</p>
              </div>
              
              <div className="p-6">
                {hiddenEntries.length === 0 ? (
                  <div className="text-center py-8">
                    <Archive size={48} className="mx-auto text-slate-300 dark:text-slate-600 mb-3" />
                    <p className="text-slate-500 dark:text-slate-400">No archived entries</p>
                    <p className="text-sm text-slate-400 dark:text-slate-500 mt-1">Entries you archive will appear here</p>
                  </div>
                ) : (
                  <div className="space-y-3 max-h-60 overflow-y-auto pr-2">
                    {hiddenEntries.map(entry => (
                      <div key={entry.id} className="flex items-center justify-between bg-slate-50 dark:bg-slate-900 p-3 rounded-lg border border-slate-200 dark:border-slate-700">
                        <div className="min-w-0 mr-4">
                          <p className="font-medium text-slate-800 dark:text-slate-200 truncate text-sm">{entry.analysis?.title || "Untitled"}</p>
                          <p className="text-xs text-slate-500">{new Date(entry.createdAt).toLocaleDateString()}</p>
                        </div>
                        <div className="flex items-center space-x-2 flex-shrink-0">
                          <button
                            onClick={() => toggleArchive(entry.id)}
                            className="p-2 text-slate-500 hover:text-indigo-600 dark:hover:text-indigo-400 bg-white dark:bg-slate-800 rounded border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700"
                            title="Restore"
                          >
                            <Eye size={16} />
                          </button>
                          <button
                            onClick={() => handleDeleteEntry(entry.id)}
                            className="p-2 text-slate-500 hover:text-red-600 bg-white dark:bg-slate-800 rounded border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700"
                            title="Permanently Delete"
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Danger Zone / Sign Out */}
        <div className="mt-8 border-t border-slate-200 dark:border-slate-700 pt-8">
          <button
            onClick={handleSignOut}
            className="w-full flex items-center justify-center space-x-2 bg-red-50 dark:bg-red-900/20 hover:bg-red-100 dark:hover:bg-red-900/30 text-red-600 dark:text-red-400 px-4 py-4 rounded-xl transition-colors font-semibold"
          >
            <LogOut size={20} />
            <span>Sign Out</span>
          </button>
          <p className="text-center text-xs text-slate-400 mt-4">
            Speak2Journal v1.6
          </p>
        </div>
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-900 transition-colors duration-300 pb-12">
      {/* Hide header on landing page */}
      {view !== ViewState.LANDING && renderHeader()}

      <main className="transition-all duration-500 ease-in-out">
        {view === ViewState.LOGIN && renderLogin()}
        {view === ViewState.LANDING && renderLanding()}
        {view === ViewState.LIST && renderList()}
        {view === ViewState.CREATE && renderCreate()}
        {view === ViewState.VIEW && renderEntryDetail()}
        {view === ViewState.STATS && renderStats()}
        {view === ViewState.CALENDAR && renderCalendar()}
        {view === ViewState.SETTINGS && renderSettings()}
      </main>
    </div>
  );
};

export default App;
