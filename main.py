from PyQt5.QtWidgets import *
from ui import LoginWindow
import sys
from database import create_table

def main():
    app=QApplication(sys.argv)
    window=LoginWindow()
    window.show()
    sys.exit(app.exec_())

if __name__=="__main__":
    create_table()
    main()