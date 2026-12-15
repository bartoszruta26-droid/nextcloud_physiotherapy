package org.physiotherapy

import org.json.JSONObject

/** Presentation only; no calculation, inference or mutation of exercise parameters. */
internal object LibraryDetails {
    private val fields = listOf(
        "description" to "Opis",
        "section" to "Sekcja",
        "instructions" to "Instrukcja",
        "precautions" to "Środki ostrożności",
        "equipment" to "Sprzęt",
        "bodyRegion" to "Obszar ciała",
        "notes" to "Uwagi"
    )
    private val doses = listOf("sets" to "Serie", "repetitions" to "Powtórzenia",
        "durationSeconds" to "Czas (s)", "restSeconds" to "Przerwa (s)")
    private fun text(record: JSONObject, key: String): String? =
        (record.opt(key) as? String)?.takeIf { it.isNotBlank() }

    private fun details(record: JSONObject): List<String> = buildList {
        for ((key, label) in fields) text(record, key)?.let { add("$label: $it") }
        for ((key, label) in doses) {
            val value = record.opt(key)
            if (value is Int || value is Long) add("$label: $value")
        }
    }

    fun describe(record: JSONObject, isPlan: Boolean): String {
        val lines = details(record).toMutableList()
        if (isPlan) {
            val items = record.optJSONArray("items")
            if (items == null || items.length() == 0) lines.add("Brak zapisanych pozycji konspektu.")
            else for (i in 0 until items.length()) {
                val item = items.optJSONObject(i)
                lines.add("")
                val title = item?.let { text(it, "title") } ?: "Brak nazwy pozycji"
                lines.add("${i + 1}. $title")
                if (item != null) lines.addAll(details(item))
            }
        }
        return lines.joinToString("\n").trim().ifBlank { "Brak dodatkowego opisu" }
    }
}
