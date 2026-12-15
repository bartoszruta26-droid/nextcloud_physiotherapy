package org.physiotherapy

import java.text.Normalizer
import java.util.Locale

/** Search key only. Original titles and serialized records remain unchanged. */
internal object LibrarySearch {
    private val marks = Regex("\\p{M}+")
    private val spaces = Regex("[\\p{Z}\\s]+")
    fun normalize(value: String): String = Normalizer.normalize(value, Normalizer.Form.NFD)
        .lowercase(Locale.ROOT)
        .replace(marks, "")
        .replace('ł', 'l')
        .replace(spaces, " ")
        .trim()

    /** Build the transient search index; do not modify any original library fields. */
    fun indexText(title: String, related: List<String>): String =
        (listOf(title) + related.take(100)).map(::normalize)
            .filter { it.isNotEmpty() }.distinct().joinToString(" ")

    fun resultLabel(count: Int, query: String): String {
        require(count >= 0)
        if (count > 0) return "Wyniki: $count"
        return if (terms(query).isEmpty()) "Biblioteka jest pusta." else "Brak wyników wyszukiwania."
    }

    /** Bound the number of SQL parameters. Very long queries remain a literal phrase. */
    fun terms(value: String): List<String> {
        val normalized = normalize(value)
        if (normalized.isEmpty()) return emptyList()
        val words = normalized.split(' ').distinct()
        return if (words.size <= 32) words else listOf(normalized)
    }
}
