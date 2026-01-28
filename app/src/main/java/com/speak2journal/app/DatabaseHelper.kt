package com.speak2journal.app

import android.content.ContentValues
import android.content.Context
import android.database.sqlite.SQLiteDatabase
import android.database.sqlite.SQLiteOpenHelper
import android.util.Log
import com.speak2journal.app.JournalEntry
import org.json.JSONArray
import org.json.JSONObject
import java.util.*

class DatabaseHelper(context: Context) : SQLiteOpenHelper(context, DATABASE_NAME, null, DATABASE_VERSION) {
    
    companion object {
        private const val DATABASE_NAME = "Speak2Journal.db"
        private const val DATABASE_VERSION = 1
        
        // Table names
        private const val TABLE_ENTRIES = "journal_entries"
        private const val TABLE_SETTINGS = "user_settings"
        private const val TABLE_MOOD_CONFIG = "mood_config"
        
        // Journal Entries table columns
        private const val COLUMN_ID = "id"
        private const val COLUMN_CREATED_AT = "created_at"
        private const val COLUMN_RAW_CONTENT = "raw_content"
        private const val COLUMN_ANALYSIS = "analysis"
        private const val COLUMN_IS_FAVORITE = "is_favorite"
        private const val COLUMN_IS_HIDDEN = "is_hidden"
        private const val COLUMN_REACTION = "reaction"
        private const val COLUMN_PEOPLE = "people"
        private const val COLUMN_LOCATION = "location"
        
        // Settings table columns
        private const val COLUMN_SETTING_KEY = "setting_key"
        private const val COLUMN_SETTING_VALUE = "setting_value"
        
        // Mood config table columns
        private const val COLUMN_MOOD_LABEL = "mood_label"
        private const val COLUMN_MOOD_EMOJI = "mood_emoji"
        private const val COLUMN_MOOD_COLOR = "mood_color"
        private const val COLUMN_MOOD_CALENDAR_COLOR = "mood_calendar_color"
        private const val COLUMN_MOOD_TEXT_COLOR = "mood_text_color"
    }
    
    override fun onCreate(db: SQLiteDatabase) {
        // Create journal entries table
        val createEntriesTable = """
            CREATE TABLE $TABLE_ENTRIES (
                $COLUMN_ID TEXT PRIMARY KEY,
                $COLUMN_CREATED_AT INTEGER NOT NULL,
                $COLUMN_RAW_CONTENT TEXT NOT NULL,
                $COLUMN_ANALYSIS TEXT,
                $COLUMN_IS_FAVORITE INTEGER DEFAULT 0,
                $COLUMN_IS_HIDDEN INTEGER DEFAULT 0,
                $COLUMN_REACTION TEXT,
                $COLUMN_PEOPLE TEXT,
                $COLUMN_LOCATION TEXT
            )
        """.trimIndent()
        
        // Create settings table
        val createSettingsTable = """
            CREATE TABLE $TABLE_SETTINGS (
                $COLUMN_SETTING_KEY TEXT PRIMARY KEY,
                $COLUMN_SETTING_VALUE TEXT
            )
        """.trimIndent()
        
        // Create mood config table
        val createMoodConfigTable = """
            CREATE TABLE $TABLE_MOOD_CONFIG (
                $COLUMN_MOOD_LABEL TEXT PRIMARY KEY,
                $COLUMN_MOOD_EMOJI TEXT,
                $COLUMN_MOOD_COLOR TEXT,
                $COLUMN_MOOD_CALENDAR_COLOR TEXT,
                $COLUMN_MOOD_TEXT_COLOR TEXT
            )
        """.trimIndent()
        
        db.execSQL(createEntriesTable)
        db.execSQL(createSettingsTable)
        db.execSQL(createMoodConfigTable)
        
        Log.d("DatabaseHelper", "Tables created successfully")
    }
    
    override fun onUpgrade(db: SQLiteDatabase, oldVersion: Int, newVersion: Int) {
        db.execSQL("DROP TABLE IF EXISTS $TABLE_ENTRIES")
        db.execSQL("DROP TABLE IF EXISTS $TABLE_SETTINGS")
        db.execSQL("DROP TABLE IF EXISTS $TABLE_MOOD_CONFIG")
        onCreate(db)
    }
    
    // Journal Entries Methods
    fun insertJournalEntry(entry: JournalEntry): Boolean {
        val db = this.writableDatabase
        val values = ContentValues().apply {
            put(COLUMN_ID, entry.id)
            put(COLUMN_CREATED_AT, entry.createdAt)
            put(COLUMN_RAW_CONTENT, entry.rawContent)
            put(COLUMN_ANALYSIS, entry.analysis?.let { analysisToJson(it) })
            put(COLUMN_IS_FAVORITE, if (entry.isFavorite == true) 1 else 0)
            put(COLUMN_IS_HIDDEN, if (entry.isHidden == true) 1 else 0)
            put(COLUMN_REACTION, entry.reaction)
            put(COLUMN_PEOPLE, entry.people?.let { JSONArray(it).toString() })
            put(COLUMN_LOCATION, entry.location)
        }
        
        return try {
            val result = db.insert(TABLE_ENTRIES, null, values)
            result != -1L
        } catch (e: Exception) {
            Log.e("DatabaseHelper", "Error inserting journal entry", e)
            false
        } finally {
            db.close()
        }
    }
    
    fun getAllJournalEntries(): List<JournalEntry> {
        val entries = mutableListOf<JournalEntry>()
        val db = this.readableDatabase
        val cursor = db.query(TABLE_ENTRIES, null, null, null, null, null, "$COLUMN_CREATED_AT DESC")
        
        cursor.use {
            while (it.moveToNext()) {
                val entry = JournalEntry(
                    id = it.getString(it.getColumnIndexOrThrow(COLUMN_ID)),
                    createdAt = it.getLong(it.getColumnIndexOrThrow(COLUMN_CREATED_AT)),
                    rawContent = it.getString(it.getColumnIndexOrThrow(COLUMN_RAW_CONTENT)),
                    analysis = it.getString(it.getColumnIndexOrThrow(COLUMN_ANALYSIS))?.let { json -> jsonToAnalysis(json) },
                    isFavorite = it.getInt(it.getColumnIndexOrThrow(COLUMN_IS_FAVORITE)) == 1,
                    isHidden = it.getInt(it.getColumnIndexOrThrow(COLUMN_IS_HIDDEN)) == 1,
                    reaction = it.getString(it.getColumnIndexOrThrow(COLUMN_REACTION)),
                    people = it.getString(it.getColumnIndexOrThrow(COLUMN_PEOPLE))?.let { json -> 
                        val array = JSONArray(json)
                        (0 until array.length()).map { i -> array.getString(i) }
                    },
                    location = it.getString(it.getColumnIndexOrThrow(COLUMN_LOCATION))
                )
                entries.add(entry)
            }
        }
        
        db.close()
        return entries
    }
    
    fun updateJournalEntry(entry: JournalEntry): Boolean {
        val db = this.writableDatabase
        val values = ContentValues().apply {
            put(COLUMN_CREATED_AT, entry.createdAt)
            put(COLUMN_RAW_CONTENT, entry.rawContent)
            put(COLUMN_ANALYSIS, entry.analysis?.let { analysisToJson(it) })
            put(COLUMN_IS_FAVORITE, if (entry.isFavorite == true) 1 else 0)
            put(COLUMN_IS_HIDDEN, if (entry.isHidden == true) 1 else 0)
            put(COLUMN_REACTION, entry.reaction)
            put(COLUMN_PEOPLE, entry.people?.let { JSONArray(it).toString() })
            put(COLUMN_LOCATION, entry.location)
        }
        
        return try {
            val result = db.update(TABLE_ENTRIES, values, "$COLUMN_ID = ?", arrayOf(entry.id))
            result > 0
        } catch (e: Exception) {
            Log.e("DatabaseHelper", "Error updating journal entry", e)
            false
        } finally {
            db.close()
        }
    }
    
    fun deleteJournalEntry(id: String): Boolean {
        val db = this.writableDatabase
        return try {
            val result = db.delete(TABLE_ENTRIES, "$COLUMN_ID = ?", arrayOf(id))
            result > 0
        } catch (e: Exception) {
            Log.e("DatabaseHelper", "Error deleting journal entry", e)
            false
        } finally {
            db.close()
        }
    }
    
    // Settings Methods
    fun saveSetting(key: String, value: String): Boolean {
        val db = this.writableDatabase
        val values = ContentValues().apply {
            put(COLUMN_SETTING_KEY, key)
            put(COLUMN_SETTING_VALUE, value)
        }
        
        return try {
            // Try to update first
            val result = db.update(TABLE_SETTINGS, values, "$COLUMN_SETTING_KEY = ?", arrayOf(key))
            if (result == 0) {
                // If no rows updated, insert new row
                db.insert(TABLE_SETTINGS, null, values) != -1L
            } else {
                true
            }
        } catch (e: Exception) {
            Log.e("DatabaseHelper", "Error saving setting", e)
            false
        } finally {
            db.close()
        }
    }
    
    fun getSetting(key: String): String? {
        val db = this.readableDatabase
        val cursor = db.query(TABLE_SETTINGS, arrayOf(COLUMN_SETTING_VALUE), "$COLUMN_SETTING_KEY = ?", arrayOf(key), null, null, null)
        
        cursor.use {
            if (it.moveToFirst()) {
                return it.getString(it.getColumnIndexOrThrow(COLUMN_SETTING_VALUE))
            }
        }
        
        db.close()
        return null
    }
    
    // Mood Config Methods
    fun saveMoodConfig(moodOptions: List<MoodOption>): Boolean {
        val db = this.writableDatabase
        
        return try {
            // Clear existing mood config
            db.delete(TABLE_MOOD_CONFIG, null, null)
            
            // Insert new mood config
            for (mood in moodOptions) {
                val values = ContentValues().apply {
                    put(COLUMN_MOOD_LABEL, mood.label)
                    put(COLUMN_MOOD_EMOJI, mood.emoji)
                    put(COLUMN_MOOD_COLOR, mood.color)
                    put(COLUMN_MOOD_CALENDAR_COLOR, mood.calendarColor)
                    put(COLUMN_MOOD_TEXT_COLOR, mood.textColor)
                }
                db.insert(TABLE_MOOD_CONFIG, null, values)
            }
            true
        } catch (e: Exception) {
            Log.e("DatabaseHelper", "Error saving mood config", e)
            false
        } finally {
            db.close()
        }
    }
    
    fun getAllMoodOptions(): List<MoodOption> {
        val moodOptions = mutableListOf<MoodOption>()
        val db = this.readableDatabase
        val cursor = db.query(TABLE_MOOD_CONFIG, null, null, null, null, null, null)
        
        cursor.use {
            while (it.moveToNext()) {
                val moodOption = MoodOption(
                    label = it.getString(it.getColumnIndexOrThrow(COLUMN_MOOD_LABEL)),
                    emoji = it.getString(it.getColumnIndexOrThrow(COLUMN_MOOD_EMOJI)),
                    color = it.getString(it.getColumnIndexOrThrow(COLUMN_MOOD_COLOR)),
                    calendarColor = it.getString(it.getColumnIndexOrThrow(COLUMN_MOOD_CALENDAR_COLOR)),
                    textColor = it.getString(it.getColumnIndexOrThrow(COLUMN_MOOD_TEXT_COLOR))
                )
                moodOptions.add(moodOption)
            }
        }
        
        db.close()
        return moodOptions
    }
    
    // Helper methods for JSON conversion
    private fun analysisToJson(analysis: JournalAnalysis): String {
        val json = JSONObject().apply {
            put("title", analysis.title)
            put("refinedContent", analysis.refinedContent)
            put("tags", JSONArray(analysis.tags))
            put("mood", analysis.mood)
            put("sentimentScore", analysis.sentimentScore)
            put("actionItems", JSONArray(analysis.actionItems))
        }
        return json.toString()
    }
    
    private fun jsonToAnalysis(jsonString: String): JournalAnalysis {
        val json = JSONObject(jsonString)
        return JournalAnalysis(
            title = json.getString("title"),
            refinedContent = json.getString("refinedContent"),
            tags = (0 until json.getJSONArray("tags").length()).map { i -> 
                json.getJSONArray("tags").getString(i) 
            },
            mood = json.getString("mood"),
            sentimentScore = json.getInt("sentimentScore"),
            actionItems = (0 until json.getJSONArray("actionItems").length()).map { i -> 
                json.getJSONArray("actionItems").getString(i) 
            }
        )
    }
}