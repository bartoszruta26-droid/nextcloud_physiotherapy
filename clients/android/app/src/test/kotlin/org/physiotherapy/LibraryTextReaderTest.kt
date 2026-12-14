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
}
