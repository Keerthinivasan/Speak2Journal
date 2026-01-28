package com.speak2journal.app

import android.Manifest
import android.annotation.SuppressLint
import android.content.pm.PackageManager
import android.os.Build
import android.os.Bundle
import android.util.Log
import android.webkit.WebChromeClient
import android.webkit.WebResourceError
import android.webkit.WebResourceRequest
import android.webkit.WebResourceResponse
import android.webkit.WebSettings
import android.webkit.WebView
import android.webkit.WebViewClient
import android.widget.Toast
import androidx.activity.OnBackPressedCallback
import androidx.appcompat.app.AppCompatActivity
import androidx.core.app.ActivityCompat
import androidx.core.content.ContextCompat
import com.google.android.gms.location.FusedLocationProviderClient
import com.google.android.gms.location.LocationServices
import com.speak2journal.app.DatabaseHelper
import com.speak2journal.app.JournalEntry
import com.speak2journal.app.JournalAnalysis
import org.json.JSONArray
import org.json.JSONObject

class MainActivity : AppCompatActivity() {

    private lateinit var webView: WebView
    private lateinit var databaseHelper: DatabaseHelper
    private val REQUEST_RECORD_AUDIO_PERMISSION = 200
    private val REQUEST_LOCATION_PERMISSION = 201
    private var speechRecognizer: android.speech.SpeechRecognizer? = null
    private var speechIntent: android.content.Intent? = null
    private var isListening = false
    private var fusedLocationClient: com.google.android.gms.location.FusedLocationProviderClient? = null

    @SuppressLint("SetJavaScriptEnabled")
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        WebView.setWebContentsDebuggingEnabled(true)
        setContentView(R.layout.activity_main)

        // Initialize Database Helper
        databaseHelper = DatabaseHelper(this)

        webView = findViewById(R.id.webview)

        // Initialize Location Client
        fusedLocationClient = com.google.android.gms.location.LocationServices.getFusedLocationProviderClient(this)
        requestLocationPermission()

        // Initialize Speech Recognizer
        initializeSpeechRecognizer()

        // Request audio permission for voice recording
        if (ContextCompat.checkSelfPermission(this, Manifest.permission.RECORD_AUDIO)
            != PackageManager.PERMISSION_GRANTED
        ) {
            ActivityCompat.requestPermissions(
                this,
                arrayOf(Manifest.permission.RECORD_AUDIO),
                REQUEST_RECORD_AUDIO_PERMISSION
            )
        }

        // Configure WebView
        webView.settings.apply {
            javaScriptEnabled = true
            domStorageEnabled = true
            databaseEnabled = true
            setSupportZoom(true)
            builtInZoomControls = false
            displayZoomControls = false
            loadWithOverviewMode = true
            useWideViewPort = true
            allowFileAccess = true
            allowContentAccess = true
            mediaPlaybackRequiresUserGesture = false
            mixedContentMode = WebSettings.MIXED_CONTENT_ALWAYS_ALLOW
            allowFileAccessFromFileURLs = true
            allowUniversalAccessFromFileURLs = true

            // Enable modern web features
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.LOLLIPOP) {
                mixedContentMode = WebSettings.MIXED_CONTENT_ALWAYS_ALLOW
            }
        }

        // Add JavaScript Interface
        webView.addJavascriptInterface(WebAppInterface(this), "AndroidVoice")

        // Modern WebViewClient with error handling
        webView.webViewClient = object : WebViewClient() {
            @Deprecated("Deprecated in Java")
            override fun shouldOverrideUrlLoading(view: WebView?, url: String?): Boolean {
                return false
            }

            override fun onReceivedError(
                view: WebView?,
                request: WebResourceRequest?,
                error: WebResourceError?
            ) {
                super.onReceivedError(view, request, error)
                val errorMsg = error?.description?.toString() ?: "Unknown error"
                Log.e("WebView", "Error loading page: $errorMsg")
                runOnUiThread {
                    Toast.makeText(
                        this@MainActivity,
                        "Failed to load page: $errorMsg",
                        Toast.LENGTH_LONG
                    ).show()
                }
            }

            override fun onReceivedHttpError(
                view: WebView?,
                request: WebResourceRequest?,
                errorResponse: WebResourceResponse?
            ) {
                super.onReceivedHttpError(view, request, errorResponse)
                val statusCode = errorResponse?.statusCode ?: -1
                val reason = errorResponse?.reasonPhrase ?: "Unknown HTTP error"
                Log.e("WebView", "HTTP Error $statusCode: $reason")
                runOnUiThread {
                    Toast.makeText(
                        this@MainActivity,
                        "HTTP Error $statusCode: $reason",
                        Toast.LENGTH_LONG
                    ).show()
                }
            }

            override fun onPageFinished(view: WebView?, url: String?) {
                super.onPageFinished(view, url)
                Log.d("WebView", "Page loaded: $url")
            }
        }

        webView.webChromeClient = object : WebChromeClient() {
            override fun onPermissionRequest(request: android.webkit.PermissionRequest?) {
                request?.grant(request.resources)
            }

            override fun onConsoleMessage(consoleMessage: android.webkit.ConsoleMessage?): Boolean {
                if (consoleMessage != null) {
                    Log.d("WebViewConsole", "${consoleMessage.message()} at ${consoleMessage.sourceId()}:${consoleMessage.lineNumber()}")
                }
                return super.onConsoleMessage(consoleMessage)
            }
        }

        // Setup modern back button handling (replaces deprecated onBackPressed)
        onBackPressedDispatcher.addCallback(this, object : OnBackPressedCallback(true) {
            override fun handleOnBackPressed() {
                if (webView.canGoBack()) {
                    webView.goBack()
                } else {
                    finish()
                }
            }
        })

        // Load the React app
        // Option 1: Load from local assets (Standalone App)
        val devServerUrl = "file:///android_asset/www/index.html"
        
        // Option 2: Load from production URL (uncomment and use if you have a deployed version)
        // val productionUrl = "https://your-production-url.com"
        
        Log.d("WebView", "Loading URL: $devServerUrl")
        webView.loadUrl(devServerUrl)
    }

    private fun requestLocationPermission() {
        if (ContextCompat.checkSelfPermission(this, Manifest.permission.ACCESS_FINE_LOCATION)
            != PackageManager.PERMISSION_GRANTED
        ) {
            ActivityCompat.requestPermissions(
                this,
                arrayOf(Manifest.permission.ACCESS_FINE_LOCATION, Manifest.permission.ACCESS_COARSE_LOCATION),
                REQUEST_LOCATION_PERMISSION
            )
        }
    }
    
    private fun requestMicrophonePermission() {
        if (ContextCompat.checkSelfPermission(this, Manifest.permission.RECORD_AUDIO)
            != PackageManager.PERMISSION_GRANTED
        ) {
            ActivityCompat.requestPermissions(
                this,
                arrayOf(Manifest.permission.RECORD_AUDIO),
                REQUEST_RECORD_AUDIO_PERMISSION
            )
        }
    }

    private fun initializeSpeechRecognizer() {
        if (android.speech.SpeechRecognizer.isRecognitionAvailable(this)) {
            speechRecognizer = android.speech.SpeechRecognizer.createSpeechRecognizer(this)
            speechIntent = android.content.Intent(android.speech.RecognizerIntent.ACTION_RECOGNIZE_SPEECH).apply {
                putExtra(android.speech.RecognizerIntent.EXTRA_LANGUAGE_MODEL, android.speech.RecognizerIntent.LANGUAGE_MODEL_FREE_FORM)
                putExtra(android.speech.RecognizerIntent.EXTRA_PARTIAL_RESULTS, true)
                putExtra(android.speech.RecognizerIntent.EXTRA_LANGUAGE, "en-US")
            }

            speechRecognizer?.setRecognitionListener(object : android.speech.RecognitionListener {
                override fun onReadyForSpeech(params: Bundle?) {
                    Log.d("Speech", "Ready for speech")
                }
                override fun onBeginningOfSpeech() {
                    Log.d("Speech", "Beginning of speech")
                }
                override fun onRmsChanged(rmsdB: Float) {}
                override fun onBufferReceived(buffer: ByteArray?) {}
                override fun onEndOfSpeech() {
                    Log.d("Speech", "End of speech")
                }
                override fun onError(error: Int) {
                    val errorMessage = getErrorText(error)
                    Log.e("Speech", "Error: $errorMessage")
                    isListening = false
                    sendToJs("window.onVoiceError && window.onVoiceError('$errorMessage')")
                }
                override fun onResults(results: Bundle?) {
                    val matches = results?.getStringArrayList(android.speech.SpeechRecognizer.RESULTS_RECOGNITION)
                    if (!matches.isNullOrEmpty()) {
                        val text = matches[0]
                        Log.d("Speech", "Final Result: $text")
                        sendToJs("window.onVoiceResult && window.onVoiceResult('$text', true)")
                    }
                    isListening = false
                }
                override fun onPartialResults(partialResults: Bundle?) {
                    val matches = partialResults?.getStringArrayList(android.speech.SpeechRecognizer.RESULTS_RECOGNITION)
                    if (!matches.isNullOrEmpty()) {
                        val text = matches[0]
                        Log.d("Speech", "Partial Result: $text")
                        sendToJs("window.onVoiceResult && window.onVoiceResult('$text', false)")
                    }
                }
                override fun onEvent(eventType: Int, params: Bundle?) {}
            })
        } else {
            Toast.makeText(this, "Speech Recognition not available", Toast.LENGTH_SHORT).show()
        }
    }

    private fun getErrorText(errorCode: Int): String {
        return when (errorCode) {
            android.speech.SpeechRecognizer.ERROR_AUDIO -> "Audio recording error"
            android.speech.SpeechRecognizer.ERROR_CLIENT -> "Client side error"
            android.speech.SpeechRecognizer.ERROR_INSUFFICIENT_PERMISSIONS -> "Insufficient permissions"
            android.speech.SpeechRecognizer.ERROR_NETWORK -> "Network error"
            android.speech.SpeechRecognizer.ERROR_NETWORK_TIMEOUT -> "Network timeout"
            android.speech.SpeechRecognizer.ERROR_NO_MATCH -> "No match"
            android.speech.SpeechRecognizer.ERROR_RECOGNIZER_BUSY -> "Recognizer busy"
            android.speech.SpeechRecognizer.ERROR_SERVER -> "Server error"
            android.speech.SpeechRecognizer.ERROR_SPEECH_TIMEOUT -> "No speech input"
            else -> "Unknown error"
        }
    }

    private fun sendToJs(code: String) {
        runOnUiThread {
            webView.evaluateJavascript(code, null)
        }
    }

    override fun onDestroy() {
        super.onDestroy()
        speechRecognizer?.destroy()
    }

    override fun onRequestPermissionsResult(
        requestCode: Int,
        permissions: Array<out String>,
        grantResults: IntArray
    ) {
        super.onRequestPermissionsResult(requestCode, permissions, grantResults)
        when (requestCode) {
            REQUEST_RECORD_AUDIO_PERMISSION -> {
                if (grantResults.isNotEmpty() && grantResults[0] == PackageManager.PERMISSION_GRANTED) {
                    // Permission granted, reload the page to enable audio recording
                    webView.reload()
                }
            }
            REQUEST_LOCATION_PERMISSION -> {
                if (grantResults.isNotEmpty() && grantResults[0] == PackageManager.PERMISSION_GRANTED) {
                    // Location permission granted
                    Log.d("Location", "Location permission granted")
                } else {
                    Log.d("Location", "Location permission denied")
                }
            }
        }
    }

    inner class WebAppInterface(private val mContext: android.content.Context) {
        private val databaseHelper = DatabaseHelper(mContext)
        
        @android.webkit.JavascriptInterface
        fun startListening() {
            Log.d("WebAppInterface", "Start Listening called")
            runOnUiThread {
                if (!isListening) {
                    try {
                        speechRecognizer?.startListening(speechIntent)
                        isListening = true
                    } catch (e: Exception) {
                        Log.e("Speech", "Failed to start listening", e)
                    }
                }
            }
        }

        @android.webkit.JavascriptInterface
        fun stopListening() {
            Log.d("WebAppInterface", "Stop Listening called")
            runOnUiThread {
                if (isListening) {
                    speechRecognizer?.stopListening()
                    isListening = false
                }
            }
        }

        @android.webkit.JavascriptInterface
        fun getCurrentLocation() {
            Log.d("WebAppInterface", "Get Current Location called")
            try {
                fusedLocationClient?.lastLocation?.addOnSuccessListener { location ->
                    if (location != null) {
                        val locationData = "{" +
                            "\"latitude\": ${location.latitude}," +
                            "\"longitude\": ${location.longitude}," +
                            "\"accuracy\": ${location.accuracy}" +
                            "}"
                        sendToJs("window.onLocationReceived && window.onLocationReceived($locationData)")
                    } else {
                        sendToJs("window.onLocationError && window.onLocationError('Location unavailable')")
                    }
                }?.addOnFailureListener { exception ->
                    Log.e("Location", "Failed to get location", exception)
                    sendToJs("window.onLocationError && window.onLocationError('${exception.message}')")
                }
            } catch (e: Exception) {
                Log.e("Location", "Failed to get location", e)
                sendToJs("window.onLocationError && window.onLocationError('${e.message}')")
            }
        }
        
        @android.webkit.JavascriptInterface
        fun requestLocationPermission() {
            Log.d("WebAppInterface", "Request Location Permission called")
            // This will trigger the permission request in the main activity
            (mContext as MainActivity).requestLocationPermission()
        }
        
        @android.webkit.JavascriptInterface
        fun requestMicrophonePermission() {
            Log.d("WebAppInterface", "Request Microphone Permission called")
            // This will trigger the permission request in the main activity
            (mContext as MainActivity).requestMicrophonePermission()
        }
        
        @android.webkit.JavascriptInterface
        fun saveJournalEntry(id: String, createdAt: Long, rawContent: String, analysisJson: String?, 
                           isFavorite: Boolean, isHidden: Boolean, reaction: String?, peopleJson: String?, location: String?) {
            Log.d("WebAppInterface", "Save Journal Entry called for id: $id")
            try {
                val entry = JournalEntry(
                    id = id,
                    createdAt = createdAt,
                    rawContent = rawContent,
                    analysis = analysisJson?.let { parseAnalysis(it) },
                    isFavorite = isFavorite,
                    isHidden = isHidden,
                    reaction = reaction,
                    people = peopleJson?.let { parsePeople(it) },
                    location = location
                )
                
                val success = databaseHelper.insertJournalEntry(entry)
                sendToJs("window.onEntrySaved && window.onEntrySaved('$id', $success)")
            } catch (e: Exception) {
                Log.e("WebAppInterface", "Error saving journal entry", e)
                sendToJs("window.onEntrySaveError && window.onEntrySaveError('$id', '${e.message}')")
            }
        }
        
        @android.webkit.JavascriptInterface
        fun getAllJournalEntries() {
            Log.d("WebAppInterface", "Get All Journal Entries called")
            try {
                val entries = databaseHelper.getAllJournalEntries()
                val entriesJson = entriesToJson(entries)
                sendToJs("window.onEntriesLoaded && window.onEntriesLoaded($entriesJson)")
            } catch (e: Exception) {
                Log.e("WebAppInterface", "Error loading journal entries", e)
                sendToJs("window.onEntriesLoadError && window.onEntriesLoadError('${e.message}')")
            }
        }
        
        @android.webkit.JavascriptInterface
        fun deleteJournalEntry(id: String) {
            Log.d("WebAppInterface", "Delete Journal Entry called for id: $id")
            try {
                val success = databaseHelper.deleteJournalEntry(id)
                sendToJs("window.onEntryDeleted && window.onEntryDeleted('$id', $success)")
            } catch (e: Exception) {
                Log.e("WebAppInterface", "Error deleting journal entry", e)
                sendToJs("window.onEntryDeleteError && window.onEntryDeleteError('$id', '${e.message}')")
            }
        }
        
        @android.webkit.JavascriptInterface
        fun saveSetting(key: String, value: String) {
            Log.d("WebAppInterface", "Save Setting called for key: $key")
            try {
                val success = databaseHelper.saveSetting(key, value)
                sendToJs("window.onSettingSaved && window.onSettingSaved('$key', $success)")
            } catch (e: Exception) {
                Log.e("WebAppInterface", "Error saving setting", e)
                sendToJs("window.onSettingSaveError && window.onSettingSaveError('$key', '${e.message}')")
            }
        }
        
        @android.webkit.JavascriptInterface
        fun getSetting(key: String) {
            Log.d("WebAppInterface", "Get Setting called for key: $key")
            try {
                val value = databaseHelper.getSetting(key)
                sendToJs("window.onSettingLoaded && window.onSettingLoaded('$key', '${value ?: ""}')")
            } catch (e: Exception) {
                Log.e("WebAppInterface", "Error loading setting", e)
                sendToJs("window.onSettingLoadError && window.onSettingLoadError('$key', '${e.message}')")
            }
        }
        
        // Helper methods for JSON parsing
        private fun parseAnalysis(json: String): JournalAnalysis? {
            try {
                val jsonObject = org.json.JSONObject(json)
                return JournalAnalysis(
                    title = jsonObject.getString("title"),
                    refinedContent = jsonObject.getString("refinedContent"),
                    tags = parseStringArray(jsonObject.getJSONArray("tags")),
                    mood = jsonObject.getString("mood"),
                    sentimentScore = jsonObject.getInt("sentimentScore"),
                    actionItems = parseStringArray(jsonObject.getJSONArray("actionItems"))
                )
            } catch (e: Exception) {
                Log.e("WebAppInterface", "Error parsing analysis", e)
                return null
            }
        }
        
        private fun parsePeople(json: String): List<String> {
            try {
                val jsonArray = org.json.JSONArray(json)
                return parseStringArray(jsonArray)
            } catch (e: Exception) {
                Log.e("WebAppInterface", "Error parsing people", e)
                return emptyList()
            }
        }
        
        private fun parseStringArray(jsonArray: org.json.JSONArray): List<String> {
            val list = mutableListOf<String>()
            for (i in 0 until jsonArray.length()) {
                list.add(jsonArray.getString(i))
            }
            return list
        }
        
        private fun entriesToJson(entries: List<JournalEntry>): String {
            val jsonArray = org.json.JSONArray()
            for (entry in entries) {
                val jsonObject = org.json.JSONObject().apply {
                    put("id", entry.id)
                    put("createdAt", entry.createdAt)
                    put("rawContent", entry.rawContent)
                    put("isFavorite", entry.isFavorite)
                    put("isHidden", entry.isHidden)
                    put("reaction", entry.reaction)
                    put("location", entry.location)
                    
                    // Add analysis if present
                    entry.analysis?.let { analysis ->
                        put("analysis", org.json.JSONObject().apply {
                            put("title", analysis.title)
                            put("refinedContent", analysis.refinedContent)
                            put("tags", org.json.JSONArray(analysis.tags))
                            put("mood", analysis.mood)
                            put("sentimentScore", analysis.sentimentScore)
                            put("actionItems", org.json.JSONArray(analysis.actionItems))
                        })
                    }
                    
                    // Add people if present
                    entry.people?.let { people ->
                        put("people", org.json.JSONArray(people))
                    }
                }
                jsonArray.put(jsonObject)
            }
            return jsonArray.toString()
        }
        
        @android.webkit.JavascriptInterface
        fun authenticateUser(email: String, password: String) {
            Log.d("WebAppInterface", "Authenticate User called for email: $email")
            try {
                // In a real app, this would check against a users table in the database
                // For demo purposes, we'll accept any valid email with a valid password
                val isAuthenticated = email.isNotEmpty() && password.isNotEmpty() && 
                    email.contains("@") && password.length >= 6
                
                sendToJs("window.onUserAuthenticated && window.onUserAuthenticated($isAuthenticated)")
            } catch (e: Exception) {
                Log.e("WebAppInterface", "Error authenticating user", e)
                sendToJs("window.onAuthenticationError && window.onAuthenticationError('${e.message}')")
            }
        }
        
        @android.webkit.JavascriptInterface
        fun registerUser(email: String, password: String) {
            Log.d("WebAppInterface", "Register User called for email: $email")
            try {
                // In a real app, this would insert into a users table in the database
                // For demo purposes, we'll accept any valid email with a valid password
                val isRegistered = email.isNotEmpty() && password.isNotEmpty() && 
                    email.contains("@") && password.length >= 6
                
                sendToJs("window.onUserRegistered && window.onUserRegistered($isRegistered)")
            } catch (e: Exception) {
                Log.e("WebAppInterface", "Error registering user", e)
                sendToJs("window.onRegistrationError && window.onRegistrationError('${e.message}')")
            }
        }
    }
}

