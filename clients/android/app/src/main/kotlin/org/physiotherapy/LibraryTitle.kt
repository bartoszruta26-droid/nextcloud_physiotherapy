package org.physiotherapy

/** Validate newly entered titles without modifying previously stored records. */
internal object LibraryTitle {
    fun validate(value: String): String {
        val title = value.trim()
        require(title.isNotBlank() && '\u0000' !in title)
        require(Charsets.UTF_8.newEncoder().canEncode(title))
        require(title.codePointCount(0, title.length) <= 160)
        return title
    }
}
