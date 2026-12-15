package org.physiotherapy

import org.junit.Assert.*
import org.junit.Test
import java.io.IOException
import java.io.InputStream

class LibraryTextReaderTest {
    @Test fun exactByteLimit() { assertEquals("ą", LibraryTextReader.read("ą".byteInputStream(), 2)) }
    @Test(expected = IOException::class) fun overByteLimit() { LibraryTextReader.read("ą".byteInputStream(), 1) }
    @Test fun emptyFile() { assertEquals("", LibraryTextReader.read("".byteInputStream(), 1)) }
    @Test fun acceptsBom() { assertEquals("{}", LibraryTextReader.read("\uFEFF{}".byteInputStream(), 5)) }
    @Test(expected = IOException::class) fun rejectsMalformedUtf8() { LibraryTextReader.read(byteArrayOf(0xC3.toByte(), 0x28).inputStream()) }
    @Test(expected = IOException::class) fun rejectsZeroRead() { LibraryTextReader.read(object : InputStream() {
        override fun read(): Int = 0
        override fun read(b: ByteArray, off: Int, len: Int): Int = 0
    }, 10) }
    @Test(expected = IllegalArgumentException::class) fun invalidLimit() { LibraryTextReader.read("".byteInputStream(), 0) }
    @Test fun exactBufferBoundary() {
        val text = "a".repeat(8192)
        assertEquals(text, LibraryTextReader.read(text.byteInputStream(), 8192))
    }
    @Test(expected = IOException::class) fun overflowAfterFullBuffer() {
        LibraryTextReader.read("a".repeat(8193).byteInputStream(), 8192)
    }
    @Test fun splitUtf8AndBomAcrossReads() {
        val bytes = "\uFEFFą🟢".toByteArray(Charsets.UTF_8)
        val stream = object : InputStream() {
            var i = 0
            override fun read(): Int = if (i == bytes.size) -1 else bytes[i++].toInt() and 0xff
            override fun read(b: ByteArray, off: Int, len: Int): Int {
                if (len == 0) return 0
                val value = read()
                if (value < 0) return -1
                b[off] = value.toByte()
                return 1
            }
        }
        assertEquals("ą🟢", LibraryTextReader.read(stream, bytes.size))
    }
    @Test fun onlyLeadingBomIsRemoved() {
        assertEquals("a\uFEFFb", LibraryTextReader.read("\uFEFFa\uFEFFb".byteInputStream()))
    }
    @Test fun callerOwnsStreamOnSuccessAndFailure() {
        for (limit in listOf(1, 2)) {
            var closed = false
            val stream = object : java.io.ByteArrayInputStream(byteArrayOf(65, 66)) {
                override fun close() { closed = true; super.close() }
            }
            if (limit == 1) {
                try { LibraryTextReader.read(stream, limit); fail("Expected size rejection") }
                catch (_: IOException) {}
            } else assertEquals("AB", LibraryTextReader.read(stream, limit))
            assertFalse(closed)
            stream.close()
            assertTrue(closed)
        }
    }
}
