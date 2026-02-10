from fastapi import FastAPI, APIRouter, HTTPException
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, ConfigDict
from typing import List, Optional, Literal
import uuid
from datetime import datetime, timezone
import csv
from io import StringIO
from fastapi.responses import StreamingResponse

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

app = FastAPI()
api_router = APIRouter(prefix="/api")

# Models
class Category(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    name: str
    type: Literal["income", "expense"]
    color: str
    icon: str
    is_custom: bool = False
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class CategoryCreate(BaseModel):
    name: str
    type: Literal["income", "expense"]
    color: str
    icon: str
    is_custom: bool = True

class Transaction(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    amount: float
    type: Literal["income", "expense"]
    category_id: str
    category_name: str
    description: str = ""
    date: str
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class TransactionCreate(BaseModel):
    amount: float
    type: Literal["income", "expense"]
    category_id: str
    category_name: str
    description: Optional[str] = ""
    date: str

class BudgetGoal(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    category_id: str
    category_name: str
    limit: float
    period: Literal["monthly", "yearly"]
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class BudgetGoalCreate(BaseModel):
    category_id: str
    category_name: str
    limit: float
    period: Literal["monthly", "yearly"]

class SummaryResponse(BaseModel):
    total_income: float
    total_expense: float
    balance: float
    category_breakdown: dict

# Initialize default categories
@api_router.post("/init")
async def initialize_default_categories():
    existing = await db.categories.count_documents({})
    if existing > 0:
        return {"message": "Categories already initialized"}
    
    default_categories = [
        {"id": str(uuid.uuid4()), "name": "Salary", "type": "income", "color": "#10B981", "icon": "Wallet", "is_custom": False, "created_at": datetime.now(timezone.utc).isoformat()},
        {"id": str(uuid.uuid4()), "name": "Freelance", "type": "income", "color": "#059669", "icon": "Briefcase", "is_custom": False, "created_at": datetime.now(timezone.utc).isoformat()},
        {"id": str(uuid.uuid4()), "name": "Investment", "type": "income", "color": "#34D399", "icon": "TrendingUp", "is_custom": False, "created_at": datetime.now(timezone.utc).isoformat()},
        {"id": str(uuid.uuid4()), "name": "Food & Dining", "type": "expense", "color": "#EF4444", "icon": "Utensils", "is_custom": False, "created_at": datetime.now(timezone.utc).isoformat()},
        {"id": str(uuid.uuid4()), "name": "Transportation", "type": "expense", "color": "#DC2626", "icon": "Car", "is_custom": False, "created_at": datetime.now(timezone.utc).isoformat()},
        {"id": str(uuid.uuid4()), "name": "Entertainment", "type": "expense", "color": "#F87171", "icon": "Film", "is_custom": False, "created_at": datetime.now(timezone.utc).isoformat()},
        {"id": str(uuid.uuid4()), "name": "Shopping", "type": "expense", "color": "#FB923C", "icon": "ShoppingBag", "is_custom": False, "created_at": datetime.now(timezone.utc).isoformat()},
        {"id": str(uuid.uuid4()), "name": "Healthcare", "type": "expense", "color": "#F59E0B", "icon": "Heart", "is_custom": False, "created_at": datetime.now(timezone.utc).isoformat()},
        {"id": str(uuid.uuid4()), "name": "Bills & Utilities", "type": "expense", "color": "#EC4899", "icon": "Receipt", "is_custom": False, "created_at": datetime.now(timezone.utc).isoformat()},
        {"id": str(uuid.uuid4()), "name": "Other", "type": "expense", "color": "#6366F1", "icon": "MoreHorizontal", "is_custom": False, "created_at": datetime.now(timezone.utc).isoformat()},
    ]
    
    await db.categories.insert_many(default_categories)
    return {"message": "Default categories initialized", "count": len(default_categories)}

# Category endpoints
@api_router.get("/categories", response_model=List[Category])
async def get_categories():
    categories = await db.categories.find({}, {"_id": 0}).to_list(1000)
    for cat in categories:
        if isinstance(cat.get('created_at'), str):
            cat['created_at'] = datetime.fromisoformat(cat['created_at'])
    return categories

@api_router.post("/categories", response_model=Category)
async def create_category(category: CategoryCreate):
    cat_obj = Category(**category.model_dump())
    doc = cat_obj.model_dump()
    doc['created_at'] = doc['created_at'].isoformat()
    await db.categories.insert_one(doc)
    return cat_obj

@api_router.delete("/categories/{category_id}")
async def delete_category(category_id: str):
    result = await db.categories.delete_one({"id": category_id, "is_custom": True})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Category not found or cannot be deleted")
    return {"message": "Category deleted"}

# Transaction endpoints
@api_router.get("/transactions", response_model=List[Transaction])
async def get_transactions(start_date: Optional[str] = None, end_date: Optional[str] = None):
    query = {}
    if start_date and end_date:
        query["date"] = {"$gte": start_date, "$lte": end_date}
    
    transactions = await db.transactions.find(query, {"_id": 0}).sort("date", -1).to_list(1000)
    for trans in transactions:
        if isinstance(trans.get('created_at'), str):
            trans['created_at'] = datetime.fromisoformat(trans['created_at'])
    return transactions

@api_router.post("/transactions", response_model=Transaction)
async def create_transaction(transaction: TransactionCreate):
    trans_obj = Transaction(**transaction.model_dump())
    doc = trans_obj.model_dump()
    doc['created_at'] = doc['created_at'].isoformat()
    await db.transactions.insert_one(doc)
    return trans_obj

@api_router.delete("/transactions/{transaction_id}")
async def delete_transaction(transaction_id: str):
    result = await db.transactions.delete_one({"id": transaction_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Transaction not found")
    return {"message": "Transaction deleted"}

# Budget goal endpoints
@api_router.get("/budget-goals", response_model=List[BudgetGoal])
async def get_budget_goals():
    goals = await db.budget_goals.find({}, {"_id": 0}).to_list(1000)
    for goal in goals:
        if isinstance(goal.get('created_at'), str):
            goal['created_at'] = datetime.fromisoformat(goal['created_at'])
    return goals

@api_router.post("/budget-goals", response_model=BudgetGoal)
async def create_budget_goal(goal: BudgetGoalCreate):
    existing = await db.budget_goals.find_one({"category_id": goal.category_id, "period": goal.period}, {"_id": 0})
    if existing:
        await db.budget_goals.update_one(
            {"category_id": goal.category_id, "period": goal.period},
            {"$set": {"limit": goal.limit, "category_name": goal.category_name}}
        )
        existing['limit'] = goal.limit
        existing['category_name'] = goal.category_name
        if isinstance(existing.get('created_at'), str):
            existing['created_at'] = datetime.fromisoformat(existing['created_at'])
        return BudgetGoal(**existing)
    
    goal_obj = BudgetGoal(**goal.model_dump())
    doc = goal_obj.model_dump()
    doc['created_at'] = doc['created_at'].isoformat()
    await db.budget_goals.insert_one(doc)
    return goal_obj

@api_router.delete("/budget-goals/{goal_id}")
async def delete_budget_goal(goal_id: str):
    result = await db.budget_goals.delete_one({"id": goal_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Budget goal not found")
    return {"message": "Budget goal deleted"}

# Analytics endpoint
@api_router.get("/summary", response_model=SummaryResponse)
async def get_summary(start_date: Optional[str] = None, end_date: Optional[str] = None):
    query = {}
    if start_date and end_date:
        query["date"] = {"$gte": start_date, "$lte": end_date}
    
    transactions = await db.transactions.find(query, {"_id": 0}).to_list(10000)
    
    total_income = sum(t['amount'] for t in transactions if t['type'] == 'income')
    total_expense = sum(t['amount'] for t in transactions if t['type'] == 'expense')
    balance = total_income - total_expense
    
    category_breakdown = {}
    for trans in transactions:
        cat_name = trans['category_name']
        if cat_name not in category_breakdown:
            category_breakdown[cat_name] = {'income': 0, 'expense': 0, 'type': trans['type']}
        category_breakdown[cat_name][trans['type']] += trans['amount']
    
    return SummaryResponse(
        total_income=total_income,
        total_expense=total_expense,
        balance=balance,
        category_breakdown=category_breakdown
    )

# Export endpoint
@api_router.get("/export/csv")
async def export_csv(start_date: Optional[str] = None, end_date: Optional[str] = None):
    query = {}
    if start_date and end_date:
        query["date"] = {"$gte": start_date, "$lte": end_date}
    
    transactions = await db.transactions.find(query, {"_id": 0}).sort("date", -1).to_list(10000)
    
    output = StringIO()
    writer = csv.writer(output)
    writer.writerow(['Date', 'Type', 'Category', 'Description', 'Amount'])
    
    for trans in transactions:
        writer.writerow([
            trans['date'],
            trans['type'].capitalize(),
            trans['category_name'],
            trans.get('description', ''),
            f"{trans['amount']:.2f}"
        ])
    
    output.seek(0)
    return StreamingResponse(
        iter([output.getvalue()]),
        media_type="text/csv",
        headers={"Content-Disposition": "attachment; filename=budget_export.csv"}
    )

app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()