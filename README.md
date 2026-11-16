# Bank Program UI

A desktop multi-user banking application built with **Python**, featuring a graphical user interface powered by **PyQt5** and persistent local data storage managed via **JSON**.

---

## Features

* **Multi-User Account Management:** Create and log into independent user accounts with isolated balances and records.
* **PyQt5 Graphical Interface:** Desktop GUI (`ui.py`) for seamless navigation between login, account creation, and banking dashboards.
* **Core Banking Operations:**
  * **Deposit:** Add funds with instant balance updates.
  * **Withdraw:** Deduct funds with validation to prevent overdrafts.
  * **Transfer:** Move money between registered user accounts.
* **Transaction Logging:** Automatically records account activities and balance updates.
* **JSON Data Persistence:** Stores user credentials, balances, and transaction histories in local JSON files for lightweight, human-readable storage across sessions.

---

## Tech Stack

* **Language:** Python 3.x
* **GUI Framework:** PyQt5
* **Data Storage:** JSON (`json` standard library)

---

## Project Structure

```text
Bank-Program-UI/
│
├── main.py         # Application entry point
├── Banker.py       # Core banking logic & JSON data management
├── ui.py           # PyQt5 user interface classes and layouts
└── README.md       # Project documentation