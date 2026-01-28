package com.speak2journal.app

data class JournalEntry(
    val id: String,
    val createdAt: Long,
    val rawContent: String,
    val analysis: JournalAnalysis? = null,
    val isFavorite: Boolean? = false,
    val isHidden: Boolean? = false,
    val reaction: String? = null,
    val people: List<String>? = null,
    val location: String? = null
)

data class JournalAnalysis(
    val title: String,
    val refinedContent: String,
    val tags: List<String>,
    val mood: String,
    val sentimentScore: Int,
    val actionItems: List<String>
)

data class MoodOption(
    val label: String,
    val emoji: String,
    val color: String,
    val calendarColor: String,
    val textColor: String
)