package org.physiotherapy

import java.io.ByteArrayOutputStream
import java.io.IOException
import java.io.InputStream
import java.nio.ByteBuffer
import java.nio.charset.CodingErrorAction

/** Bounded UTF-8 input; caller owns and closes the stream. */
internal object LibraryTextReader {
    const val MAX_BYTES = 50 * 1024 * 1024
    fun read(input: InputStream, limit: Int = MAX_BYTES): String {
        require(limit in 1..MAX_BYTES)
        val out = ByteArrayOutputStream()
        val buffer = ByteArray(8192)
        while (true) {
            val n = input.read(buffer, 0, minOf(buffer.size, limit + 1 - out.size()))
            if (n < 0) break
            if (n == 0) throw IOException("Empty read")
            out.write(buffer, 0, n)
            if (out.size() > limit) throw IOException("Library exceeds size limit")
        }
        return Charsets.UTF_8.newDecoder()
            .onMalformedInput(CodingErrorAction.REPORT)
            .onUnmappableCharacter(CodingErrorAction.REPORT)
            .decode(ByteBuffer.wrap(out.toByteArray())).toString().removePrefix("\uFEFF")
    }
}
