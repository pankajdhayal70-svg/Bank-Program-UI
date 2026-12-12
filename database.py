import sqlite3

def create_table():
    with sqlite3.connect("database.db") as conn:
        c=conn.cursor()
        c.execute("""
            CREATE TABLE IF NOT EXISTS details(
                Uid INTEGER PRIMARY KEY,
                Created DATETIME DEFAULT CURRENT_TIMESTAMP,
                Name TEXT,
                Password Text,
                Balance INTEGER DEFAULT 0
            )
        """)

        c.execute("""
            CREATE TABLE IF NOT EXISTS history(
                No INTEGER PRIMARY KEY AUTOINCREMENT,
                Uid INTEGER NOT NULL,
                Date DATETIME DEFAULT CURRENT_TIMESTAMP,
                Name TEXT,
                Amount INTEGER,
                Balance INTEGER,
                Ruid INTEGER
            )
        """)

        conn.commit()

def save_history(uid,amount=None,balance=None,ruid=None,name=None,password=None):
    with sqlite3.connect("database.db") as conn:
        c=conn.cursor()
        c.execute("SELECT Uid from details WHERE uid=?",(uid,))
        res=c.fetchone()
        if not res:
            with sqlite3.connect("database.db") as conn:
                c=conn.cursor()
                c.execute("""
                    INSERT INTO details
                    (Uid,Name,Password)
                    VALUES
                    (?,?,?)
                """,(uid,name,password))
                conn.commit()
            return

        with sqlite3.connect("database.db") as conn:
            c=conn.cursor()
            c.execute("""
                INSERT INTO history
                (Uid,Name,Amount,Balance,Ruid)
                VALUES
                (?,?,?,?,?)
            """,(uid,name,amount,balance,ruid))

            if not ruid==None:
                c=conn.cursor()
                c.execute("""
                INSERT INTO history
                (Uid,Name,Amount,Balance,Ruid)
                VALUES
                (?,?,?,?,?)
                """,(ruid,password,0-amount,balance,uid))
            conn.commit()                