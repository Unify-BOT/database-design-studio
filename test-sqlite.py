"""生成されたSQLite SQLをメモリ内DBで実行し、外部キーなどを検証する。実DBへ接続しない。"""
import json
import sqlite3
import subprocess
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parent
def sql_for(code):
    return subprocess.check_output(["node","-e","const D=require('./schema.js');"+code],cwd=ROOT,text=True,encoding="utf-8")

class SQLiteTests(unittest.TestCase):
    def test_sample(self):
        sql = sql_for("const m=D.sample();m.dialect='sqlite';process.stdout.write(D.compile(m).sql)")
        with sqlite3.connect(":memory:") as con:
            con.executescript(sql)
            self.assertEqual(con.execute("PRAGMA foreign_keys").fetchone()[0],1)
            con.execute("INSERT INTO customers (name,email) VALUES (?,?)",("架空","sample@example.com"))
            con.execute("INSERT INTO orders (customer_id) VALUES (1)")
            self.assertEqual(con.execute("SELECT id,total,created_at FROM orders").fetchone()[:2],(1,0))
            with self.assertRaises(sqlite3.IntegrityError):
                con.execute("INSERT INTO orders (customer_id) VALUES (999)")
            with self.assertRaises(sqlite3.IntegrityError):
                con.execute("DELETE FROM customers WHERE id=1")
            with self.assertRaises(sqlite3.IntegrityError):
                con.execute("INSERT INTO customers (name,email) VALUES (?,?)",("重複","sample@example.com"))
            self.assertTrue(con.execute("PRAGMA index_list(orders)").fetchall())
    def test_cascade(self):
        sql=sql_for("const m=D.sample();m.dialect='sqlite';m.relations[0].onDelete='cascade';process.stdout.write(D.compile(m).sql)")
        with sqlite3.connect(":memory:") as con:
            con.executescript(sql)
            con.execute("INSERT INTO customers(name,email) VALUES('例','a')")
            con.execute("INSERT INTO orders(customer_id) VALUES(1)")
            con.execute("DELETE FROM customers WHERE id=1")
            self.assertEqual(con.execute("SELECT count(*) FROM orders").fetchone()[0],0)
    def test_cycles_and_quoted_identifiers(self):
        sql=sql_for("""const m=D.sample();m.dialect='sqlite';m.tables[0].name='顧客 "表"';m.tables[0].columns.push({id:'c8',name:'last_order',type:'integer',pk:false,nullable:true,unique:false,index:false,auto:false,defaultKind:'none',defaultValue:''});m.relations.push({id:'r2',fromTable:'t1',fromColumn:'c8',toTable:'t2',toColumn:'c4',onDelete:'setnull'});process.stdout.write(D.compile(m).sql)""")
        with sqlite3.connect(":memory:") as con:
            con.executescript(sql)
            con.execute('INSERT INTO "顧客 ""表"""(name,email) VALUES(?,?)',("架空","a"))
            con.execute("INSERT INTO orders(customer_id) VALUES(1)")
            con.execute('UPDATE "顧客 ""表""" SET last_order=1 WHERE id=1')
            con.execute("DELETE FROM orders WHERE id=1")
            self.assertIsNone(con.execute('SELECT last_order FROM "顧客 ""表"""').fetchone()[0])

if __name__=="__main__": unittest.main(verbosity=2)
