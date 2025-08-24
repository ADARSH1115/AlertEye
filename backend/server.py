from fastapi import FastAPI, APIRouter, HTTPException
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field
from typing import List, Optional
import uuid
from datetime import datetime, timezone


ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# Create the main app without a prefix
app = FastAPI(title="AlertEye API", version="1.0.0")

# Create a router with the /api prefix
api_router = APIRouter(prefix="/api")

# Models
class LocationData(BaseModel):
    latitude: float
    longitude: float
    accuracy: Optional[float] = None
    timestamp: int

class EmergencyAlert(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    userId: str
    location: Optional[LocationData] = None
    silentMode: bool = False
    alertType: str = "panic"  # panic, violence_detected, manual
    message: Optional[str] = None
    timestamp: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    status: str = "sent"  # sent, received, dispatched, resolved
    estimatedResponseTime: Optional[int] = None

class EmergencyAlertCreate(BaseModel):
    userId: str
    location: Optional[LocationData] = None
    silentMode: bool = False
    alertType: str = "panic"
    message: Optional[str] = None

class Friend(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    name: str
    phone: Optional[str] = None
    email: Optional[str] = None
    userId: str
    isActive: bool = True
    addedAt: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class FriendCreate(BaseModel):
    name: str
    phone: Optional[str] = None
    email: Optional[str] = None
    userId: str

class User(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    email: str
    name: str
    phone: Optional[str] = None
    emergencyContacts: Optional[List[str]] = []
    createdAt: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    isActive: bool = True

class UserCreate(BaseModel):
    email: str
    name: str
    phone: Optional[str] = None
    password: str

class StatusCheck(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    client_name: str
    timestamp: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class StatusCheckCreate(BaseModel):
    client_name: str

# Basic routes
@api_router.get("/")
async def root():
    return {"message": "AlertEye API is running", "version": "1.0.0"}

@api_router.post("/status", response_model=StatusCheck)
async def create_status_check(input: StatusCheckCreate):
    status_dict = input.dict()
    status_obj = StatusCheck(**status_dict)
    _ = await db.status_checks.insert_one(status_obj.dict())
    return status_obj

@api_router.get("/status", response_model=List[StatusCheck])
async def get_status_checks():
    status_checks = await db.status_checks.find().to_list(1000)
    return [StatusCheck(**status_check) for status_check in status_checks]

# Emergency Alert Endpoints
@api_router.post("/emergency/alert", response_model=EmergencyAlert)
async def send_emergency_alert(alert_data: EmergencyAlertCreate):
    """Send an emergency alert"""
    try:
        alert_dict = alert_data.dict()
        alert_obj = EmergencyAlert(**alert_dict)
        
        # Store in database
        result = await db.emergency_alerts.insert_one(alert_obj.dict())
        
        # TODO: Implement real-time notifications to security dashboard
        # TODO: Send notifications to emergency contacts
        # TODO: Integrate with external emergency services
        
        logger.info(f"Emergency alert created: {alert_obj.id}")
        
        # Mock response time based on alert type
        if alert_obj.alertType == "violence_detected":
            alert_obj.estimatedResponseTime = 180  # 3 minutes for detected violence
        else:
            alert_obj.estimatedResponseTime = 300  # 5 minutes for panic button
        
        return alert_obj
        
    except Exception as e:
        logger.error(f"Failed to create emergency alert: {e}")
        raise HTTPException(status_code=500, detail="Failed to send emergency alert")

@api_router.get("/emergency/alert/{alert_id}", response_model=EmergencyAlert)
async def get_alert_status(alert_id: str):
    """Get the status of an emergency alert"""
    try:
        alert = await db.emergency_alerts.find_one({"id": alert_id})
        if not alert:
            raise HTTPException(status_code=404, detail="Alert not found")
        
        return EmergencyAlert(**alert)
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Failed to get alert status: {e}")
        raise HTTPException(status_code=500, detail="Failed to get alert status")

@api_router.put("/emergency/alert/{alert_id}/cancel")
async def cancel_alert(alert_id: str):
    """Cancel an emergency alert"""
    try:
        result = await db.emergency_alerts.update_one(
            {"id": alert_id},
            {"$set": {"status": "cancelled", "updatedAt": datetime.now(timezone.utc)}}
        )
        
        if result.matched_count == 0:
            raise HTTPException(status_code=404, detail="Alert not found")
        
        return {"success": True, "message": "Alert cancelled successfully"}
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Failed to cancel alert: {e}")
        raise HTTPException(status_code=500, detail="Failed to cancel alert")

@api_router.get("/emergency/history/{user_id}", response_model=List[EmergencyAlert])
async def get_emergency_history(user_id: str):
    """Get emergency alert history for a user"""
    try:
        alerts = await db.emergency_alerts.find({"userId": user_id}).sort("timestamp", -1).to_list(100)
        return [EmergencyAlert(**alert) for alert in alerts]
        
    except Exception as e:
        logger.error(f"Failed to get emergency history: {e}")
        raise HTTPException(status_code=500, detail="Failed to get emergency history")

# Friends Management Endpoints
@api_router.post("/friends", response_model=Friend)
async def add_friend(friend_data: FriendCreate):
    """Add a new emergency contact"""
    try:
        friend_dict = friend_data.dict()
        friend_obj = Friend(**friend_dict)
        
        # Check if friend already exists for this user
        existing = await db.friends.find_one({
            "userId": friend_obj.userId,
            "name": friend_obj.name,
            "isActive": True
        })
        
        if existing:
            raise HTTPException(status_code=400, detail="Friend with this name already exists")
        
        result = await db.friends.insert_one(friend_obj.dict())
        logger.info(f"Friend added: {friend_obj.id}")
        
        return friend_obj
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Failed to add friend: {e}")
        raise HTTPException(status_code=500, detail="Failed to add friend")

@api_router.get("/friends/{user_id}", response_model=List[Friend])
async def get_friends(user_id: str):
    """Get all emergency contacts for a user"""
    try:
        friends = await db.friends.find({
            "userId": user_id,
            "isActive": True
        }).sort("addedAt", -1).to_list(100)
        
        return [Friend(**friend) for friend in friends]
        
    except Exception as e:
        logger.error(f"Failed to get friends: {e}")
        raise HTTPException(status_code=500, detail="Failed to get friends")

@api_router.delete("/friends/{friend_id}")
async def remove_friend(friend_id: str):
    """Remove an emergency contact"""
    try:
        result = await db.friends.update_one(
            {"id": friend_id},
            {"$set": {"isActive": False, "removedAt": datetime.now(timezone.utc)}}
        )
        
        if result.matched_count == 0:
            raise HTTPException(status_code=404, detail="Friend not found")
        
        return {"success": True, "message": "Friend removed successfully"}
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Failed to remove friend: {e}")
        raise HTTPException(status_code=500, detail="Failed to remove friend")

@api_router.post("/friends/{friend_id}/share-location")
async def share_location_with_friend(friend_id: str, location: LocationData):
    """Share current location with a specific friend"""
    try:
        friend = await db.friends.find_one({"id": friend_id, "isActive": True})
        if not friend:
            raise HTTPException(status_code=404, detail="Friend not found")
        
        # Store location share record
        share_record = {
            "id": str(uuid.uuid4()),
            "friendId": friend_id,
            "location": location.dict(),
            "timestamp": datetime.now(timezone.utc)
        }
        
        await db.location_shares.insert_one(share_record)
        
        # TODO: Send actual notification to friend (SMS/Email)
        logger.info(f"Location shared with friend: {friend_id}")
        
        return {"success": True, "message": "Location shared successfully"}
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Failed to share location: {e}")
        raise HTTPException(status_code=500, detail="Failed to share location")

# User Management Endpoints (Basic)
@api_router.post("/users", response_model=User)
async def create_user(user_data: UserCreate):
    """Create a new user account"""
    try:
        # Check if user already exists
        existing = await db.users.find_one({"email": user_data.email})
        if existing:
            raise HTTPException(status_code=400, detail="User with this email already exists")
        
        user_dict = user_data.dict()
        # Remove password from user object (in real app, hash it first)
        del user_dict["password"]
        user_obj = User(**user_dict)
        
        result = await db.users.insert_one(user_obj.dict())
        logger.info(f"User created: {user_obj.id}")
        
        return user_obj
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Failed to create user: {e}")
        raise HTTPException(status_code=500, detail="Failed to create user")

@api_router.get("/users/{user_id}", response_model=User)
async def get_user(user_id: str):
    """Get user information"""
    try:
        user = await db.users.find_one({"id": user_id, "isActive": True})
        if not user:
            raise HTTPException(status_code=404, detail="User not found")
        
        return User(**user)
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Failed to get user: {e}")
        raise HTTPException(status_code=500, detail="Failed to get user")

# Violence Detection Endpoint (Mock for ML integration)
@api_router.post("/violence/detect")
async def report_violence_detection(
    location: LocationData,
    confidence: float,
    video_data: Optional[str] = None
):
    """Report violence detection from AI system"""
    try:
        # Create emergency alert for violence detection
        alert_data = EmergencyAlertCreate(
            userId="system",
            location=location,
            silentMode=True,
            alertType="violence_detected",
            message=f"Violence detected with {confidence:.1%} confidence"
        )
        
        alert_dict = alert_data.dict()
        alert_obj = EmergencyAlert(**alert_dict)
        alert_obj.estimatedResponseTime = 180  # 3 minutes for violence detection
        
        result = await db.emergency_alerts.insert_one(alert_obj.dict())
        
        # TODO: Integrate with real-time dashboard
        # TODO: Trigger immediate security response
        
        logger.warning(f"Violence detected: {alert_obj.id} with {confidence:.1%} confidence")
        
        return {
            "alertId": alert_obj.id,
            "status": "alert_sent",
            "confidence": confidence,
            "estimatedResponseTime": alert_obj.estimatedResponseTime
        }
        
    except Exception as e:
        logger.error(f"Failed to process violence detection: {e}")
        raise HTTPException(status_code=500, detail="Failed to process violence detection")

# Include the router in the main app
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
