package org.physiotherapy

import android.database.sqlite.SQLiteDatabase
import android.util.AtomicFile
import org.json.JSONArray
import org.json.JSONObject
import java.io.File
import java.util.UUID

class LocalLibrary(directory: File) : AutoCloseable {
    private val file = AtomicFile(File(directory, "library.json"))
    private val db = SQLiteDatabase.create(null)
    private var doc = if (file.baseFile.exists()) JSONObject(file.readFully().toString(Charsets.UTF_8))
        else JSONObject().put("schemaVersion", 1).put("exercises", JSONArray()).put("plans", JSONArray())
    init {
        require(doc.getInt("schemaVersion") == 1)
        db.execSQL("CREATE TABLE records(kind TEXT, id TEXT, title TEXT, body TEXT, PRIMARY KEY(kind,id))")
        reindex()
    }
    private fun reindex() {
        db.beginTransaction()
        try {
            db.execSQL("DELETE FROM records")
            for (kind in listOf("exercises", "plans")) {
                val rows = doc.getJSONArray(kind)
                for (i in 0 until rows.length()) {
                    val r = rows.getJSONObject(i)
                    db.execSQL("INSERT INTO records VALUES (?,?,?,?)", arrayOf(kind, r.getString("id"), r.getString("title"), r.toString()))
                }
            }
            db.setTransactionSuccessful()
        } finally { db.endTransaction() }
    }
    fun query(kind: String, term: String): List<JSONObject> {
        require(kind in listOf("exercises", "plans"))
        return db.rawQuery("SELECT body FROM records WHERE kind=? AND instr(lower(title),lower(?))>0 ORDER BY title,id", arrayOf(kind,term)).use { cursor ->
            buildList { while (cursor.moveToNext()) add(JSONObject(cursor.getString(0))) }
        }
    }
    fun add(title: String, category: String) {
        check(BuildConfig.CAN_EDIT)
        require(title.isNotBlank() && title.length <= 160)
        require(category in listOf("gymnastics","fitness","rehabilitation"))
        val next = JSONObject(doc.toString())
        next.getJSONArray("exercises").put(JSONObject().put("id",UUID.randomUUID().toString().replace("-","")).put("title",title.trim()).put("category",category).put("updatedAt",System.currentTimeMillis()/1000))
        val out = file.startWrite()
        try { out.write(next.toString(2).toByteArray(Charsets.UTF_8)); file.finishWrite(out) }
        catch (e: Exception) { file.failWrite(out); throw e }
        doc=next
        reindex()
    }
    override fun close() { db.close() }
}
