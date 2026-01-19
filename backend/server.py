from fastapi import FastAPI, APIRouter, HTTPException, Depends, status, UploadFile, File
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from fastapi.responses import StreamingResponse, FileResponse
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, ConfigDict, EmailStr
from typing import List, Optional, Dict, Any
import uuid
from datetime import datetime, timezone, timedelta
import jwt
from passlib.context import CryptContext
from reportlab.lib.pagesizes import A4
from reportlab.lib import colors
from reportlab.platypus import SimpleDocTemplate, Table, TableStyle, Paragraph, Spacer, Image
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.units import inch
from reportlab.pdfgen import canvas
from io import BytesIO
import base64

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# Security
pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")
security = HTTPBearer()
SECRET_KEY = os.environ.get('SECRET_KEY', 'your-secret-key-change-in-production')
ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = 1440

# Create the main app
app = FastAPI()
api_router = APIRouter(prefix="/api")

# ============= MODELS =============

# User Models
class UserBase(BaseModel):
    email: EmailStr
    full_name: str
    role: str  # super_admin, admin, coach, accountant, staff
    phone: Optional[str] = None
    active: bool = True

class UserCreate(UserBase):
    password: str

class UserLogin(BaseModel):
    email: EmailStr
    password: str

class UserResponse(UserBase):
    id: str
    created_at: str

class TokenResponse(BaseModel):
    access_token: str
    token_type: str
    user: UserResponse

# Club Models
class ClubBase(BaseModel):
    name: str
    city: str
    country: str = "Maroc"
    logo: Optional[str] = None
    description: Optional[str] = None

class ClubCreate(ClubBase):
    pass

class ClubResponse(ClubBase):
    id: str
    created_at: str

# Team Models
class TeamBase(BaseModel):
    name: str
    category: str  # U6, U8, U10, U12, U14, U16
    club_id: str
    coach_id: Optional[str] = None
    season: str
    training_schedule: Optional[Dict[str, Any]] = None

class TeamCreate(TeamBase):
    pass

class TeamResponse(TeamBase):
    id: str
    created_at: str
    club_name: Optional[str] = None
    coach_name: Optional[str] = None
    player_count: int = 0

# Player Models
class PlayerBase(BaseModel):
    first_name: str
    last_name: str
    birth_date: str
    birth_place: str
    nationality: str = "Marocaine"
    parent_name: str
    parent_phone: str
    parent_email: Optional[EmailStr] = None
    address: Optional[str] = None
    team_id: Optional[str] = None
    position: Optional[str] = None
    jersey_number: Optional[int] = None
    photo: Optional[str] = None
    medical_info: Optional[str] = None
    status: str = "active"  # active, injured, suspended, transferred

class PlayerCreate(PlayerBase):
    pass

class PlayerResponse(PlayerBase):
    id: str
    created_at: str
    team_name: Optional[str] = None

# Contract Models
class ContractBase(BaseModel):
    player_id: str
    start_date: str
    end_date: str
    monthly_fee: float
    contract_type: str  # seasonal, monthly
    notes: Optional[str] = None

class ContractCreate(ContractBase):
    pass

class ContractResponse(ContractBase):
    id: str
    created_at: str
    player_name: Optional[str] = None

# Transfer Models
class TransferBase(BaseModel):
    player_id: str
    from_team_id: Optional[str] = None
    to_team_id: str
    transfer_date: str
    reason: Optional[str] = None
    approved_by: Optional[str] = None

class TransferCreate(TransferBase):
    pass

class TransferResponse(TransferBase):
    id: str
    created_at: str
    player_name: Optional[str] = None
    from_team_name: Optional[str] = None
    to_team_name: Optional[str] = None

# Match Models
class MatchBase(BaseModel):
    title: str
    team_id: str
    opponent: str
    match_date: str
    match_time: str
    location: str
    competition: Optional[str] = None
    match_type: str  # friendly, league, cup, tournament
    home_away: str  # home, away
    result: Optional[str] = None  # 3-0, 1-1, etc
    status: str = "scheduled"  # scheduled, ongoing, finished, cancelled

class MatchCreate(MatchBase):
    pass

class MatchResponse(MatchBase):
    id: str
    created_at: str
    team_name: Optional[str] = None

# Payment Models
class PaymentBase(BaseModel):
    player_id: str
    amount: float
    payment_date: str
    payment_method: str  # cash, bank_transfer, card
    month: str  # 2025-01
    season: str
    status: str = "completed"
    notes: Optional[str] = None
    created_by: str

class PaymentCreate(PaymentBase):
    pass

class PaymentResponse(PaymentBase):
    id: str
    created_at: str
    player_name: Optional[str] = None
    invoice_number: Optional[str] = None

# Settings Models
class AcademySettingsBase(BaseModel):
    academy_name: str
    logo: Optional[str] = None
    address: str
    city: str
    country: str
    phone: str
    email: EmailStr
    currency: str = "MAD"
    default_language: str = "fr"

class AcademySettingsResponse(AcademySettingsBase):
    id: str

class FieldBase(BaseModel):
    name: str
    location: str
    map_link: Optional[str] = None
    capacity: Optional[int] = None

class FieldCreate(FieldBase):
    pass

class FieldResponse(FieldBase):
    id: str

class SeasonBase(BaseModel):
    name: str  # 2024-2025
    start_date: str
    end_date: str
    is_current: bool = False

class SeasonCreate(SeasonBase):
    pass

class SeasonResponse(SeasonBase):
    id: str

class PricingBase(BaseModel):
    category: str  # U6, U8, U10, U12, U14, U16
    monthly_fee: float
    registration_fee: float
    season: str

class PricingCreate(PricingBase):
    pass

class PricingResponse(PricingBase):
    id: str

class NotificationTemplateBase(BaseModel):
    name: str
    type: str  # payment_reminder, training_reminder, match_callup, etc
    channel: str  # sms, email, whatsapp
    language: str  # fr, ar
    subject: Optional[str] = None
    content: str

class NotificationTemplateCreate(NotificationTemplateBase):
    pass

class NotificationTemplateResponse(NotificationTemplateBase):
    id: str

class NotificationSend(BaseModel):
    template_id: str
    recipient_ids: List[str]  # player_ids or parent_ids
    variables: Optional[Dict[str, str]] = None

# Audit Log
class AuditLogBase(BaseModel):
    user_id: str
    action: str
    entity_type: str
    entity_id: str
    details: Optional[Dict[str, Any]] = None
    timestamp: str

class AuditLogResponse(AuditLogBase):
    id: str
    user_name: Optional[str] = None

# Dashboard Stats
class DashboardStats(BaseModel):
    total_players: int
    total_teams: int
    total_matches_upcoming: int
    total_payments_this_month: float
    unpaid_count: int
    recent_activities: List[Dict[str, Any]]

# ============= UTILITIES =============

def verify_password(plain_password: str, hashed_password: str) -> bool:
    return pwd_context.verify(plain_password, hashed_password)

def get_password_hash(password: str) -> str:
    return pwd_context.hash(password)

def create_access_token(data: dict, expires_delta: Optional[timedelta] = None):
    to_encode = data.copy()
    if expires_delta:
        expire = datetime.now(timezone.utc) + expires_delta
    else:
        expire = datetime.now(timezone.utc) + timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    to_encode.update({"exp": expire})
    encoded_jwt = jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)
    return encoded_jwt

async def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security)):
    try:
        token = credentials.credentials
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        user_id: str = payload.get("sub")
        if user_id is None:
            raise HTTPException(status_code=401, detail="Invalid authentication credentials")
        
        user = await db.users.find_one({"id": user_id}, {"_id": 0})
        if user is None:
            raise HTTPException(status_code=401, detail="User not found")
        return user
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token expired")
    except jwt.JWTError:
        raise HTTPException(status_code=401, detail="Could not validate credentials")

def check_permission(user: dict, required_roles: List[str]):
    if user["role"] not in required_roles:
        raise HTTPException(status_code=403, detail="Not enough permissions")

async def log_audit(user_id: str, action: str, entity_type: str, entity_id: str, details: Optional[Dict] = None):
    log = {
        "id": str(uuid.uuid4()),
        "user_id": user_id,
        "action": action,
        "entity_type": entity_type,
        "entity_id": entity_id,
        "details": details or {},
        "timestamp": datetime.now(timezone.utc).isoformat()
    }
    await db.audit_logs.insert_one(log)

def generate_invoice_pdf(payment_data: dict, player_data: dict, academy_settings: dict) -> BytesIO:
    buffer = BytesIO()
    doc = SimpleDocTemplate(buffer, pagesize=A4)
    elements = []
    styles = getSampleStyleSheet()
    
    # Title
    title_style = ParagraphStyle(
        'CustomTitle',
        parent=styles['Heading1'],
        fontSize=24,
        textColor=colors.HexColor('#15803d'),
        spaceAfter=30,
        alignment=1
    )
    elements.append(Paragraph(academy_settings.get('academy_name', 'TOUZANI ELITE ACADEMY'), title_style))
    elements.append(Spacer(1, 0.3*inch))
    
    # Invoice Info
    info_data = [
        ['Facture N°:', payment_data.get('invoice_number', 'N/A')],
        ['Date:', payment_data.get('payment_date', '')],
        ['Joueur:', player_data.get('first_name', '') + ' ' + player_data.get('last_name', '')],
        ['Parent:', player_data.get('parent_name', '')],
        ['Mois:', payment_data.get('month', '')],
        ['Saison:', payment_data.get('season', '')],
    ]
    
    info_table = Table(info_data, colWidths=[2*inch, 4*inch])
    info_table.setStyle(TableStyle([
        ('BACKGROUND', (0, 0), (0, -1), colors.HexColor('#f1f5f9')),
        ('TEXTCOLOR', (0, 0), (-1, -1), colors.black),
        ('ALIGN', (0, 0), (-1, -1), 'LEFT'),
        ('FONTNAME', (0, 0), (0, -1), 'Helvetica-Bold'),
        ('FONTSIZE', (0, 0), (-1, -1), 11),
        ('BOTTOMPADDING', (0, 0), (-1, -1), 12),
        ('GRID', (0, 0), (-1, -1), 1, colors.grey)
    ]))
    elements.append(info_table)
    elements.append(Spacer(1, 0.5*inch))
    
    # Payment Details
    payment_data_table = [
        ['Description', 'Montant'],
        ['Frais mensuel', f"{payment_data.get('amount', 0):.2f} MAD"],
    ]
    
    payment_table = Table(payment_data_table, colWidths=[4*inch, 2*inch])
    payment_table.setStyle(TableStyle([
        ('BACKGROUND', (0, 0), (-1, 0), colors.HexColor('#15803d')),
        ('TEXTCOLOR', (0, 0), (-1, 0), colors.whitesmoke),
        ('ALIGN', (0, 0), (-1, -1), 'LEFT'),
        ('FONTNAME', (0, 0), (-1, 0), 'Helvetica-Bold'),
        ('FONTSIZE', (0, 0), (-1, 0), 12),
        ('BOTTOMPADDING', (0, 0), (-1, -1), 12),
        ('BACKGROUND', (0, 1), (-1, -1), colors.beige),
        ('GRID', (0, 0), (-1, -1), 1, colors.black)
    ]))
    elements.append(payment_table)
    elements.append(Spacer(1, 0.3*inch))
    
    # Total
    total_style = ParagraphStyle(
        'Total',
        parent=styles['Normal'],
        fontSize=14,
        textColor=colors.HexColor('#15803d'),
        alignment=2
    )
    elements.append(Paragraph(f"<b>Total: {payment_data.get('amount', 0):.2f} MAD</b>", total_style))
    elements.append(Spacer(1, 0.5*inch))
    
    # Footer
    footer_style = ParagraphStyle(
        'Footer',
        parent=styles['Normal'],
        fontSize=9,
        textColor=colors.grey,
        alignment=1
    )
    elements.append(Paragraph(f"Méthode de paiement: {payment_data.get('payment_method', 'N/A')}", footer_style))
    elements.append(Paragraph(f"{academy_settings.get('address', '')} - {academy_settings.get('phone', '')}", footer_style))
    
    doc.build(elements)
    buffer.seek(0)
    return buffer

# ============= ROUTES =============

# Auth Routes
@api_router.post("/auth/register", response_model=UserResponse)
async def register_user(user: UserCreate, current_user: dict = Depends(get_current_user)):
    check_permission(current_user, ["super_admin", "admin"])
    
    # Check if user exists
    existing = await db.users.find_one({"email": user.email}, {"_id": 0})
    if existing:
        raise HTTPException(status_code=400, detail="Email already registered")
    
    user_dict = user.model_dump()
    user_dict["id"] = str(uuid.uuid4())
    user_dict["password"] = get_password_hash(user_dict["password"])
    user_dict["created_at"] = datetime.now(timezone.utc).isoformat()
    
    await db.users.insert_one(user_dict)
    await log_audit(current_user["id"], "CREATE", "user", user_dict["id"])
    
    user_dict.pop("password")
    return user_dict

@api_router.post("/auth/login", response_model=TokenResponse)
async def login(credentials: UserLogin):
    user = await db.users.find_one({"email": credentials.email}, {"_id": 0})
    if not user or not verify_password(credentials.password, user["password"]):
        raise HTTPException(status_code=401, detail="Incorrect email or password")
    
    if not user.get("active", True):
        raise HTTPException(status_code=403, detail="Account is deactivated")
    
    access_token = create_access_token(data={"sub": user["id"]})
    user_response = {k: v for k, v in user.items() if k != "password"}
    
    return {
        "access_token": access_token,
        "token_type": "bearer",
        "user": user_response
    }

@api_router.get("/auth/me", response_model=UserResponse)
async def get_me(current_user: dict = Depends(get_current_user)):
    return current_user

@api_router.post("/auth/forgot-password")
async def forgot_password(email: EmailStr):
    user = await db.users.find_one({"email": email}, {"_id": 0})
    if not user:
        return {"message": "If email exists, reset link will be sent"}
    
    # TODO: Implement email sending
    return {"message": "Password reset link sent (simulation)"}

# Club Routes
@api_router.post("/clubs", response_model=ClubResponse)
async def create_club(club: ClubCreate, current_user: dict = Depends(get_current_user)):
    check_permission(current_user, ["super_admin", "admin"])
    
    club_dict = club.model_dump()
    club_dict["id"] = str(uuid.uuid4())
    club_dict["created_at"] = datetime.now(timezone.utc).isoformat()
    
    await db.clubs.insert_one(club_dict)
    await log_audit(current_user["id"], "CREATE", "club", club_dict["id"])
    
    return club_dict

@api_router.get("/clubs", response_model=List[ClubResponse])
async def get_clubs(current_user: dict = Depends(get_current_user)):
    clubs = await db.clubs.find({}, {"_id": 0}).to_list(1000)
    return clubs

@api_router.get("/clubs/{club_id}", response_model=ClubResponse)
async def get_club(club_id: str, current_user: dict = Depends(get_current_user)):
    club = await db.clubs.find_one({"id": club_id}, {"_id": 0})
    if not club:
        raise HTTPException(status_code=404, detail="Club not found")
    return club

@api_router.put("/clubs/{club_id}", response_model=ClubResponse)
async def update_club(club_id: str, club: ClubCreate, current_user: dict = Depends(get_current_user)):
    check_permission(current_user, ["super_admin", "admin"])
    
    existing = await db.clubs.find_one({"id": club_id}, {"_id": 0})
    if not existing:
        raise HTTPException(status_code=404, detail="Club not found")
    
    club_dict = club.model_dump()
    await db.clubs.update_one({"id": club_id}, {"$set": club_dict})
    await log_audit(current_user["id"], "UPDATE", "club", club_id)
    
    existing.update(club_dict)
    return existing

@api_router.delete("/clubs/{club_id}")
async def delete_club(club_id: str, current_user: dict = Depends(get_current_user)):
    check_permission(current_user, ["super_admin", "admin"])
    
    result = await db.clubs.delete_one({"id": club_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Club not found")
    
    await log_audit(current_user["id"], "DELETE", "club", club_id)
    return {"message": "Club deleted successfully"}

# Team Routes
@api_router.post("/teams", response_model=TeamResponse)
async def create_team(team: TeamCreate, current_user: dict = Depends(get_current_user)):
    check_permission(current_user, ["super_admin", "admin"])
    
    team_dict = team.model_dump()
    team_dict["id"] = str(uuid.uuid4())
    team_dict["created_at"] = datetime.now(timezone.utc).isoformat()
    
    await db.teams.insert_one(team_dict)
    await log_audit(current_user["id"], "CREATE", "team", team_dict["id"])
    
    # Enrich response
    club = await db.clubs.find_one({"id": team.club_id}, {"_id": 0})
    team_dict["club_name"] = club["name"] if club else None
    
    if team.coach_id:
        coach = await db.users.find_one({"id": team.coach_id}, {"_id": 0})
        team_dict["coach_name"] = coach["full_name"] if coach else None
    
    player_count = await db.players.count_documents({"team_id": team_dict["id"]})
    team_dict["player_count"] = player_count
    
    return team_dict

@api_router.get("/teams", response_model=List[TeamResponse])
async def get_teams(club_id: Optional[str] = None, current_user: dict = Depends(get_current_user)):
    query = {}
    if club_id:
        query["club_id"] = club_id
    
    teams = await db.teams.find(query, {"_id": 0}).to_list(1000)
    
    # Enrich with club and coach names
    for team in teams:
        club = await db.clubs.find_one({"id": team["club_id"]}, {"_id": 0})
        team["club_name"] = club["name"] if club else None
        
        if team.get("coach_id"):
            coach = await db.users.find_one({"id": team["coach_id"]}, {"_id": 0})
            team["coach_name"] = coach["full_name"] if coach else None
        
        player_count = await db.players.count_documents({"team_id": team["id"]})
        team["player_count"] = player_count
    
    return teams

@api_router.get("/teams/{team_id}", response_model=TeamResponse)
async def get_team(team_id: str, current_user: dict = Depends(get_current_user)):
    team = await db.teams.find_one({"id": team_id}, {"_id": 0})
    if not team:
        raise HTTPException(status_code=404, detail="Team not found")
    
    # Enrich response
    club = await db.clubs.find_one({"id": team["club_id"]}, {"_id": 0})
    team["club_name"] = club["name"] if club else None
    
    if team.get("coach_id"):
        coach = await db.users.find_one({"id": team["coach_id"]}, {"_id": 0})
        team["coach_name"] = coach["full_name"] if coach else None
    
    player_count = await db.players.count_documents({"team_id": team["id"]})
    team["player_count"] = player_count
    
    return team

@api_router.put("/teams/{team_id}", response_model=TeamResponse)
async def update_team(team_id: str, team: TeamCreate, current_user: dict = Depends(get_current_user)):
    check_permission(current_user, ["super_admin", "admin"])
    
    existing = await db.teams.find_one({"id": team_id}, {"_id": 0})
    if not existing:
        raise HTTPException(status_code=404, detail="Team not found")
    
    team_dict = team.model_dump()
    await db.teams.update_one({"id": team_id}, {"$set": team_dict})
    await log_audit(current_user["id"], "UPDATE", "team", team_id)
    
    existing.update(team_dict)
    return existing

@api_router.delete("/teams/{team_id}")
async def delete_team(team_id: str, current_user: dict = Depends(get_current_user)):
    check_permission(current_user, ["super_admin", "admin"])
    
    result = await db.teams.delete_one({"id": team_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Team not found")
    
    await log_audit(current_user["id"], "DELETE", "team", team_id)
    return {"message": "Team deleted successfully"}

# Player Routes
@api_router.post("/players", response_model=PlayerResponse)
async def create_player(player: PlayerCreate, current_user: dict = Depends(get_current_user)):
    check_permission(current_user, ["super_admin", "admin", "coach"])
    
    # Check for duplicates
    existing = await db.players.find_one({
        "first_name": player.first_name,
        "last_name": player.last_name,
        "birth_date": player.birth_date
    }, {"_id": 0})
    
    if existing:
        raise HTTPException(status_code=400, detail="Player with same name and birthdate already exists")
    
    player_dict = player.model_dump()
    player_dict["id"] = str(uuid.uuid4())
    player_dict["created_at"] = datetime.now(timezone.utc).isoformat()
    
    await db.players.insert_one(player_dict)
    await log_audit(current_user["id"], "CREATE", "player", player_dict["id"])
    
    # Enrich response
    if player.team_id:
        team = await db.teams.find_one({"id": player.team_id}, {"_id": 0})
        player_dict["team_name"] = team["name"] if team else None
    
    return player_dict

@api_router.get("/players", response_model=List[PlayerResponse])
async def get_players(
    team_id: Optional[str] = None,
    status: Optional[str] = None,
    search: Optional[str] = None,
    current_user: dict = Depends(get_current_user)
):
    query = {}
    if team_id:
        query["team_id"] = team_id
    if status:
        query["status"] = status
    if search:
        query["$or"] = [
            {"first_name": {"$regex": search, "$options": "i"}},
            {"last_name": {"$regex": search, "$options": "i"}},
            {"parent_name": {"$regex": search, "$options": "i"}}
        ]
    
    players = await db.players.find(query, {"_id": 0}).to_list(1000)
    
    # Enrich with team names
    for player in players:
        if player.get("team_id"):
            team = await db.teams.find_one({"id": player["team_id"]}, {"_id": 0})
            player["team_name"] = team["name"] if team else None
    
    return players

@api_router.get("/players/{player_id}", response_model=PlayerResponse)
async def get_player(player_id: str, current_user: dict = Depends(get_current_user)):
    player = await db.players.find_one({"id": player_id}, {"_id": 0})
    if not player:
        raise HTTPException(status_code=404, detail="Player not found")
    
    if player.get("team_id"):
        team = await db.teams.find_one({"id": player["team_id"]}, {"_id": 0})
        player["team_name"] = team["name"] if team else None
    
    return player

@api_router.put("/players/{player_id}", response_model=PlayerResponse)
async def update_player(player_id: str, player: PlayerCreate, current_user: dict = Depends(get_current_user)):
    check_permission(current_user, ["super_admin", "admin", "coach"])
    
    existing = await db.players.find_one({"id": player_id}, {"_id": 0})
    if not existing:
        raise HTTPException(status_code=404, detail="Player not found")
    
    player_dict = player.model_dump()
    await db.players.update_one({"id": player_id}, {"$set": player_dict})
    await log_audit(current_user["id"], "UPDATE", "player", player_id)
    
    existing.update(player_dict)
    return existing

@api_router.delete("/players/{player_id}")
async def delete_player(player_id: str, current_user: dict = Depends(get_current_user)):
    check_permission(current_user, ["super_admin", "admin"])
    
    result = await db.players.delete_one({"id": player_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Player not found")
    
    await log_audit(current_user["id"], "DELETE", "player", player_id)
    return {"message": "Player deleted successfully"}

# Contract Routes
@api_router.post("/contracts", response_model=ContractResponse)
async def create_contract(contract: ContractCreate, current_user: dict = Depends(get_current_user)):
    check_permission(current_user, ["super_admin", "admin", "accountant"])
    
    contract_dict = contract.model_dump()
    contract_dict["id"] = str(uuid.uuid4())
    contract_dict["created_at"] = datetime.now(timezone.utc).isoformat()
    
    await db.contracts.insert_one(contract_dict)
    await log_audit(current_user["id"], "CREATE", "contract", contract_dict["id"])
    
    player = await db.players.find_one({"id": contract.player_id}, {"_id": 0})
    contract_dict["player_name"] = f"{player['first_name']} {player['last_name']}" if player else None
    
    return contract_dict

@api_router.get("/contracts", response_model=List[ContractResponse])
async def get_contracts(player_id: Optional[str] = None, current_user: dict = Depends(get_current_user)):
    query = {}
    if player_id:
        query["player_id"] = player_id
    
    contracts = await db.contracts.find(query, {"_id": 0}).to_list(1000)
    
    for contract in contracts:
        player = await db.players.find_one({"id": contract["player_id"]}, {"_id": 0})
        contract["player_name"] = f"{player['first_name']} {player['last_name']}" if player else None
    
    return contracts

@api_router.delete("/contracts/{contract_id}")
async def delete_contract(contract_id: str, current_user: dict = Depends(get_current_user)):
    check_permission(current_user, ["super_admin", "admin"])
    
    result = await db.contracts.delete_one({"id": contract_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Contract not found")
    
    await log_audit(current_user["id"], "DELETE", "contract", contract_id)
    return {"message": "Contract deleted successfully"}

# Transfer Routes
@api_router.post("/transfers", response_model=TransferResponse)
async def create_transfer(transfer: TransferCreate, current_user: dict = Depends(get_current_user)):
    check_permission(current_user, ["super_admin", "admin"])
    
    transfer_dict = transfer.model_dump()
    transfer_dict["id"] = str(uuid.uuid4())
    transfer_dict["created_at"] = datetime.now(timezone.utc).isoformat()
    transfer_dict["approved_by"] = current_user["id"]
    
    # Update player's team
    await db.players.update_one(
        {"id": transfer.player_id},
        {"$set": {"team_id": transfer.to_team_id}}
    )
    
    await db.transfers.insert_one(transfer_dict)
    await log_audit(current_user["id"], "CREATE", "transfer", transfer_dict["id"])
    
    # Enrich response
    player = await db.players.find_one({"id": transfer.player_id}, {"_id": 0})
    transfer_dict["player_name"] = f"{player['first_name']} {player['last_name']}" if player else None
    
    if transfer.from_team_id:
        from_team = await db.teams.find_one({"id": transfer.from_team_id}, {"_id": 0})
        transfer_dict["from_team_name"] = from_team["name"] if from_team else None
    
    to_team = await db.teams.find_one({"id": transfer.to_team_id}, {"_id": 0})
    transfer_dict["to_team_name"] = to_team["name"] if to_team else None
    
    return transfer_dict

@api_router.get("/transfers", response_model=List[TransferResponse])
async def get_transfers(player_id: Optional[str] = None, current_user: dict = Depends(get_current_user)):
    query = {}
    if player_id:
        query["player_id"] = player_id
    
    transfers = await db.transfers.find(query, {"_id": 0}).to_list(1000)
    
    for transfer in transfers:
        player = await db.players.find_one({"id": transfer["player_id"]}, {"_id": 0})
        transfer["player_name"] = f"{player['first_name']} {player['last_name']}" if player else None
        
        if transfer.get("from_team_id"):
            from_team = await db.teams.find_one({"id": transfer["from_team_id"]}, {"_id": 0})
            transfer["from_team_name"] = from_team["name"] if from_team else None
        
        to_team = await db.teams.find_one({"id": transfer["to_team_id"]}, {"_id": 0})
        transfer["to_team_name"] = to_team["name"] if to_team else None
    
    return transfers

# Match Routes
@api_router.post("/matches", response_model=MatchResponse)
async def create_match(match: MatchCreate, current_user: dict = Depends(get_current_user)):
    check_permission(current_user, ["super_admin", "admin", "coach"])
    
    match_dict = match.model_dump()
    match_dict["id"] = str(uuid.uuid4())
    match_dict["created_at"] = datetime.now(timezone.utc).isoformat()
    
    await db.matches.insert_one(match_dict)
    await log_audit(current_user["id"], "CREATE", "match", match_dict["id"])
    
    team = await db.teams.find_one({"id": match.team_id}, {"_id": 0})
    match_dict["team_name"] = team["name"] if team else None
    
    return match_dict

@api_router.get("/matches", response_model=List[MatchResponse])
async def get_matches(
    team_id: Optional[str] = None,
    status: Optional[str] = None,
    current_user: dict = Depends(get_current_user)
):
    query = {}
    if team_id:
        query["team_id"] = team_id
    if status:
        query["status"] = status
    
    matches = await db.matches.find(query, {"_id": 0}).to_list(1000)
    
    for match in matches:
        team = await db.teams.find_one({"id": match["team_id"]}, {"_id": 0})
        match["team_name"] = team["name"] if team else None
    
    return matches

@api_router.get("/matches/{match_id}", response_model=MatchResponse)
async def get_match(match_id: str, current_user: dict = Depends(get_current_user)):
    match = await db.matches.find_one({"id": match_id}, {"_id": 0})
    if not match:
        raise HTTPException(status_code=404, detail="Match not found")
    
    team = await db.teams.find_one({"id": match["team_id"]}, {"_id": 0})
    match["team_name"] = team["name"] if team else None
    
    return match

@api_router.put("/matches/{match_id}", response_model=MatchResponse)
async def update_match(match_id: str, match: MatchCreate, current_user: dict = Depends(get_current_user)):
    check_permission(current_user, ["super_admin", "admin", "coach"])
    
    existing = await db.matches.find_one({"id": match_id}, {"_id": 0})
    if not existing:
        raise HTTPException(status_code=404, detail="Match not found")
    
    match_dict = match.model_dump()
    await db.matches.update_one({"id": match_id}, {"$set": match_dict})
    await log_audit(current_user["id"], "UPDATE", "match", match_id)
    
    existing.update(match_dict)
    return existing

@api_router.delete("/matches/{match_id}")
async def delete_match(match_id: str, current_user: dict = Depends(get_current_user)):
    check_permission(current_user, ["super_admin", "admin"])
    
    result = await db.matches.delete_one({"id": match_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Match not found")
    
    await log_audit(current_user["id"], "DELETE", "match", match_id)
    return {"message": "Match deleted successfully"}

# Payment Routes
@api_router.post("/payments", response_model=PaymentResponse)
async def create_payment(payment: PaymentCreate, current_user: dict = Depends(get_current_user)):
    check_permission(current_user, ["super_admin", "admin", "accountant"])
    
    payment_dict = payment.model_dump()
    payment_dict["id"] = str(uuid.uuid4())
    payment_dict["created_at"] = datetime.now(timezone.utc).isoformat()
    
    # Generate invoice number
    count = await db.payments.count_documents({})
    payment_dict["invoice_number"] = f"INV-{datetime.now().year}-{count + 1:05d}"
    
    await db.payments.insert_one(payment_dict)
    await log_audit(current_user["id"], "CREATE", "payment", payment_dict["id"])
    
    player = await db.players.find_one({"id": payment.player_id}, {"_id": 0})
    payment_dict["player_name"] = f"{player['first_name']} {player['last_name']}" if player else None
    
    return payment_dict

@api_router.get("/payments", response_model=List[PaymentResponse])
async def get_payments(
    player_id: Optional[str] = None,
    month: Optional[str] = None,
    season: Optional[str] = None,
    current_user: dict = Depends(get_current_user)
):
    query = {}
    if player_id:
        query["player_id"] = player_id
    if month:
        query["month"] = month
    if season:
        query["season"] = season
    
    payments = await db.payments.find(query, {"_id": 0}).to_list(1000)
    
    for payment in payments:
        player = await db.players.find_one({"id": payment["player_id"]}, {"_id": 0})
        payment["player_name"] = f"{player['first_name']} {player['last_name']}" if player else None
    
    return payments

@api_router.get("/payments/{payment_id}/invoice")
async def download_invoice(payment_id: str, current_user: dict = Depends(get_current_user)):
    payment = await db.payments.find_one({"id": payment_id}, {"_id": 0})
    if not payment:
        raise HTTPException(status_code=404, detail="Payment not found")
    
    player = await db.players.find_one({"id": payment["player_id"]}, {"_id": 0})
    if not player:
        raise HTTPException(status_code=404, detail="Player not found")
    
    settings = await db.settings.find_one({}, {"_id": 0})
    if not settings:
        settings = {"academy_name": "TOUZANI ELITE ACADEMY", "address": "Tangier", "phone": "N/A"}
    
    pdf_buffer = generate_invoice_pdf(payment, player, settings)
    
    return StreamingResponse(
        pdf_buffer,
        media_type="application/pdf",
        headers={"Content-Disposition": f"attachment; filename=invoice_{payment['invoice_number']}.pdf"}
    )

@api_router.delete("/payments/{payment_id}")
async def delete_payment(payment_id: str, current_user: dict = Depends(get_current_user)):
    check_permission(current_user, ["super_admin", "admin"])
    
    result = await db.payments.delete_one({"id": payment_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Payment not found")
    
    await log_audit(current_user["id"], "DELETE", "payment", payment_id)
    return {"message": "Payment deleted successfully"}

# Settings Routes
@api_router.post("/settings/academy", response_model=AcademySettingsResponse)
async def create_or_update_academy_settings(
    settings: AcademySettingsBase,
    current_user: dict = Depends(get_current_user)
):
    check_permission(current_user, ["super_admin"])
    
    existing = await db.settings.find_one({}, {"_id": 0})
    settings_dict = settings.model_dump()
    
    if existing:
        await db.settings.update_one({"id": existing["id"]}, {"$set": settings_dict})
        settings_dict["id"] = existing["id"]
    else:
        settings_dict["id"] = str(uuid.uuid4())
        await db.settings.insert_one(settings_dict)
    
    await log_audit(current_user["id"], "UPDATE", "settings", settings_dict["id"])
    return settings_dict

@api_router.get("/settings/academy", response_model=AcademySettingsResponse)
async def get_academy_settings(current_user: dict = Depends(get_current_user)):
    settings = await db.settings.find_one({}, {"_id": 0})
    if not settings:
        # Return default settings
        return {
            "id": "default",
            "academy_name": "TOUZANI ELITE ACADEMY",
            "address": "Tangier, Morocco",
            "city": "Tangier",
            "country": "Morocco",
            "phone": "+212 XXX XXXXXX",
            "email": "contact@touzanielite.ma",
            "currency": "MAD",
            "default_language": "fr"
        }
    return settings

# Field Routes
@api_router.post("/fields", response_model=FieldResponse)
async def create_field(field: FieldCreate, current_user: dict = Depends(get_current_user)):
    check_permission(current_user, ["super_admin", "admin"])
    
    field_dict = field.model_dump()
    field_dict["id"] = str(uuid.uuid4())
    await db.fields.insert_one(field_dict)
    await log_audit(current_user["id"], "CREATE", "field", field_dict["id"])
    
    return field_dict

@api_router.get("/fields", response_model=List[FieldResponse])
async def get_fields(current_user: dict = Depends(get_current_user)):
    fields = await db.fields.find({}, {"_id": 0}).to_list(1000)
    return fields

@api_router.delete("/fields/{field_id}")
async def delete_field(field_id: str, current_user: dict = Depends(get_current_user)):
    check_permission(current_user, ["super_admin", "admin"])
    
    result = await db.fields.delete_one({"id": field_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Field not found")
    
    await log_audit(current_user["id"], "DELETE", "field", field_id)
    return {"message": "Field deleted successfully"}

# Season Routes
@api_router.post("/seasons", response_model=SeasonResponse)
async def create_season(season: SeasonCreate, current_user: dict = Depends(get_current_user)):
    check_permission(current_user, ["super_admin", "admin"])
    
    if season.is_current:
        await db.seasons.update_many({}, {"$set": {"is_current": False}})
    
    season_dict = season.model_dump()
    season_dict["id"] = str(uuid.uuid4())
    await db.seasons.insert_one(season_dict)
    await log_audit(current_user["id"], "CREATE", "season", season_dict["id"])
    
    return season_dict

@api_router.get("/seasons", response_model=List[SeasonResponse])
async def get_seasons(current_user: dict = Depends(get_current_user)):
    seasons = await db.seasons.find({}, {"_id": 0}).to_list(1000)
    return seasons

@api_router.get("/seasons/current", response_model=SeasonResponse)
async def get_current_season(current_user: dict = Depends(get_current_user)):
    season = await db.seasons.find_one({"is_current": True}, {"_id": 0})
    if not season:
        raise HTTPException(status_code=404, detail="No current season found")
    return season

@api_router.delete("/seasons/{season_id}")
async def delete_season(season_id: str, current_user: dict = Depends(get_current_user)):
    check_permission(current_user, ["super_admin"])
    
    result = await db.seasons.delete_one({"id": season_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Season not found")
    
    await log_audit(current_user["id"], "DELETE", "season", season_id)
    return {"message": "Season deleted successfully"}

# Pricing Routes
@api_router.post("/pricing", response_model=PricingResponse)
async def create_pricing(pricing: PricingCreate, current_user: dict = Depends(get_current_user)):
    check_permission(current_user, ["super_admin", "admin"])
    
    pricing_dict = pricing.model_dump()
    pricing_dict["id"] = str(uuid.uuid4())
    await db.pricing.insert_one(pricing_dict)
    await log_audit(current_user["id"], "CREATE", "pricing", pricing_dict["id"])
    
    return pricing_dict

@api_router.get("/pricing", response_model=List[PricingResponse])
async def get_pricing(season: Optional[str] = None, current_user: dict = Depends(get_current_user)):
    query = {}
    if season:
        query["season"] = season
    
    pricing = await db.pricing.find(query, {"_id": 0}).to_list(1000)
    return pricing

@api_router.delete("/pricing/{pricing_id}")
async def delete_pricing(pricing_id: str, current_user: dict = Depends(get_current_user)):
    check_permission(current_user, ["super_admin", "admin"])
    
    result = await db.pricing.delete_one({"id": pricing_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Pricing not found")
    
    await log_audit(current_user["id"], "DELETE", "pricing", pricing_id)
    return {"message": "Pricing deleted successfully"}

# Notification Template Routes
@api_router.post("/notifications/templates", response_model=NotificationTemplateResponse)
async def create_notification_template(
    template: NotificationTemplateCreate,
    current_user: dict = Depends(get_current_user)
):
    check_permission(current_user, ["super_admin", "admin"])
    
    template_dict = template.model_dump()
    template_dict["id"] = str(uuid.uuid4())
    await db.notification_templates.insert_one(template_dict)
    
    return template_dict

@api_router.get("/notifications/templates", response_model=List[NotificationTemplateResponse])
async def get_notification_templates(
    type: Optional[str] = None,
    channel: Optional[str] = None,
    current_user: dict = Depends(get_current_user)
):
    query = {}
    if type:
        query["type"] = type
    if channel:
        query["channel"] = channel
    
    templates = await db.notification_templates.find(query, {"_id": 0}).to_list(1000)
    return templates

@api_router.post("/notifications/send")
async def send_notification(
    notification: NotificationSend,
    current_user: dict = Depends(get_current_user)
):
    check_permission(current_user, ["super_admin", "admin", "coach"])
    
    template = await db.notification_templates.find_one({"id": notification.template_id}, {"_id": 0})
    if not template:
        raise HTTPException(status_code=404, detail="Template not found")
    
    # Simulate sending notifications
    sent_count = 0
    for player_id in notification.recipient_ids:
        player = await db.players.find_one({"id": player_id}, {"_id": 0})
        if player:
            # Replace variables in template
            content = template["content"]
            if notification.variables:
                for key, value in notification.variables.items():
                    content = content.replace(f"{{{key}}}", value)
            
            # Log the notification (simulation)
            print(f"[NOTIFICATION SIMULATION] Sending {template['channel']} to {player['parent_phone']}")
            print(f"Content: {content}")
            sent_count += 1
    
    return {"message": f"Notifications sent (simulation): {sent_count} recipients", "sent_count": sent_count}

# Audit Log Routes
@api_router.get("/audit-logs", response_model=List[AuditLogResponse])
async def get_audit_logs(
    entity_type: Optional[str] = None,
    limit: int = 100,
    current_user: dict = Depends(get_current_user)
):
    check_permission(current_user, ["super_admin", "admin"])
    
    query = {}
    if entity_type:
        query["entity_type"] = entity_type
    
    logs = await db.audit_logs.find(query, {"_id": 0}).sort("timestamp", -1).to_list(limit)
    
    # Enrich with user names
    for log in logs:
        user = await db.users.find_one({"id": log["user_id"]}, {"_id": 0})
        log["user_name"] = user["full_name"] if user else "Unknown"
    
    return logs

# Dashboard Stats
@api_router.get("/dashboard/stats", response_model=DashboardStats)
async def get_dashboard_stats(current_user: dict = Depends(get_current_user)):
    total_players = await db.players.count_documents({"status": "active"})
    total_teams = await db.teams.count_documents({})
    
    # Upcoming matches
    today = datetime.now(timezone.utc).date().isoformat()
    total_matches_upcoming = await db.matches.count_documents({
        "status": "scheduled",
        "match_date": {"$gte": today}
    })
    
    # Payments this month
    current_month = datetime.now(timezone.utc).strftime("%Y-%m")
    payments_cursor = db.payments.find({"month": current_month}, {"_id": 0})
    payments = await payments_cursor.to_list(1000)
    total_payments_this_month = sum(p["amount"] for p in payments)
    
    # Unpaid players
    all_players = await db.players.find({"status": "active"}, {"_id": 0}).to_list(1000)
    paid_player_ids = set(p["player_id"] for p in payments)
    unpaid_count = len([p for p in all_players if p["id"] not in paid_player_ids])
    
    # Recent activities (from audit logs)
    recent_logs = await db.audit_logs.find({}, {"_id": 0}).sort("timestamp", -1).limit(5).to_list(5)
    recent_activities = []
    for log in recent_logs:
        user = await db.users.find_one({"id": log["user_id"]}, {"_id": 0})
        recent_activities.append({
            "action": log["action"],
            "entity_type": log["entity_type"],
            "user_name": user["full_name"] if user else "Unknown",
            "timestamp": log["timestamp"]
        })
    
    return {
        "total_players": total_players,
        "total_teams": total_teams,
        "total_matches_upcoming": total_matches_upcoming,
        "total_payments_this_month": total_payments_this_month,
        "unpaid_count": unpaid_count,
        "recent_activities": recent_activities
    }

# User Management Routes
@api_router.get("/users", response_model=List[UserResponse])
async def get_users(role: Optional[str] = None, current_user: dict = Depends(get_current_user)):
    check_permission(current_user, ["super_admin", "admin"])
    
    query = {}
    if role:
        query["role"] = role
    
    users = await db.users.find(query, {"_id": 0, "password": 0}).to_list(1000)
    return users

@api_router.put("/users/{user_id}", response_model=UserResponse)
async def update_user(
    user_id: str,
    user_data: UserBase,
    current_user: dict = Depends(get_current_user)
):
    check_permission(current_user, ["super_admin", "admin"])
    
    existing = await db.users.find_one({"id": user_id}, {"_id": 0})
    if not existing:
        raise HTTPException(status_code=404, detail="User not found")
    
    user_dict = user_data.model_dump()
    await db.users.update_one({"id": user_id}, {"$set": user_dict})
    await log_audit(current_user["id"], "UPDATE", "user", user_id)
    
    existing.update(user_dict)
    existing.pop("password", None)
    return existing

@api_router.delete("/users/{user_id}")
async def delete_user(user_id: str, current_user: dict = Depends(get_current_user)):
    check_permission(current_user, ["super_admin"])
    
    if user_id == current_user["id"]:
        raise HTTPException(status_code=400, detail="Cannot delete yourself")
    
    result = await db.users.delete_one({"id": user_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="User not found")
    
    await log_audit(current_user["id"], "DELETE", "user", user_id)
    return {"message": "User deleted successfully"}

# Import and include extensions router
from extensions import create_extensions_router

extensions_router = create_extensions_router(db, get_current_user)
api_router.include_router(extensions_router, tags=["extensions"])

# Include the router in the main app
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

@app.on_event("startup")
async def startup_db():
    # Create default super admin if not exists
    existing_admin = await db.users.find_one({"role": "super_admin"}, {"_id": 0})
    if not existing_admin:
        default_admin = {
            "id": str(uuid.uuid4()),
            "email": "admin@touzanielite.ma",
            "password": get_password_hash("admin123"),
            "full_name": "Super Admin",
            "role": "super_admin",
            "phone": "+212 XXX XXXXXX",
            "active": True,
            "created_at": datetime.now(timezone.utc).isoformat()
        }
        await db.users.insert_one(default_admin)
        logger.info("Default super admin created: admin@touzanielite.ma / admin123")

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
