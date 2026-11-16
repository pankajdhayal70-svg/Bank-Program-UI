from PyQt5.QtWidgets import *
from Banker import Bank

# Shared dark stylesheet for the UI
STYLESHEET = """
QWidget {
    background: #121212;
    color: #e0e0e0;
    font-family: 'Segoe UI', Roboto, Arial;
    font-size: 11pt;
}
QTabWidget::pane {
    border: 1px solid #2a2a2a;
    background: #181818;
    border-radius: 8px;
}
QTabBar::tab {
    background: transparent;
    color: #cfcfcf;
    padding: 8px 14px;
    margin: 2px;
    border-radius: 6px;
}
QTabBar::tab:selected {
    background: #202020;
    color: #ffffff;
}
QLineEdit {
    border: 1px solid #2a2a2a;
    border-radius: 6px;
    padding: 6px;
    background: #1e1e1e;
    color: #e8e8e8;
}
QPushButton {
    background: #2b7cff;
    color: #ffffff;
    border-radius: 6px;
    padding: 6px;
    min-height: 30px;
}
QPushButton:hover { background: #246fcc; }
QPushButton:pressed { background: #1f57a3; }
QLabel { color: #e0e0e0; }
QHeaderView::section { background: #212121; color: #e0e0e0; padding: 4px; }
QTableWidget { background: #141414; gridline-color: #2a2a2a; }
QTableWidget::item { color: #e8e8e8; }
"""

class LoginWindow(QWidget):
    def __init__(self):
        super().__init__()
        self.setWindowTitle("Login")
        self.setStyleSheet(STYLESHEET)
        self.setFixedSize(400,200)
        self.uid_input=QLineEdit()
        self.uid_input.setPlaceholderText("User ID")
        self.pass_input=QLineEdit()
        self.pass_input.setPlaceholderText("Password")
        self.pass_input.setEchoMode(QLineEdit.Password)
        self.msg_label=QLabel("")
        self.msg_label.setObjectName("msg")
        self.login_btn=QPushButton("Login")
        self.create_btn=QPushButton("Create Account")
        layout=QVBoxLayout()
        layout.addWidget(self.uid_input)
        layout.addWidget(self.pass_input)
        layout.addWidget(self.msg_label)
        layout.addWidget(self.login_btn)
        layout.addWidget(self.create_btn)
        self.setLayout(layout)
        self.login_btn.clicked.connect(self.login)
        self.create_btn.clicked.connect(self.new_user)

    def login(self):
        uid=self.uid_input.text()
        password=self.pass_input.text()
        res=Bank.login(uid,password)
        if not res['success']:
            self.msg_label.setText(res['msg'])
            self.msg_label.setStyleSheet('color: #ff6b6b;')
            if res['cause']=='uid':
                self.uid_input.clear()
                self.pass_input.clear()
            else:
                self.pass_input.clear()
            return
        self.bank_window=BankWindow(res['user'])
        self.close()
        self.bank_window.show()

    def new_user(self):
        self.create_window=CreateAccount()
        self.close()
        self.create_window.show()

class BankWindow(QWidget):
    def __init__(self,user,nuid=""):
        super().__init__()
        self.user=user
        self.nuid=nuid
        self.setWindowTitle("Bank")
        self.setStyleSheet(STYLESHEET)
        self.setMinimumSize(560,420)
        self.tabs=QTabWidget()
        self.tabs.addTab(self.home_tab(),"Home")
        self.tabs.addTab(self.transfer_tab(),"Transfer")
        self.tabs.addTab(self.history_tab(),"History")
        layout=QVBoxLayout()
        layout.addWidget(self.tabs)
        self.setLayout(layout)

    def home_tab(self):
        tab=QWidget()
        self.home_bal_label=QLabel(f"Balance : {self.user.balance}")
        self.home_name_label=QLabel(f"Name : {self.user.name}")
        self.home_uid_label=QLabel(f"UID : {self.user.uid}")
        self.home_amount_input=QLineEdit()
        self.home_amount_input.setPlaceholderText("Amount")
        self.home_msg_label=QLabel(self.nuid)
        self.home_msg_label.setObjectName("msg")
        self.home_deposit_btn=QPushButton("Deposit")
        self.home_withdraw_btn=QPushButton("Withdraw")
        self.home_logout_btn=QPushButton("Logout")
        layout=QGridLayout()
        layout.addWidget(self.home_name_label,0,0)
        layout.addWidget(self.home_uid_label,0,1)
        layout.addWidget(self.home_bal_label,1,0,1,2)
        layout.addWidget(self.home_amount_input,2,0,1,2)
        layout.addWidget(self.home_msg_label,3,0,1,2)
        layout.addWidget(self.home_deposit_btn,4,0,1,2)
        layout.addWidget(self.home_withdraw_btn,5,0,1,2)
        layout.addWidget(self.home_logout_btn,6,0,1,2)
        tab.setLayout(layout)

        self.home_deposit_btn.clicked.connect(self.deposit)
        self.home_withdraw_btn.clicked.connect(self.withdraw)
        self.home_logout_btn.clicked.connect(self.logout)

        return tab

    def transfer_tab(self):
        tab=QWidget()
        self.tr_bal_label=QLabel(f"Balance : {self.user.balance}")
        self.tr_amount_input=QLineEdit()
        self.tr_amount_input.setPlaceholderText("Amount")
        self.tr_msg_label=QLabel("")
        self.tr_msg_label.setObjectName("msg")
        self.tr_rid_input=QLineEdit()
        self.tr_rid_input.setPlaceholderText("Receiver Id")
        self.tr_transfer_btn=QPushButton("Transfer")
        layout=QVBoxLayout()
        layout.addWidget(self.tr_bal_label)
        layout.addWidget(self.tr_amount_input)
        layout.addWidget(self.tr_rid_input)
        layout.addWidget(self.tr_msg_label)
        layout.addWidget(self.tr_transfer_btn)
        tab.setLayout(layout)

        self.tr_transfer_btn.clicked.connect(self.transfer)

        return tab
    
    def history_tab(self):
        tab=QWidget()
        self.table=QTableWidget()
        self.table.setColumnCount(4)
        self.table.setHorizontalHeaderLabels(["Date","Time","Amount","Note"])
        self.table.horizontalHeader().setStretchLastSection(True)
        from PyQt5.QtWidgets import QHeaderView
        self.table.horizontalHeader().setSectionResizeMode(QHeaderView.ResizeToContents)
        self.history_refresh_btn=QPushButton("Refresh")
        layout=QVBoxLayout()
        layout.addWidget(self.table)
        layout.addWidget(self.history_refresh_btn)
        tab.setLayout(layout)
        self.history()
        self.history_refresh_btn.clicked.connect(self.history)
        return tab

    def deposit(self):
        amount=self.home_amount_input.text()
        res=self.user.deposit(amount)
        if not res['success']:
            self.home_msg_label.setText(res['msg'])
            self.home_msg_label.setStyleSheet('color: #ff6b6b;')
            self.home_amount_input.clear()
            return
        self.home_amount_input.clear()
        self.home_msg_label.setText(res['msg'])
        self.home_msg_label.setStyleSheet('color: #2ecc71;')
        self.home_bal_label.setText(f"Balance : {self.user.balance}")
        self.tr_bal_label.setText(f"Balance : {self.user.balance}")

    def withdraw(self):
        amount=self.home_amount_input.text()
        res=self.user.withdraw(amount)
        if not res['success']:
            self.home_msg_label.setText(res['msg'])
            self.home_msg_label.setStyleSheet('color: #ff6b6b;')
            self.home_amount_input.clear()
            return
        self.home_msg_label.setText(res['msg'])
        self.home_msg_label.setStyleSheet('color: #ff6b6b;')
        self.home_bal_label.setText(f"Balance : {self.user.balance}")
        self.tr_bal_label.setText(f"Balance : {self.user.balance}")
        self.home_amount_input.clear()

    def transfer(self):
        amount=self.tr_amount_input.text()
        rid=self.tr_rid_input.text()
        res=self.user.transfer(amount,rid)
        if not res['success']:
            self.tr_msg_label.setText(res['msg'])
            self.tr_msg_label.setStyleSheet('color: #ff6b6b;')
            return
        self.tr_msg_label.setText(res['msg'])
        self.tr_msg_label.setStyleSheet('color: #2ecc71;')
        self.tr_bal_label.setText(f"Balance : {self.user.balance}")
        self.home_bal_label.setText(f"Balance : {self.user.balance}")
        self.tr_amount_input.clear()
        self.tr_rid_input.clear()

    def history(self):
        self.table.setRowCount(len(self.user.history))
        
        for i,h in enumerate(self.user.history):
            self.table.setItem(i,0,QTableWidgetItem(h['date']))
            self.table.setItem(i,1,QTableWidgetItem(h['time']))
            self.table.setItem(i,2,QTableWidgetItem(str(h['amount'])))
            self.table.setItem(i,3,QTableWidgetItem(h['note']))
        self.table.resizeColumnsToContents()
                
    def logout(self):
        self.login=LoginWindow()
        self.close()
        self.login.show()


class CreateAccount(QWidget):
    def __init__(self):
        super().__init__()
        self.setWindowTitle("Creating Account")
        self.setStyleSheet(STYLESHEET)
        self.setFixedSize(360,220)
        self.name_input=QLineEdit()
        self.name_input.setPlaceholderText("Name")
        self.pass_input=QLineEdit()
        self.pass_input.setPlaceholderText("Password")
        self.pass_input.setEchoMode(QLineEdit.Password)
        self.msg_label=QLabel("")
        self.msg_label.setObjectName("msg")
        self.create_btn=QPushButton("Create")
        self.back_btn=QPushButton("Back")
        layout=QVBoxLayout()
        layout.addWidget(self.name_input)
        layout.addWidget(self.pass_input)
        layout.addWidget(self.msg_label)
        layout.addWidget(self.create_btn)
        layout.addWidget(self.back_btn)
        self.setLayout(layout)
        self.create_btn.clicked.connect(self.new_user)
        self.back_btn.clicked.connect(self.back)

    def new_user(self):
        name=self.name_input.text()
        password=self.pass_input.text()
        res=Bank.new_account(name,password)
        if not res['success']:
            self.msg_label.setText(res['msg'])
            if res['cause']=='name':
                self.name_input.clear()
            else:
                self.pass_input.clear()
            return
        user=res['user']
        self.bank=BankWindow(user,f'Account created successfully\nuid : {user.uid}')
        self.close()
        self.bank.show()

    def back(self):
        self.login=LoginWindow()
        self.close()
        self.login.show()