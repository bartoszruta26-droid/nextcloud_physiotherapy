package org.physiotherapy

import org.junit.Assert.*
import org.junit.Test

class LibraryTitleTest {
    @Test fun trimsWhitespace() { assertEquals("Łokieć", LibraryTitle.validate("  Łokieć  ")) }
    @Test fun polishBoundary() { val title = "ą".repeat(160); assertEquals(title, LibraryTitle.validate(title)) }
    @Test fun emojiBoundary() { val title = "🟢".repeat(160); assertEquals(title, LibraryTitle.validate(title)) }
    @Test(expected = IllegalArgumentException::class) fun overLimit() { LibraryTitle.validate("a".repeat(161)) }
    @Test(expected = IllegalArgumentException::class) fun emojiOverLimit() { LibraryTitle.validate("🟢".repeat(161)) }
    @Test(expected = IllegalArgumentException::class) fun blankRejected() { LibraryTitle.validate(" \t ") }
    @Test(expected = IllegalArgumentException::class) fun invalidUtf16() { LibraryTitle.validate("\uD800") }
    @Test(expected = IllegalArgumentException::class) fun nulRejected() { LibraryTitle.validate("a\u0000b") }
    @Test fun mixedCodePointBoundaryAfterTrimming() {
        val title = "ą".repeat(80) + "🟢".repeat(80)
        assertEquals(title, LibraryTitle.validate("  " + title + "\t"))
    }
    @Test fun decomposedTitlePreserved() {
        val title = "a\u0301".repeat(80)
        assertEquals(title, LibraryTitle.validate(title))
    }
    @Test(expected = IllegalArgumentException::class) fun decomposedTitleOverLimit() {
        LibraryTitle.validate("a\u0301".repeat(81))
    }
    @Test(expected = IllegalArgumentException::class) fun invalidLowSurrogate() {
        LibraryTitle.validate("a\uDC00")
    }
    @Test fun existingInternalWhitespacePreserved() {
        assertEquals("Łokieć  A", LibraryTitle.validate(" Łokieć  A "))
    }
}
