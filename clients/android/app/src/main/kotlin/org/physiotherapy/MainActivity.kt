package org.physiotherapy

import android.app.Activity
import android.os.Bundle
import android.text.Editable
import android.text.TextWatcher
import android.widget.*

class MainActivity : Activity() {
    private lateinit var library: LocalLibrary
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        try {
            library=LocalLibrary(filesDir)
        } catch (_: Exception) {
            val error = LinearLayout(this).apply {
                orientation = LinearLayout.VERTICAL
                setPadding(24,40,24,24)
                addView(TextView(this@MainActivity).apply {
                    text = "Nie można otworzyć biblioteki. Sprawdź dostępne miejsce i kopię zapasową. Dane nie zostały automatycznie usunięte."
                    textSize = 18f
                })
                addView(Button(this@MainActivity).apply {
                    text = "Zamknij"
                    setOnClickListener { finish() }
                })
            }
            setContentView(error)
            return
        }
        val root=LinearLayout(this).apply { orientation=LinearLayout.VERTICAL; setPadding(24,40,24,24) }
        val heading=TextView(this).apply { text=if(BuildConfig.CAN_EDIT) "Biblioteka — administrator" else "Biblioteka — odbiorca"; textSize=22f }
        root.addView(heading)
        val kind=Spinner(this).apply { adapter=ArrayAdapter(this@MainActivity,android.R.layout.simple_spinner_dropdown_item,listOf("Ćwiczenia","Konspekty")) }
        root.addView(kind)
        val search=EditText(this).apply {
            hint="Szukaj w bibliotece"
            setSingleLine(true)
            filters=arrayOf(android.text.InputFilter.LengthFilter(1000))
        }
        root.addView(search)
        val clearSearch=Button(this).apply {
            text="Wyczyść wyszukiwanie"
            setOnClickListener { search.text.clear() }
        }
        root.addView(clearSearch)
        val count=TextView(this).apply { accessibilityLiveRegion=android.view.View.ACCESSIBILITY_LIVE_REGION_POLITE }
        root.addView(count)
        val rows=ListView(this); root.addView(rows,LinearLayout.LayoutParams(-1,0,1f))
        val status=TextView(this);root.addView(status)
        fun refresh() {
            val plans=kind.selectedItemPosition==1
            val term=search.text.toString()
            val result=library.query(if(plans) "plans" else "exercises",term)
            count.text=LibrarySearch.resultLabel(result.size,term)
            clearSearch.isEnabled=term.isNotEmpty()
            rows.adapter=ArrayAdapter(this,android.R.layout.simple_list_item_1,result.map{it.getString("title")})
            rows.setOnItemClickListener { _,_,position,_ ->
                val r=result.getOrNull(position) ?: return@setOnItemClickListener
                android.app.AlertDialog.Builder(this).setTitle(r.getString("title")).setMessage(LibraryDetails.describe(r,plans)).setPositiveButton("OK",null).show()
            }
        }
        search.addTextChangedListener(object:TextWatcher{
            override fun beforeTextChanged(s:CharSequence?,start:Int,count:Int,after:Int){}
            override fun onTextChanged(s:CharSequence?,start:Int,before:Int,count:Int){refresh()}
            override fun afterTextChanged(s:Editable?){}
        })
        kind.onItemSelectedListener=object:AdapterView.OnItemSelectedListener{
            override fun onItemSelected(parent:AdapterView<*>?,view:android.view.View?,position:Int,id:Long){refresh()}
            override fun onNothingSelected(parent:AdapterView<*>?){}
        }
        if(BuildConfig.CAN_EDIT){
            val title=EditText(this).apply{hint="Nazwa nowego ćwiczenia"};root.addView(title)
            val category=Spinner(this).apply{adapter=ArrayAdapter(this@MainActivity,android.R.layout.simple_spinner_dropdown_item,listOf("gymnastics","fitness","rehabilitation"))};root.addView(category)
            root.addView(Button(this).apply{text="Dodaj ćwiczenie";setOnClickListener{try{library.add(title.text.toString(),category.selectedItem.toString());title.text.clear();status.text="Zapisano";refresh()}catch(e:Exception){status.text="Nie zapisano — sprawdź nazwę i kategorię"}}})
        }
        setContentView(root);refresh()
    }
    override fun onDestroy(){if(::library.isInitialized)library.close();super.onDestroy()}
}
