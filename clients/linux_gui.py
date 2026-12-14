"""Tkinter read-only catalogue prototype."""
import tkinter as tk
from tkinter import ttk
from .core import Library
def main():
    lib=Library()
    root=tk.Tk();root.title("Physiotherapy");root.geometry("720x480")
    term=tk.StringVar();kind=tk.StringVar(value="exercises")
    ttk.Entry(root,textvariable=term).pack(fill="x")
    ttk.Combobox(root,textvariable=kind,values=("exercises","plans"),state="readonly").pack(fill="x")
    tree=ttk.Treeview(root,columns=("title","category"),show="headings")
    tree.heading("title",text="Nazwa");tree.heading("category",text="Kategoria");tree.pack(fill="both",expand=True)
    def refresh(*_):
        tree.delete(*tree.get_children())
        for row in lib.query(kind.get(),term.get()):
            tree.insert("","end",values=(row["title"],row.get("category","")))
    term.trace_add("write",refresh);kind.trace_add("write",refresh);refresh()
    try:root.mainloop()
    finally:lib.close()
if __name__=="__main__":main()
