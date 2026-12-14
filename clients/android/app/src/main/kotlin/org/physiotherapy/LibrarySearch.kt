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
}
