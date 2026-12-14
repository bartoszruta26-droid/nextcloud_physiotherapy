package org.physiotherapy

import org.junit.Assert.*
import org.junit.Test

class LibrarySearchTest {
    @Test fun polishLetters() { assertEquals("zazolc gesla jazn", LibrarySearch.normalize("Zażółć gęślą jaźń")) }
    @Test fun uppercasePolish() { assertEquals("lokiec", LibrarySearch.normalize("ŁOKIEĆ")) }
    @Test fun composedAndDecomposed() { assertEquals(LibrarySearch.normalize("ą"), LibrarySearch.normalize("a\u0328")) }
    @Test fun whitespace() { assertEquals("dolny odcinek", LibrarySearch.normalize("  dolny\t  odcinek  ")) }
    @Test fun nonBreakingSpace() { assertEquals("staw skokowy", LibrarySearch.normalize("staw\u00A0skokowy")) }
    @Test fun blank() { assertEquals("", LibrarySearch.normalize(" \t\u00A0")) }
    @Test fun punctuationRemainsLiteral() { assertEquals("a%_b", LibrarySearch.normalize("A%_B")) }
    @Test fun emojiPreserved() { assertEquals("🟢 ruch", LibrarySearch.normalize("🟢 RUCH")) }
    @Test fun idempotent() { val key = LibrarySearch.normalize(" Łódź "); assertEquals(key, LibrarySearch.normalize(key)) }
    @Test fun originalUnchanged() { val original = "Łokieć"; LibrarySearch.normalize(original); assertEquals("Łokieć", original) }
}
