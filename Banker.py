import random
import datetime
import json
from database import save_history

accounts={}

class Bank:
    def __init__(self,name,uid,password):
        self.name=name
        self.uid=uid
        self.password=password
        self.balance=0
        self.history=[]
        self.block_details={"block_status":False,'attempts':0,'unblock_time':'0-0-0 0:0'}
        time=datetime.datetime.now().strftime("%d-%m-%Y %H:%M").split(" ")
        self.history.append({"date":time[0],
                             "time":time[1],
                             "balance":self.balance,
                             "type":"account created",
                             "amount":0,
                             "note":"Account Created Successfully"
                             })

    @classmethod
    def login(cls,uid,password):
        if uid not in accounts:
            return {'success':False,'msg':'No such User ID','cause':'uid'}
        user=accounts[uid]
        if user.block_details['block_status']:
            now=datetime.datetime.now()
            unblock_time=datetime.datetime.strptime(user.block_details['unblock_time'],"%d-%m-%Y %H:%M")
            if now>=unblock_time:
                user.block_details['attempts']=0
                user.block_details['unblock_time']="0-0-0 0:0"
                user.block_details['block_status']=False
            else:
                return {'success':False,'msg':f"account blocked until\n{unblock_time-now}",'cause':"uid"}

        if password!=user.password:
            user.block_details['attempts']+=1
            save_data()
            if user.block_details['attempts']==3:
                user.block_details['block_status']=True
                user.block_details['attempts']=0
                time=datetime.datetime.now()
                user.block_details['unblock_time']=(time+datetime.timedelta(hours=1)).strftime("%d-%m-%Y %H:%M")
                save_data()
                return {'success':False,
                        'msg':"Account Blocked for 1Hr",
                        'cause':'pass'
                        }
            return {'success':False,'msg':"Wrong Password",'cause':'pass'}
        user.block_details['unblock_time']="0-0-0 0:0"
        user.block_details['attempts']=0
        save_data()
        return {'success':True,'msg':"",'cause':None,'user':user}
    
    @classmethod
    def new_account(cls,name,password):
        if not name.replace(" ","").isalpha():
            return {'success':False,'msg':'Invalid name','cause':'name'}
        if not password:
            return {'success':False,'msg':'Create Password','cause':'pass'}
        uid=str(random.randint(1000,10000))
        while uid in accounts :
            uid=str(random.randint(1000,10000))
        user=Bank(name,uid,password)
        accounts[uid]=user
        save_history(int(uid),name=name,password=password)
        save_data()
        return {'success':True,'msg':"",'cause':None,'user':user    }
    
    def deposit(self,amount):
        if not amount.isdigit():
            return {'success':False,'msg':'Invalid amount'}
        amount=int(amount)
        if amount<=0:
            return {'success':False,'msg':'Invalid amount'}
        self.balance+=amount
        time=datetime.datetime.now().strftime("%d-%m-%Y %H:%M").split(" ")
        self.history.append({"date":time[0],
                             "time":time[1],
                             "amount":amount,
                             "type":"deposit",
                             "balance":self.balance,
                             "note":f"{amount} deposited"
                             })
        save_history(self.uid,amount,self.balance,name=self.name)
        save_data()
        return {'success':True,' sg':f'{amount} Deposited','msg':f"{amount } deposited"}
    
    def withdraw(self,amount):
        amount=self.get_amount(amount)
        if not amount:
            return {'success':False,'msg':'Invalid amount'}
        elif amount==0:
            return {'success':False,'msg':'Not enough Money'}
        self.balance-=amount
        time=datetime.datetime.now().strftime("%d-%m-%Y %H:%M").split(" ")
        self.history.append({"date":time[0],
                             "time":time[1],
                             "amount":amount,
                             "type":"withdraw",
                             "balance":self.balance,
                             "note":f"{amount} withdrawal"
                             })
        save_history(self.uid,0-amount,self.balance,name=self.name)
        save_data()
        return {'success':True,'msg':f'{amount} Withdrawn'}
    
    def transfer(self,amount,rid):
        if rid not in accounts:
            return {'success':False,'msg':f'{rid} no account found'}
        elif rid==self.uid:
            return {'success':False,'msg':'Can not transfer ourself'}
        receiver=accounts[rid]
        amount=self.get_amount(amount)
        if not amount:
            return {'success':False,'msg':'Invalid amount'}
        elif amount==0:
            return {'success':False,'msg':'Not enough Money'}
        self.balance-=amount
        receiver.balance+=amount
        time=datetime.datetime.now().strftime("%d-%m-%Y %H:%M").split(" ")
        self.history.append({"date":time[0],
                             "time":time[1],
                             "amount":amount,
                             "type":"transfer",
                             "balance":self.balance,
                             "note":f"{amount} tranferred to {receiver.name}"
                             })
        receiver.history.append({"date":time[0],
                             "time":time[1],
                             "amount":amount,
                             "type":"received",
                             "balance":receiver.balance,
                             "note":f"{amount} received from {self.name}"
                             })
        save_history(self.uid,0-amount,self.balance,rid,name=self.name,password=receiver.name)
        save_data()
        return {'success':True,'msg':f'{amount} transferred to {receiver.name}'}

    def get_amount(self,amount):
        if not amount.isdigit():
            return False
        amount=int(amount)
        if amount<=0:
            return False
        elif amount>self.balance:
            return 0
        return amount

def load_data():
    try:
        with open("account_details.json",'r') as file:
            data=json.load(file)
            for uid,user_data in data.items():
                user=Bank(user_data['name'],uid,user_data['password'])
                user.balance=user_data['balance']
                user.history=user_data['history']
                accounts[uid]=user
    except Exception as e:
        print(e)

load_data()

def save_data():
    try:
        with open("account_details.json",'w') as file:
            data={}
            for uid,user in accounts.items():
                data[uid]={
                    'name':user.name,
                    'uid':user.uid,
                    'password':user.password,
                    'balance':user.balance,
                    'history':user.history
                }
            json.dump(data,file,indent=4)
    except Exception as e:
        print(e)