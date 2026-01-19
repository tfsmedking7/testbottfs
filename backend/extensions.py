"""
Extensions for TOUZANI ELITE ACADEMY Management System
Handles: Documents, Programs, Inscriptions, Competitions, Advanced Reports
"""
from fastapi import APIRouter, HTTPException, Depends, UploadFile, File, Form
from fastapi.responses import StreamingResponse, FileResponse
from motor.motor_asyncio import AsyncIOMotorClient
from pydantic import BaseModel, EmailStr
from typing import List, Optional, Dict, Any
from datetime import datetime, timezone
import uuid
import os
import aiofiles
from pathlib import Path
from openpyxl import Workbook
from openpyxl.styles import Font, Alignment, PatternFill
from io import BytesIO
from reportlab.lib.pagesizes import A4
from reportlab.platypus import SimpleDocTemplate, Table, TableStyle, Paragraph, Spacer
from reportlab.lib.styles import getSampleStyleSheet
from reportlab.lib import colors
from reportlab.lib.units import inch

# Uploads directory
UPLOAD_DIR = Path(__file__).parent / "uploads"
UPLOAD_DIR.mkdir(exist_ok=True)
(UPLOAD_DIR / "documents").mkdir(exist_ok=True)
(UPLOAD_DIR / "photos").mkdir(exist_ok=True)

# ============= MODELS =============

# Document Models
class PlayerDocument(BaseModel):
    id: str
    player_id: str
    document_type: str  # j6, photos, school_certificate, club_commitment, birth_certificate
    file_name: str
    file_path: str
    file_size: int
    uploaded_by: str
    uploaded_at: str
    notes: Optional[str] = None

class PlayerDocumentResponse(BaseModel):
    player_id: str
    documents: List[PlayerDocument]
    completion_percentage: float
    missing_documents: List[str]

# Program Models
class ProgramBase(BaseModel):
    name: str
    category: str  # U6, U8, etc.
    season: str
    description: Optional[str] = None
    schedule: Dict[str, Any]  # {day: {time, field, coach}}
    active: bool = True

class ProgramCreate(ProgramBase):
    pass

class ProgramResponse(ProgramBase):
    id: str
    created_at: str

# Inscription Models
class InscriptionBase(BaseModel):
    first_name: str
    last_name: str
    birth_date: str
    parent_name: str
    parent_phone: str
    parent_email: Optional[EmailStr] = None
    desired_category: str
    season: str
    notes: Optional[str] = None
    status: str = "pending"  # pending, approved, rejected

class InscriptionCreate(InscriptionBase):
    pass

class InscriptionResponse(InscriptionBase):
    id: str
    created_at: str
    processed_by: Optional[str] = None
    processed_at: Optional[str] = None
    rejection_reason: Optional[str] = None

# Competition Models
class CompetitionBase(BaseModel):
    name: str
    type: str  # league, cup, tournament, friendly
    season: str
    start_date: str
    end_date: Optional[str] = None
    description: Optional[str] = None
    teams: List[str] = []

class CompetitionCreate(CompetitionBase):
    pass

class CompetitionResponse(CompetitionBase):
    id: str
    created_at: str
    match_count: int = 0

# ============= UTILITY FUNCTIONS =============

def get_document_types():
    return {
        "j6": "Document J6 (العصبة / Ligue)",
        "photos": "4 Photos (4 photo solaire)",
        "school_certificate": "School certificate (شهادة مدرسية)",
        "club_commitment": "Club commitment (التزام نادي)",
        "birth_certificate": "Birth certificate (عقد الازدياد)"
    }

async def save_upload_file(upload_file: UploadFile, subdir: str = "documents") -> tuple:
    """Save uploaded file and return (filename, filepath, size)"""
    file_extension = os.path.splitext(upload_file.filename)[1]
    unique_filename = f"{uuid.uuid4()}{file_extension}"
    file_path = UPLOAD_DIR / subdir / unique_filename
    
    file_size = 0
    async with aiofiles.open(file_path, 'wb') as f:
        content = await upload_file.read()
        file_size = len(content)
        await f.write(content)
    
    return upload_file.filename, str(file_path), file_size

def calculate_documents_completion(documents: List[Dict]) -> tuple:
    """Calculate completion percentage and missing documents"""
    required_docs = list(get_document_types().keys())
    uploaded_types = [doc["document_type"] for doc in documents]
    
    missing = [doc_type for doc_type in required_docs if doc_type not in uploaded_types]
    completion = (len(uploaded_types) / len(required_docs)) * 100 if required_docs else 0
    
    return completion, missing

def generate_excel_report(data: List[Dict], headers: List[str], title: str) -> BytesIO:
    """Generate Excel report"""
    wb = Workbook()
    ws = wb.active
    ws.title = title
    
    # Title
    ws.merge_cells('A1:' + chr(64 + len(headers)) + '1')
    title_cell = ws['A1']
    title_cell.value = title
    title_cell.font = Font(size=16, bold=True)
    title_cell.alignment = Alignment(horizontal='center')
    
    # Headers
    header_fill = PatternFill(start_color='15803d', end_color='15803d', fill_type='solid')
    for col_num, header in enumerate(headers, 1):
        cell = ws.cell(row=3, column=col_num)
        cell.value = header
        cell.font = Font(bold=True, color='FFFFFF')
        cell.fill = header_fill
        cell.alignment = Alignment(horizontal='center')
    
    # Data
    for row_num, row_data in enumerate(data, 4):
        for col_num, value in enumerate(row_data.values(), 1):
            ws.cell(row=row_num, column=col_num, value=value)
    
    # Auto-adjust column widths
    for column in ws.columns:
        max_length = 0
        column_letter = column[0].column_letter
        for cell in column:
            if cell.value:
                max_length = max(max_length, len(str(cell.value)))
        ws.column_dimensions[column_letter].width = min(max_length + 2, 50)
    
    buffer = BytesIO()
    wb.save(buffer)
    buffer.seek(0)
    return buffer

def generate_player_card_pdf(player_data: Dict, documents_info: Dict) -> BytesIO:
    """Generate player identification card PDF"""
    buffer = BytesIO()
    doc = SimpleDocTemplate(buffer, pagesize=A4)
    elements = []
    styles = getSampleStyleSheet()
    
    # Title
    title_style = styles['Title']
    title_style.textColor = colors.HexColor('#15803d')
    elements.append(Paragraph("TOUZANI ELITE ACADEMY", title_style))
    elements.append(Paragraph("PLAYER CARD / CARTE JOUEUR", title_style))
    elements.append(Spacer(1, 0.3*inch))
    
    # Player Info
    info_data = [
        ['FULL NAME / NOM COMPLET:', f"{player_data.get('first_name', '')} {player_data.get('last_name', '')}"],
        ['BIRTH DATE / DATE DE NAISSANCE:', player_data.get('birth_date', '')],
        ['CATEGORY / CATÉGORIE:', player_data.get('team_name', 'N/A')],
        ['POSITION:', player_data.get('position', 'N/A')],
        ['JERSEY NUMBER / NUMÉRO:', str(player_data.get('jersey_number', 'N/A'))],
        ['PARENT / TUTEUR:', player_data.get('parent_name', '')],
        ['PHONE / TÉLÉPHONE:', player_data.get('parent_phone', '')],
        ['STATUS / STATUT:', player_data.get('status', 'active').upper()],
        ['DOCUMENTS COMPLETION:', f"{documents_info.get('completion_percentage', 0):.0f}%"],
    ]
    
    info_table = Table(info_data, colWidths=[2.5*inch, 3.5*inch])
    info_table.setStyle(TableStyle([
        ('BACKGROUND', (0, 0), (0, -1), colors.HexColor('#f1f5f9')),
        ('TEXTCOLOR', (0, 0), (-1, -1), colors.black),
        ('ALIGN', (0, 0), (-1, -1), 'LEFT'),
        ('FONTNAME', (0, 0), (0, -1), 'Helvetica-Bold'),
        ('FONTSIZE', (0, 0), (-1, -1), 10),
        ('BOTTOMPADDING', (0, 0), (-1, -1), 10),
        ('GRID', (0, 0), (-1, -1), 1, colors.grey)
    ]))
    elements.append(info_table)
    elements.append(Spacer(1, 0.3*inch))
    
    # Documents Status
    elements.append(Paragraph("<b>DOCUMENTS STATUS:</b>", styles['Heading2']))
    elements.append(Spacer(1, 0.1*inch))
    
    doc_types = get_document_types()
    doc_status_data = [['Document', 'Status']]
    for doc_type, doc_name in doc_types.items():
        status = '✓ COMPLETE' if doc_type not in documents_info.get('missing_documents', []) else '✗ MISSING'
        doc_status_data.append([doc_name, status])
    
    doc_table = Table(doc_status_data, colWidths=[4*inch, 2*inch])
    doc_table.setStyle(TableStyle([
        ('BACKGROUND', (0, 0), (-1, 0), colors.HexColor('#15803d')),
        ('TEXTCOLOR', (0, 0), (-1, 0), colors.whitesmoke),
        ('ALIGN', (0, 0), (-1, -1), 'LEFT'),
        ('FONTNAME', (0, 0), (-1, 0), 'Helvetica-Bold'),
        ('FONTSIZE', (0, 0), (-1, 0), 11),
        ('BOTTOMPADDING', (0, 0), (-1, -1), 10),
        ('GRID', (0, 0), (-1, -1), 1, colors.black)
    ]))
    elements.append(doc_table)
    
    doc.build(elements)
    buffer.seek(0)
    return buffer

# Export function
def create_extensions_router(db: AsyncIOMotorClient, get_current_user):
    """Create and return extensions router"""
    router = APIRouter()
    
    # ============= DOCUMENT ROUTES =============
    
    @router.post("/players/{player_id}/documents/upload")
    async def upload_player_document(
        player_id: str,
        document_type: str = Form(...),
        notes: Optional[str] = Form(None),
        file: UploadFile = File(...),
        current_user: dict = Depends(get_current_user)
    ):
        """Upload a document for a player"""
        # Validate document type
        if document_type not in get_document_types():
            raise HTTPException(status_code=400, detail="Invalid document type")
        
        # Validate file type
        allowed_extensions = ['.pdf', '.jpg', '.jpeg', '.png']
        file_ext = os.path.splitext(file.filename)[1].lower()
        if file_ext not in allowed_extensions:
            raise HTTPException(status_code=400, detail="Invalid file type. Only PDF, JPG, PNG allowed")
        
        # Validate file size (10MB max)
        content = await file.read()
        if len(content) > 10 * 1024 * 1024:
            raise HTTPException(status_code=400, detail="File size exceeds 10MB limit")
        await file.seek(0)  # Reset file pointer
        
        # Check if player exists
        player = await db.players.find_one({"id": player_id}, {"_id": 0})
        if not player:
            raise HTTPException(status_code=404, detail="Player not found")
        
        # Save file
        original_name, file_path, file_size = await save_upload_file(file, "documents")
        
        # Create document record
        document = {
            "id": str(uuid.uuid4()),
            "player_id": player_id,
            "document_type": document_type,
            "file_name": original_name,
            "file_path": file_path,
            "file_size": file_size,
            "uploaded_by": current_user["id"],
            "uploaded_at": datetime.now(timezone.utc).isoformat(),
            "notes": notes
        }
        
        await db.player_documents.insert_one(document)
        
        return {"message": "Document uploaded successfully", "document": document}
    
    @router.get("/players/{player_id}/documents")
    async def get_player_documents(
        player_id: str,
        current_user: dict = Depends(get_current_user)
    ):
        """Get all documents for a player with completion status"""
        documents = await db.player_documents.find({"player_id": player_id}, {"_id": 0}).to_list(100)
        
        completion, missing = calculate_documents_completion(documents)
        
        return {
            "player_id": player_id,
            "documents": documents,
            "completion_percentage": completion,
            "missing_documents": missing,
            "required_document_types": get_document_types()
        }
    
    @router.delete("/players/{player_id}/documents/{document_id}")
    async def delete_player_document(
        player_id: str,
        document_id: str,
        current_user: dict = Depends(get_current_user)
    ):
        """Delete a player document"""
        document = await db.player_documents.find_one({"id": document_id, "player_id": player_id}, {"_id": 0})
        if not document:
            raise HTTPException(status_code=404, detail="Document not found")
        
        # Delete file from filesystem
        try:
            if os.path.exists(document["file_path"]):
                os.remove(document["file_path"])
        except Exception as e:
            print(f"Error deleting file: {e}")
        
        await db.player_documents.delete_one({"id": document_id})
        
        return {"message": "Document deleted successfully"}
    
    @router.get("/players/{player_id}/documents/{document_id}/download")
    async def download_player_document(
        player_id: str,
        document_id: str,
        current_user: dict = Depends(get_current_user)
    ):
        """Download a player document"""
        document = await db.player_documents.find_one({"id": document_id, "player_id": player_id}, {"_id": 0})
        if not document:
            raise HTTPException(status_code=404, detail="Document not found")
        
        if not os.path.exists(document["file_path"]):
            raise HTTPException(status_code=404, detail="File not found on server")
        
        return FileResponse(
            document["file_path"],
            media_type="application/octet-stream",
            filename=document["file_name"]
        )
    
    @router.get("/players/{player_id}/card/pdf")
    async def download_player_card(
        player_id: str,
        current_user: dict = Depends(get_current_user)
    ):
        """Generate and download player card PDF"""
        player = await db.players.find_one({"id": player_id}, {"_id": 0})
        if not player:
            raise HTTPException(status_code=404, detail="Player not found")
        
        # Get team info
        if player.get("team_id"):
            team = await db.teams.find_one({"id": player["team_id"]}, {"_id": 0})
            player["team_name"] = team["name"] if team else "N/A"
        
        # Get documents info
        documents = await db.player_documents.find({"player_id": player_id}, {"_id": 0}).to_list(100)
        completion, missing = calculate_documents_completion(documents)
        documents_info = {
            "completion_percentage": completion,
            "missing_documents": missing
        }
        
        pdf_buffer = generate_player_card_pdf(player, documents_info)
        
        return StreamingResponse(
            pdf_buffer,
            media_type="application/pdf",
            headers={"Content-Disposition": f"attachment; filename=player_card_{player['first_name']}_{player['last_name']}.pdf"}
        )
    
    # ============= PROGRAM ROUTES =============
    
    @router.post("/programs")
    async def create_program(
        program: ProgramCreate,
        current_user: dict = Depends(get_current_user)
    ):
        """Create a new program"""
        program_dict = program.model_dump()
        program_dict["id"] = str(uuid.uuid4())
        program_dict["created_at"] = datetime.now(timezone.utc).isoformat()
        
        await db.programs.insert_one(program_dict)
        return program_dict
    
    @router.get("/programs")
    async def get_programs(
        season: Optional[str] = None,
        category: Optional[str] = None,
        current_user: dict = Depends(get_current_user)
    ):
        """Get all programs with filters"""
        query = {}
        if season:
            query["season"] = season
        if category:
            query["category"] = category
        
        programs = await db.programs.find(query, {"_id": 0}).to_list(100)
        return programs
    
    @router.put("/programs/{program_id}")
    async def update_program(
        program_id: str,
        program: ProgramCreate,
        current_user: dict = Depends(get_current_user)
    ):
        """Update a program"""
        existing = await db.programs.find_one({"id": program_id}, {"_id": 0})
        if not existing:
            raise HTTPException(status_code=404, detail="Program not found")
        
        program_dict = program.model_dump()
        await db.programs.update_one({"id": program_id}, {"$set": program_dict})
        
        existing.update(program_dict)
        return existing
    
    @router.delete("/programs/{program_id}")
    async def delete_program(
        program_id: str,
        current_user: dict = Depends(get_current_user)
    ):
        """Delete a program"""
        result = await db.programs.delete_one({"id": program_id})
        if result.deleted_count == 0:
            raise HTTPException(status_code=404, detail="Program not found")
        return {"message": "Program deleted successfully"}
    
    # ============= INSCRIPTION ROUTES =============
    
    @router.post("/inscriptions")
    async def create_inscription(
        inscription: InscriptionCreate,
        current_user: dict = Depends(get_current_user)
    ):
        """Create a new inscription"""
        inscription_dict = inscription.model_dump()
        inscription_dict["id"] = str(uuid.uuid4())
        inscription_dict["created_at"] = datetime.now(timezone.utc).isoformat()
        
        await db.inscriptions.insert_one(inscription_dict)
        return inscription_dict
    
    @router.get("/inscriptions")
    async def get_inscriptions(
        status: Optional[str] = None,
        season: Optional[str] = None,
        current_user: dict = Depends(get_current_user)
    ):
        """Get all inscriptions with filters"""
        query = {}
        if status:
            query["status"] = status
        if season:
            query["season"] = season
        
        inscriptions = await db.inscriptions.find(query, {"_id": 0}).to_list(1000)
        return inscriptions
    
    @router.put("/inscriptions/{inscription_id}/approve")
    async def approve_inscription(
        inscription_id: str,
        team_id: str,
        current_user: dict = Depends(get_current_user)
    ):
        """Approve inscription and convert to player"""
        inscription = await db.inscriptions.find_one({"id": inscription_id}, {"_id": 0})
        if not inscription:
            raise HTTPException(status_code=404, detail="Inscription not found")
        
        # Create player from inscription
        player_data = {
            "id": str(uuid.uuid4()),
            "first_name": inscription["first_name"],
            "last_name": inscription["last_name"],
            "birth_date": inscription["birth_date"],
            "birth_place": "Tanger",  # Default
            "nationality": "Marocaine",
            "parent_name": inscription["parent_name"],
            "parent_phone": inscription["parent_phone"],
            "parent_email": inscription.get("parent_email"),
            "team_id": team_id,
            "status": "active",
            "created_at": datetime.now(timezone.utc).isoformat()
        }
        
        await db.players.insert_one(player_data)
        
        # Update inscription status
        await db.inscriptions.update_one(
            {"id": inscription_id},
            {"$set": {
                "status": "approved",
                "processed_by": current_user["id"],
                "processed_at": datetime.now(timezone.utc).isoformat()
            }}
        )
        
        return {"message": "Inscription approved and player created", "player_id": player_data["id"]}
    
    @router.put("/inscriptions/{inscription_id}/reject")
    async def reject_inscription(
        inscription_id: str,
        reason: str,
        current_user: dict = Depends(get_current_user)
    ):
        """Reject an inscription"""
        inscription = await db.inscriptions.find_one({"id": inscription_id}, {"_id": 0})
        if not inscription:
            raise HTTPException(status_code=404, detail="Inscription not found")
        
        await db.inscriptions.update_one(
            {"id": inscription_id},
            {"$set": {
                "status": "rejected",
                "rejection_reason": reason,
                "processed_by": current_user["id"],
                "processed_at": datetime.now(timezone.utc).isoformat()
            }}
        )
        
        return {"message": "Inscription rejected"}
    
    # ============= COMPETITION ROUTES =============
    
    @router.post("/competitions")
    async def create_competition(
        competition: CompetitionCreate,
        current_user: dict = Depends(get_current_user)
    ):
        """Create a new competition"""
        competition_dict = competition.model_dump()
        competition_dict["id"] = str(uuid.uuid4())
        competition_dict["created_at"] = datetime.now(timezone.utc).isoformat()
        
        await db.competitions.insert_one(competition_dict)
        return competition_dict
    
    @router.get("/competitions")
    async def get_competitions(
        season: Optional[str] = None,
        type: Optional[str] = None,
        current_user: dict = Depends(get_current_user)
    ):
        """Get all competitions"""
        query = {}
        if season:
            query["season"] = season
        if type:
            query["type"] = type
        
        competitions = await db.competitions.find(query, {"_id": 0}).to_list(100)
        
        # Add match count
        for comp in competitions:
            match_count = await db.matches.count_documents({"competition": comp["name"]})
            comp["match_count"] = match_count
        
        return competitions
    
    @router.put("/competitions/{competition_id}")
    async def update_competition(
        competition_id: str,
        competition: CompetitionCreate,
        current_user: dict = Depends(get_current_user)
    ):
        """Update a competition"""
        existing = await db.competitions.find_one({"id": competition_id}, {"_id": 0})
        if not existing:
            raise HTTPException(status_code=404, detail="Competition not found")
        
        competition_dict = competition.model_dump()
        await db.competitions.update_one({"id": competition_id}, {"$set": competition_dict})
        
        existing.update(competition_dict)
        return existing
    
    @router.delete("/competitions/{competition_id}")
    async def delete_competition(
        competition_id: str,
        current_user: dict = Depends(get_current_user)
    ):
        """Delete a competition"""
        result = await db.competitions.delete_one({"id": competition_id})
        if result.deleted_count == 0:
            raise HTTPException(status_code=404, detail="Competition not found")
        return {"message": "Competition deleted successfully"}
    
    # ============= STATISTICS ROUTES =============
    
    @router.get("/statistics/matches")
    async def get_match_statistics(
        season: Optional[str] = None,
        team_id: Optional[str] = None,
        current_user: dict = Depends(get_current_user)
    ):
        """Get match statistics"""
        query = {}
        if season:
            # Assuming matches have a season field or we filter by team->season
            pass
        if team_id:
            query["team_id"] = team_id
        
        total_matches = await db.matches.count_documents(query)
        scheduled = await db.matches.count_documents({**query, "status": "scheduled"})
        finished = await db.matches.count_documents({**query, "status": "finished"})
        cancelled = await db.matches.count_documents({**query, "status": "cancelled"})
        
        # Get matches by type
        matches_by_type = {}
        for match_type in ["friendly", "league", "cup", "tournament"]:
            count = await db.matches.count_documents({**query, "match_type": match_type})
            matches_by_type[match_type] = count
        
        return {
            "total_matches": total_matches,
            "scheduled": scheduled,
            "finished": finished,
            "cancelled": cancelled,
            "by_type": matches_by_type
        }
    
    # ============= REPORT ROUTES =============
    
    @router.get("/reports/unpaid")
    async def get_unpaid_report(
        month: Optional[str] = None,
        season: Optional[str] = None,
        current_user: dict = Depends(get_current_user)
    ):
        """Get unpaid players report"""
        # Get all active players
        players = await db.players.find({"status": "active"}, {"_id": 0}).to_list(1000)
        
        # Get payments for the period
        payment_query = {}
        if month:
            payment_query["month"] = month
        if season:
            payment_query["season"] = season
        
        payments = await db.payments.find(payment_query, {"_id": 0}).to_list(1000)
        paid_player_ids = set(p["player_id"] for p in payments)
        
        # Find unpaid players
        unpaid_players = []
        for player in players:
            if player["id"] not in paid_player_ids:
                # Get documents completion
                documents = await db.player_documents.find({"player_id": player["id"]}, {"_id": 0}).to_list(100)
                completion, missing = calculate_documents_completion(documents)
                
                unpaid_players.append({
                    "id": player["id"],
                    "full_name": f"{player['first_name']} {player['last_name']}",
                    "parent_name": player["parent_name"],
                    "parent_phone": player["parent_phone"],
                    "team_id": player.get("team_id"),
                    "documents_completion": completion
                })
        
        return {
            "total_unpaid": len(unpaid_players),
            "month": month,
            "season": season,
            "unpaid_players": unpaid_players
        }
    
    @router.get("/reports/unpaid/export")
    async def export_unpaid_report(
        month: Optional[str] = None,
        season: Optional[str] = None,
        current_user: dict = Depends(get_current_user)
    ):
        """Export unpaid report to Excel"""
        report_data = await get_unpaid_report(month, season, current_user)
        
        headers = ["Full Name", "Parent", "Phone", "Documents Completion"]
        data = [
            {
                "Full Name": p["full_name"],
                "Parent": p["parent_name"],
                "Phone": p["parent_phone"],
                "Documents Completion": f"{p['documents_completion']:.0f}%"
            }
            for p in report_data["unpaid_players"]
        ]
        
        buffer = generate_excel_report(data, headers, f"Unpaid Players Report - {month or season or 'All'}")
        
        return StreamingResponse(
            buffer,
            media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
            headers={"Content-Disposition": f"attachment; filename=unpaid_report_{month or season or 'all'}.xlsx"}
        )
    
    @router.get("/reports/documents-missing")
    async def get_missing_documents_report(
        current_user: dict = Depends(get_current_user)
    ):
        """Get report of players with missing documents"""
        players = await db.players.find({"status": "active"}, {"_id": 0}).to_list(1000)
        
        report = []
        for player in players:
            documents = await db.player_documents.find({"player_id": player["id"]}, {"_id": 0}).to_list(100)
            completion, missing = calculate_documents_completion(documents)
            
            if missing:  # Only include players with missing documents
                report.append({
                    "player_id": player["id"],
                    "full_name": f"{player['first_name']} {player['last_name']}",
                    "parent_name": player["parent_name"],
                    "parent_phone": player["parent_phone"],
                    "completion_percentage": completion,
                    "missing_documents": missing,
                    "missing_count": len(missing)
                })
        
        # Sort by most missing documents
        report.sort(key=lambda x: x["missing_count"], reverse=True)
        
        return {
            "total_players": len(players),
            "players_with_missing_docs": len(report),
            "report": report
        }
    
    return router
