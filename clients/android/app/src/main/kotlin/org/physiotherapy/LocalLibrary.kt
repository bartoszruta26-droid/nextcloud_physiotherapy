package org.physiotherapy

import android.database.sqlite.SQLiteDatabase
import android.util.AtomicFile
import org.json.JSONArray
import org.json.JSONObject
import java.io.File
import java.util.UUID

class LocalLibrary(directory: File) : AutoCloseable {
    private val file = AtomicFile(File(directory, "library.json"))
    private var doc = readDocument()
    private val db = SQLiteDatabase.create(null)
    init {
        try {
            require(doc.opt("schemaVersion") == 1)
            require(doc.getJSONArray("exercises").length() >= 0)
            require(doc.getJSONArray("plans").length() >= 0)
            db.execSQL("CREATE TABLE records(kind TEXT, id TEXT, title TEXT, searchKey TEXT NOT NULL, body TEXT, PRIMARY KEY(kind,id))")
            reindex()
        } catch (e: Exception) {
            db.close()
            throw e
        }
    }

    private fun readDocument(): JSONObject {
        val base = file.baseFile
        val pending = File(base.path + ".new")
        val backup = File(base.path + ".bak")
        if (!base.exists() && !pending.exists() && !backup.exists()) {
            return JSONObject().put("schemaVersion", 1).put("exercises", JSONArray()).put("plans", JSONArray())
        }
        // AtomicFile.openRead handles recovery; never overwrite a failed read with a blank library.
        return file.openRead().use { JSONObject(LibraryTextReader.read(it)) }
    }
    private fun searchKey(kind: String, record: JSONObject): String {
        val related = if (kind == "plans") {
            val items = record.optJSONArray("items")
            if (items == null) emptyList() else (0 until minOf(items.length(), 100)).mapNotNull { i ->
                items.optJSONObject(i)?.opt("title") as? String
            }
        } else listOf("bodyRegion", "equipment").mapNotNull { record.opt(it) as? String }
        return LibrarySearch.indexText(record.getString("title"), related)
    }
    private fun reindex() {
        db.beginTransaction()
        try {
            db.execSQL("DELETE FROM records")
            for (kind in listOf("exercises", "plans")) {
                val rows = doc.getJSONArray(kind)
                for (i in 0 until rows.length()) {
                    val r = rows.getJSONObject(i)
                    db.execSQL("INSERT INTO records VALUES (?,?,?,?,?)", arrayOf(kind, r.getString("id"), r.getString("title"), searchKey(kind, r), r.toString()))
                }
            }
            db.setTransactionSuccessful()
        } finally { db.endTransaction() }
    }
    fun query(kind: String, term: String): List<JSONObject> {
        require(kind in listOf("exercises", "plans"))
        val terms = LibrarySearch.terms(term)
        val predicates = terms.joinToString("") { " AND instr(searchKey,?)>0" }
        val args = (listOf(kind) + terms).toTypedArray()
        return db.rawQuery("SELECT body FROM records WHERE kind=?"+predicates+" ORDER BY title,id", args).use { cursor ->
            buildList { while (cursor.moveToNext()) add(JSONObject(cursor.getString(0))) }
        }
    }
    fun add(title: String, category: String) {
        check(BuildConfig.CAN_EDIT)
        val validatedTitle = LibraryTitle.validate(title)
        require(category in listOf("gymnastics","fitness","rehabilitation"))
        val next = JSONObject(doc.toString())
        next.getJSONArray("exercises").put(JSONObject().put("id",UUID.randomUUID().toString().replace("-","")).put("title",validatedTitle).put("category",category).put("updatedAt",System.currentTimeMillis()/1000))
        val bytes = next.toString(2).toByteArray(Charsets.UTF_8)
        require(bytes.size <= LibraryTextReader.MAX_BYTES)
        val out = file.startWrite()
        try { out.write(bytes); file.finishWrite(out) }
        catch (e: Exception) { file.failWrite(out); throw e }
        doc=next
        reindex()
    }
    override fun close() { db.close() }
}
