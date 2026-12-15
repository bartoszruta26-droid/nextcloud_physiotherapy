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
    @Test fun multipleWords() { assertEquals(listOf("staw","skokowy"), LibrarySearch.terms("Staw skokowy")) }
    @Test fun repeatedWords() { assertEquals(listOf("lokiec"), LibrarySearch.terms("Łokieć lokiec")) }
    @Test fun blankHasNoPredicates() { assertTrue(LibrarySearch.terms(" \t ").isEmpty()) }
    @Test fun literalWildcards() { assertEquals(listOf("%","_"), LibrarySearch.terms("% _")) }
    @Test fun exactly32Terms() { assertEquals(32, LibrarySearch.terms((1..32).joinToString(" ")).size) }
    @Test fun longerQueryIsLiteralPhrase() { val phrase = (1..33).joinToString(" "); assertEquals(listOf(phrase), LibrarySearch.terms(phrase)) }

    @Test fun relatedFieldsIndexed() { assertEquals("plan lokiec pilka", LibrarySearch.indexText("Plan", listOf("Łokieć","Piłka"))) }
    @Test fun duplicateFieldsRemoved() { assertEquals("lokiec", LibrarySearch.indexText("Łokieć", listOf("lokiec", ""))) }
    @Test fun orderOfOriginalFieldsPreserved() { assertEquals("b a", LibrarySearch.indexText("B", listOf("A"))) }
    @Test fun relatedFieldLimit() { val key = LibrarySearch.indexText("plan", (1..101).map { "x$it" }); assertTrue(key.endsWith("x100")); assertFalse(key.contains("x101")) }
    @Test fun emptyRelatedFields() { assertEquals("plan", LibrarySearch.indexText("Plan", emptyList())) }

    @Test fun nonemptyCount() { assertEquals("Wyniki: 3", LibrarySearch.resultLabel(3,"ruch")) }
    @Test fun emptyLibrary() { assertEquals("Biblioteka jest pusta.", LibrarySearch.resultLabel(0," \t ")) }
    @Test fun noMatches() { assertEquals("Brak wyników wyszukiwania.", LibrarySearch.resultLabel(0,"łokieć")) }
    @Test(expected = IllegalArgumentException::class) fun negativeCountRejected() { LibrarySearch.resultLabel(-1,"") }

    @Test fun repeatedTermsDoNotConsumeParameterBudget() {
        assertEquals(listOf("lokiec"), LibrarySearch.terms(List(100) { "Łokieć" }.joinToString(" ")))
    }
    @Test fun unicodeWhitespaceCollapsesAcrossFields() {
        assertEquals("plan staw skokowy", LibrarySearch.indexText("Plan", listOf("Staw\u2003skokowy", "staw skokowy")))
    }
    @Test fun whitespaceOnlyRelatedFieldsAreIgnored() {
        assertEquals("plan", LibrarySearch.indexText("Plan", listOf(" ", "\u00A0", "\t")))
    }
    @Test fun longPhraseKeepsLiteralPunctuation() {
        val phrase=(1..33).joinToString(" ") { "x%_$it" }
        assertEquals(listOf(phrase), LibrarySearch.terms(phrase))
    }

}
