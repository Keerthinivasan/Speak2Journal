import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Mic, MicOff, RotateCcw } from 'lucide-react';

interface VoiceRecorderProps {
  onTranscriptUpdate: (text: string) => void;
  initialText?: string;
}

const VoiceRecorder: React.FC<VoiceRecorderProps> = ({ onTranscriptUpdate, initialText = '' }) => {
  const [isRecording, setIsRecording] = useState(false);
  const [transcript, setTranscript] = useState(initialText);
  const [error, setError] = useState<string | null>(null);

  // Use a ref to track recording state to avoid stale closures in event listeners
  const isRecordingRef = useRef(false);

  // References for Web Speech API
  const recognitionRef = useRef<any>(null);

  // Initialize Speech Recognition
  useEffect(() => {
    // Check for Android Native Bridge first
    if (window.AndroidVoice) {
      console.log("Using Android Native Voice Bridge");

      window.onVoiceResult = (text: string, isFinal: boolean) => {
        if (isFinal) {
          setTranscript(prev => {
            const newVal = prev ? `${prev} ${text}` : text;
            onTranscriptUpdate(newVal);
            return newVal;
          });
        } else {
          // Optional: Handle partial results if you want to show them live
          // For now, we might just log them or update a temporary state
          // But since the Android side sends partials, we can update the transcript too if we want a live feel
          // However, appending partials to 'prev' repeatedly might duplicate text if not handled carefully.
          // A safer approach for partials is to have a separate 'interim' state or just wait for final.
          // The Android implementation sends 'true' for final.
        }
      };

      window.onVoiceError = (errorMsg: string) => {
        console.error("Android Voice Error:", errorMsg);
        setError(errorMsg);
        setIsRecording(false);
        isRecordingRef.current = false;
      };

      return () => {
        window.onVoiceResult = undefined;
        window.onVoiceError = undefined;
      };
    }

    // Fallback to Web Speech API
    if ('webkitSpeechRecognition' in window || 'SpeechRecognition' in window) {
      const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
      recognitionRef.current = new SpeechRecognition();
      recognitionRef.current.continuous = true;
      recognitionRef.current.interimResults = true;
      recognitionRef.current.lang = 'en-US';

      recognitionRef.current.onresult = (event: any) => {
        let interimTranscript = '';
        let finalTranscript = '';

        for (let i = event.resultIndex; i < event.results.length; ++i) {
          if (event.results[i].isFinal) {
            finalTranscript += event.results[i][0].transcript;
          } else {
            interimTranscript += event.results[i][0].transcript;
          }
        }

        // Append final results to our stored transcript
        if (finalTranscript) {
          setTranscript(prev => {
            const newVal = prev ? `${prev} ${finalTranscript}` : finalTranscript;
            onTranscriptUpdate(newVal);
            return newVal;
          });
        }
      };

      recognitionRef.current.onerror = (event: any) => {
        // Ignore 'no-speech' errors as they are common when pausing
        // This keeps the recording session logic active
        if (event.error === 'no-speech') {
          return;
        }

        console.error("Speech recognition error", event.error);

        if (event.error === 'not-allowed') {
          setError("Microphone access denied. Please enable permissions.");
        } else if (event.error === 'network') {
          setError("Network error. Please check your connection.");
        } else {
          setError(`Error: ${event.error}`);
        }

        setIsRecording(false);
        isRecordingRef.current = false;
      };

      recognitionRef.current.onend = () => {
        // If we are still supposed to be recording (according to our ref), restart the service
        if (isRecordingRef.current) {
          try {
            recognitionRef.current.start();
          } catch (e) {
            console.error("Failed to restart recognition", e);
            setIsRecording(false);
            isRecordingRef.current = false;
          }
        } else {
          setIsRecording(false);
        }
      };
    } else {
      // Only set error if NOT using Android bridge
      if (!window.AndroidVoice) {
        setError("Browser does not support speech recognition.");
      }
    }

    return () => {
      if (recognitionRef.current) {
        recognitionRef.current.stop();
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [onTranscriptUpdate]);

  // Sync internal state with prop if prop changes (e.g. template selection)
  useEffect(() => {
    if (initialText !== undefined) {
      setTranscript(initialText);
    }
  }, [initialText]);

  const toggleRecording = useCallback(() => {
    // Clear any previous errors when user tries to interact
    setError(null);

    if (isRecording) {
      setIsRecording(false);
      isRecordingRef.current = false;

      if (window.AndroidVoice) {
        window.AndroidVoice.stopListening();
      } else {
        recognitionRef.current?.stop();
      }
    } else {
      setIsRecording(true);
      isRecordingRef.current = true;

      if (window.AndroidVoice) {
        window.AndroidVoice.startListening();
      } else {
        try {
          recognitionRef.current?.start();
        } catch (e) {
          console.error("Failed to start recording:", e);
          setIsRecording(false);
          isRecordingRef.current = false;
          setError("Could not start recording.");
        }
      }
    }
  }, [isRecording]);

  const clearTranscript = () => {
    setTranscript('');
    onTranscriptUpdate('');
  };

  return (
    <div className="w-full flex flex-col items-center space-y-6 py-8">
      {/* Visualizer Area / Status */}
      <div className="relative w-32 h-32 flex items-center justify-center">
        {isRecording && (
          <span className="absolute inline-flex h-full w-full rounded-full bg-indigo-400 opacity-25 animate-ping"></span>
        )}
        <button
          onClick={toggleRecording}
          className={`relative z-10 flex items-center justify-center w-24 h-24 rounded-full transition-all duration-300 shadow-lg ${isRecording
              ? 'bg-red-500 hover:bg-red-600 text-white scale-110'
              : 'bg-indigo-600 hover:bg-indigo-700 text-white dark:bg-indigo-500 dark:hover:bg-indigo-600'
            }`}
        >
          {isRecording ? <MicOff size={32} /> : <Mic size={32} />}
        </button>
      </div>

      <div className="text-center">
        <p className={`text-lg font-medium ${isRecording ? 'text-indigo-600 dark:text-indigo-400 animate-pulse' : 'text-slate-500 dark:text-slate-400'}`}>
          {isRecording ? 'Listening...' : 'Tap microphone to start'}
        </p>
        {error && <p className="text-red-500 dark:text-red-400 text-sm mt-2">{error}</p>}
      </div>

      {/* Live Text Display */}
      <div className="w-full max-w-2xl bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700 p-4 min-h-[200px] relative group transition-colors duration-300">
        <textarea
          className="w-full h-full min-h-[180px] outline-none resize-none text-slate-700 dark:text-slate-200 text-lg bg-transparent placeholder-slate-300 dark:placeholder-slate-600"
          placeholder="Your words will appear here..."
          value={transcript}
          onChange={(e) => {
            setTranscript(e.target.value);
            onTranscriptUpdate(e.target.value);
          }}
        />
        {transcript && (
          <button
            onClick={clearTranscript}
            className="absolute top-2 right-2 p-1.5 text-slate-400 hover:text-red-500 dark:text-slate-500 dark:hover:text-red-400 transition-colors opacity-0 group-hover:opacity-100"
            title="Clear text"
          >
            <RotateCcw size={16} />
          </button>
        )}
      </div>
    </div>
  );
};

export default VoiceRecorder;