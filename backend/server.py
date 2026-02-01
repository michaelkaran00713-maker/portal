"""
School ERP Backend - FastAPI wrapper that provides the same API as tRPC
This file reimplements the tRPC endpoints as FastAPI routes for the Emergent platform
"""
from fastapi import FastAPI, HTTPException, Request, Response, Depends
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
from typing import Optional, List, Any
from datetime import datetime, timezone
import hashlib
import os
import jwt
from functools import wraps

app = FastAPI()

# CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# JWT Secret
JWT_SECRET = os.environ.get("COOKIE_SECRET", "school-erp-secret-key-2024")
COOKIE_NAME = "__session"

# In-memory database (same as the Node.js version)
users_db = {}
students_db = {}
classes_db = {}
notices_db = {}
subjects_db = {}
notifications_db = {}

# ID counters
user_id_counter = 1
student_id_counter = 1
class_id_counter = 1
notice_id_counter = 1
subject_id_counter = 1
notification_id_counter = 1

# Initialize admin user
def init_db():
    global user_id_counter
    admin_password = hashlib.sha256("admin".encode()).hexdigest()
    users_db[1] = {
        "id": 1,
        "openId": "admin",
        "name": "System Administrator",
        "email": "admin@school.com",
        "password": admin_password,
        "loginMethod": "password",
        "role": "admin",
        "phone": "9999999999",
        "isActive": True,
        "createdAt": datetime.now(timezone.utc).isoformat(),
        "updatedAt": datetime.now(timezone.utc).isoformat(),
        "lastSignedIn": None,
    }
    user_id_counter = 2

init_db()

# Helper functions
def hash_password(password: str) -> str:
    return hashlib.sha256(password.encode()).hexdigest()

def verify_password(password: str, hashed: str) -> bool:
    return hash_password(password) == hashed

def create_token(payload: dict) -> str:
    return jwt.encode(payload, JWT_SECRET, algorithm="HS256")

def verify_token(token: str) -> Optional[dict]:
    try:
        return jwt.decode(token, JWT_SECRET, algorithms=["HS256"])
    except:
        return None

def get_current_user(request: Request) -> Optional[dict]:
    token = request.cookies.get(COOKIE_NAME)
    if not token:
        return None
    payload = verify_token(token)
    if not payload:
        return None
    user_id = payload.get("userId")
    return users_db.get(user_id)

# Pydantic models
class LoginInput(BaseModel):
    email: str
    password: str

class RegisterInput(BaseModel):
    name: str
    email: str
    password: str
    role: str = "student"
    phone: Optional[str] = None

class StudentInput(BaseModel):
    name: str
    email: str
    password: str
    classId: int
    rollNumber: Optional[str] = None
    dateOfBirth: Optional[str] = None
    gender: str = "male"
    fatherName: Optional[str] = None
    motherName: Optional[str] = None
    guardianPhone: Optional[str] = None
    address: Optional[str] = None
    admissionDate: Optional[str] = None

class ClassInput(BaseModel):
    name: str
    section: str
    classNumber: str
    capacity: int = 40
    academicYear: str = "2024-2025"

class UserInput(BaseModel):
    name: str
    email: str
    password: str
    role: str = "teacher"
    phone: Optional[str] = None

class NoticeInput(BaseModel):
    title: str
    content: str
    type: str = "school"
    classId: Optional[int] = None

class SubjectInput(BaseModel):
    name: str
    code: str
    description: Optional[str] = None

# tRPC-style response wrapper
def trpc_response(data: Any):
    return {"result": {"data": {"json": data}}}

def trpc_batch_response(results: List[Any]):
    return [{"result": {"data": {"json": r}}} for r in results]

# Auth routes
@app.get("/api/trpc/auth.me")
async def auth_me(request: Request):
    user = get_current_user(request)
    if user:
        # Remove password from response
        safe_user = {k: v for k, v in user.items() if k != "password"}
        return trpc_response(safe_user)
    return trpc_response(None)

@app.post("/api/trpc/auth.login")
async def auth_login(request: Request, response: Response):
    body = await request.json()
    input_data = body.get("json", body.get("0", {}).get("json", body))
    
    email = input_data.get("email")
    password = input_data.get("password")
    
    # Find user
    user = None
    for u in users_db.values():
        if u.get("email") == email:
            user = u
            break
    
    if not user:
        raise HTTPException(status_code=401, detail="Invalid email or password")
    
    if not verify_password(password, user.get("password", "")):
        raise HTTPException(status_code=401, detail="Invalid email or password")
    
    if not user.get("isActive"):
        raise HTTPException(status_code=401, detail="Account is deactivated")
    
    # Update last sign in
    user["lastSignedIn"] = datetime.now(timezone.utc).isoformat()
    user["updatedAt"] = datetime.now(timezone.utc).isoformat()
    
    # Create token
    token = create_token({
        "userId": user["id"],
        "openId": user["openId"],
        "role": user["role"],
        "email": user["email"],
        "name": user["name"],
    })
    
    # Set cookie
    response.set_cookie(
        key=COOKIE_NAME,
        value=token,
        httponly=True,
        secure=True,
        samesite="none",
        max_age=7 * 24 * 60 * 60,
    )
    
    return trpc_response({
        "success": True,
        "user": {
            "id": user["id"],
            "name": user["name"],
            "email": user["email"],
            "role": user["role"],
        }
    })

@app.post("/api/trpc/auth.register")
async def auth_register(request: Request, response: Response):
    global user_id_counter
    body = await request.json()
    input_data = body.get("json", body.get("0", {}).get("json", body))
    
    email = input_data.get("email")
    
    # Check if email exists
    for u in users_db.values():
        if u.get("email") == email:
            raise HTTPException(status_code=400, detail="Email already registered")
    
    # Create user
    user_id = user_id_counter
    user_id_counter += 1
    
    user = {
        "id": user_id,
        "openId": f"user_{user_id}",
        "name": input_data.get("name"),
        "email": email,
        "password": hash_password(input_data.get("password")),
        "loginMethod": "password",
        "role": input_data.get("role", "student"),
        "phone": input_data.get("phone"),
        "isActive": True,
        "createdAt": datetime.now(timezone.utc).isoformat(),
        "updatedAt": datetime.now(timezone.utc).isoformat(),
        "lastSignedIn": datetime.now(timezone.utc).isoformat(),
    }
    users_db[user_id] = user
    
    # Create token
    token = create_token({
        "userId": user["id"],
        "openId": user["openId"],
        "role": user["role"],
        "email": user["email"],
        "name": user["name"],
    })
    
    response.set_cookie(
        key=COOKIE_NAME,
        value=token,
        httponly=True,
        secure=True,
        samesite="none",
        max_age=7 * 24 * 60 * 60,
    )
    
    return trpc_response({
        "success": True,
        "user": {
            "id": user["id"],
            "name": user["name"],
            "email": user["email"],
            "role": user["role"],
        }
    })

@app.post("/api/trpc/auth.logout")
async def auth_logout(response: Response):
    response.delete_cookie(COOKIE_NAME)
    return trpc_response({"success": True})

# Dashboard routes
@app.get("/api/trpc/dashboard.getStats")
async def dashboard_stats(request: Request):
    user = get_current_user(request)
    if not user or user.get("role") != "admin":
        raise HTTPException(status_code=403, detail="Admin access required")
    
    return trpc_response({
        "totalStudents": len(students_db),
        "totalClasses": len(classes_db),
        "totalTeachers": len([u for u in users_db.values() if u.get("role") == "teacher"]),
        "feesThisMonth": 0,
    })

# Students routes
@app.get("/api/trpc/students.getAll")
async def students_get_all(request: Request):
    return trpc_response(list(students_db.values()))

@app.post("/api/trpc/students.create")
async def students_create(request: Request):
    global student_id_counter, user_id_counter
    user = get_current_user(request)
    if not user or user.get("role") != "admin":
        raise HTTPException(status_code=403, detail="Admin access required")
    
    body = await request.json()
    input_data = body.get("json", body.get("0", {}).get("json", body))
    
    # Create user account for student
    user_id = user_id_counter
    user_id_counter += 1
    
    student_user = {
        "id": user_id,
        "openId": f"student_{user_id}",
        "name": input_data.get("name"),
        "email": input_data.get("email"),
        "password": hash_password(input_data.get("password")),
        "loginMethod": "password",
        "role": "student",
        "phone": input_data.get("guardianPhone"),
        "isActive": True,
        "createdAt": datetime.now(timezone.utc).isoformat(),
        "updatedAt": datetime.now(timezone.utc).isoformat(),
        "lastSignedIn": None,
    }
    users_db[user_id] = student_user
    
    # Create student record
    student_id = student_id_counter
    student_id_counter += 1
    
    student = {
        "id": student_id,
        "userId": user_id,
        "studentId": f"STU{str(student_id).zfill(5)}",
        "classId": input_data.get("classId"),
        "rollNumber": input_data.get("rollNumber"),
        "dateOfBirth": input_data.get("dateOfBirth"),
        "gender": input_data.get("gender", "male"),
        "fatherName": input_data.get("fatherName"),
        "motherName": input_data.get("motherName"),
        "guardianPhone": input_data.get("guardianPhone"),
        "address": input_data.get("address"),
        "admissionDate": input_data.get("admissionDate"),
        "isActive": True,
        "createdAt": datetime.now(timezone.utc).isoformat(),
        "updatedAt": datetime.now(timezone.utc).isoformat(),
    }
    students_db[student_id] = student
    
    return trpc_response({**student, "user": student_user})

@app.post("/api/trpc/students.delete")
async def students_delete(request: Request):
    user = get_current_user(request)
    if not user or user.get("role") != "admin":
        raise HTTPException(status_code=403, detail="Admin access required")
    
    body = await request.json()
    input_data = body.get("json", body.get("0", {}).get("json", body))
    student_id = input_data.get("id")
    
    if student_id in students_db:
        del students_db[student_id]
    
    return trpc_response({"success": True})

# Classes routes
@app.get("/api/trpc/classes.getAll")
async def classes_get_all(request: Request):
    return trpc_response(list(classes_db.values()))

@app.post("/api/trpc/classes.create")
async def classes_create(request: Request):
    global class_id_counter
    user = get_current_user(request)
    if not user or user.get("role") != "admin":
        raise HTTPException(status_code=403, detail="Admin access required")
    
    body = await request.json()
    input_data = body.get("json", body.get("0", {}).get("json", body))
    
    class_id = class_id_counter
    class_id_counter += 1
    
    class_record = {
        "id": class_id,
        "name": input_data.get("name"),
        "section": input_data.get("section"),
        "classNumber": input_data.get("classNumber"),
        "capacity": input_data.get("capacity", 40),
        "academicYear": input_data.get("academicYear", "2024-2025"),
        "isActive": True,
        "createdAt": datetime.now(timezone.utc).isoformat(),
        "updatedAt": datetime.now(timezone.utc).isoformat(),
    }
    classes_db[class_id] = class_record
    
    return trpc_response(class_record)

@app.post("/api/trpc/classes.delete")
async def classes_delete(request: Request):
    user = get_current_user(request)
    if not user or user.get("role") != "admin":
        raise HTTPException(status_code=403, detail="Admin access required")
    
    body = await request.json()
    input_data = body.get("json", body.get("0", {}).get("json", body))
    class_id = input_data.get("id")
    
    if class_id in classes_db:
        del classes_db[class_id]
    
    return trpc_response({"success": True})

# Users routes
@app.get("/api/trpc/users.getAll")
async def users_get_all(request: Request):
    user = get_current_user(request)
    if not user or user.get("role") != "admin":
        raise HTTPException(status_code=403, detail="Admin access required")
    
    # Return users without passwords
    safe_users = []
    for u in users_db.values():
        safe_user = {k: v for k, v in u.items() if k != "password"}
        safe_users.append(safe_user)
    
    return trpc_response(safe_users)

@app.post("/api/trpc/users.create")
async def users_create(request: Request):
    global user_id_counter
    user = get_current_user(request)
    if not user or user.get("role") != "admin":
        raise HTTPException(status_code=403, detail="Admin access required")
    
    body = await request.json()
    input_data = body.get("json", body.get("0", {}).get("json", body))
    
    email = input_data.get("email")
    for u in users_db.values():
        if u.get("email") == email:
            raise HTTPException(status_code=400, detail="Email already exists")
    
    user_id = user_id_counter
    user_id_counter += 1
    
    new_user = {
        "id": user_id,
        "openId": f"user_{user_id}",
        "name": input_data.get("name"),
        "email": email,
        "password": hash_password(input_data.get("password")),
        "loginMethod": "password",
        "role": input_data.get("role", "teacher"),
        "phone": input_data.get("phone"),
        "isActive": True,
        "createdAt": datetime.now(timezone.utc).isoformat(),
        "updatedAt": datetime.now(timezone.utc).isoformat(),
        "lastSignedIn": None,
    }
    users_db[user_id] = new_user
    
    safe_user = {k: v for k, v in new_user.items() if k != "password"}
    return trpc_response(safe_user)

# Notices routes
@app.get("/api/trpc/notices.getAll")
async def notices_get_all(request: Request):
    return trpc_response(list(notices_db.values()))

@app.post("/api/trpc/notices.create")
async def notices_create(request: Request):
    global notice_id_counter
    user = get_current_user(request)
    if not user or user.get("role") != "admin":
        raise HTTPException(status_code=403, detail="Admin access required")
    
    body = await request.json()
    input_data = body.get("json", body.get("0", {}).get("json", body))
    
    notice_id = notice_id_counter
    notice_id_counter += 1
    
    notice = {
        "id": notice_id,
        "title": input_data.get("title"),
        "content": input_data.get("content"),
        "type": input_data.get("type", "school"),
        "classId": input_data.get("classId"),
        "createdBy": user.get("id"),
        "isActive": True,
        "createdAt": datetime.now(timezone.utc).isoformat(),
        "updatedAt": datetime.now(timezone.utc).isoformat(),
    }
    notices_db[notice_id] = notice
    
    return trpc_response(notice)

@app.post("/api/trpc/notices.delete")
async def notices_delete(request: Request):
    user = get_current_user(request)
    if not user or user.get("role") != "admin":
        raise HTTPException(status_code=403, detail="Admin access required")
    
    body = await request.json()
    input_data = body.get("json", body.get("0", {}).get("json", body))
    notice_id = input_data.get("id")
    
    if notice_id in notices_db:
        del notices_db[notice_id]
    
    return trpc_response({"success": True})

# Subjects routes
@app.get("/api/trpc/subjects.getAll")
async def subjects_get_all(request: Request):
    return trpc_response(list(subjects_db.values()))

@app.post("/api/trpc/subjects.create")
async def subjects_create(request: Request):
    global subject_id_counter
    user = get_current_user(request)
    if not user or user.get("role") != "admin":
        raise HTTPException(status_code=403, detail="Admin access required")
    
    body = await request.json()
    input_data = body.get("json", body.get("0", {}).get("json", body))
    
    subject_id = subject_id_counter
    subject_id_counter += 1
    
    subject = {
        "id": subject_id,
        "name": input_data.get("name"),
        "code": input_data.get("code"),
        "description": input_data.get("description"),
        "isActive": True,
        "createdAt": datetime.now(timezone.utc).isoformat(),
        "updatedAt": datetime.now(timezone.utc).isoformat(),
    }
    subjects_db[subject_id] = subject
    
    return trpc_response(subject)

# Notifications routes
@app.get("/api/trpc/notifications.getMyNotifications")
async def notifications_get_my(request: Request):
    user = get_current_user(request)
    if not user:
        return trpc_response([])
    
    user_notifications = [n for n in notifications_db.values() if n.get("userId") == user.get("id")]
    return trpc_response(user_notifications)

@app.post("/api/trpc/notifications.markAsRead")
async def notifications_mark_read(request: Request):
    body = await request.json()
    input_data = body.get("json", body.get("0", {}).get("json", body))
    notification_id = input_data.get("id")
    
    if notification_id in notifications_db:
        notifications_db[notification_id]["isRead"] = True
    
    return trpc_response({"success": True})

# Batch request handler
@app.get("/api/trpc/{procedures:path}")
async def trpc_batch_get(procedures: str, request: Request):
    """Handle batch GET requests"""
    # Parse procedures like "auth.me,dashboard.getStats,students.getAll"
    proc_list = procedures.split(",")
    results = []
    
    for proc in proc_list:
        proc = proc.strip()
        if proc == "auth.me":
            user = get_current_user(request)
            results.append(user)
        elif proc == "dashboard.getStats":
            user = get_current_user(request)
            if user and user.get("role") == "admin":
                results.append({
                    "totalStudents": len(students_db),
                    "totalClasses": len(classes_db),
                    "totalTeachers": len([u for u in users_db.values() if u.get("role") == "teacher"]),
                    "feesThisMonth": 0,
                })
            else:
                results.append(None)
        elif proc == "students.getAll":
            results.append(list(students_db.values()))
        elif proc == "classes.getAll":
            results.append(list(classes_db.values()))
        elif proc == "users.getAll":
            safe_users = [{k: v for k, v in u.items() if k != "password"} for u in users_db.values()]
            results.append(safe_users)
        elif proc == "notices.getAll":
            results.append(list(notices_db.values()))
        elif proc == "subjects.getAll":
            results.append(list(subjects_db.values()))
        elif proc == "notifications.getMyNotifications":
            user = get_current_user(request)
            if user:
                user_notifications = [n for n in notifications_db.values() if n.get("userId") == user.get("id")]
                results.append(user_notifications)
            else:
                results.append([])
        else:
            results.append(None)
    
    return trpc_batch_response(results)

@app.post("/api/trpc/{procedures:path}")
async def trpc_batch_post(procedures: str, request: Request, response: Response):
    """Handle batch POST requests"""
    proc_list = procedures.split(",")
    body = await request.json()
    results = []
    
    for i, proc in enumerate(proc_list):
        proc = proc.strip()
        # Get input for this procedure (batch format uses index)
        input_data = body.get(str(i), body).get("json", body.get("json", {}))
        
        if proc == "auth.login":
            email = input_data.get("email")
            password = input_data.get("password")
            
            user = None
            for u in users_db.values():
                if u.get("email") == email:
                    user = u
                    break
            
            if not user or not verify_password(password, user.get("password", "")):
                raise HTTPException(status_code=401, detail="Invalid email or password")
            
            if not user.get("isActive"):
                raise HTTPException(status_code=401, detail="Account is deactivated")
            
            user["lastSignedIn"] = datetime.now(timezone.utc).isoformat()
            user["updatedAt"] = datetime.now(timezone.utc).isoformat()
            
            token = create_token({
                "userId": user["id"],
                "openId": user["openId"],
                "role": user["role"],
                "email": user["email"],
                "name": user["name"],
            })
            
            response.set_cookie(
                key=COOKIE_NAME,
                value=token,
                httponly=True,
                secure=True,
                samesite="none",
                max_age=7 * 24 * 60 * 60,
            )
            
            results.append({
                "success": True,
                "user": {
                    "id": user["id"],
                    "name": user["name"],
                    "email": user["email"],
                    "role": user["role"],
                }
            })
        elif proc == "auth.logout":
            response.delete_cookie(COOKIE_NAME)
            results.append({"success": True})
        else:
            results.append(None)
    
    return trpc_batch_response(results)

# Health check
@app.get("/api/health")
async def health():
    return {"status": "ok", "service": "school-erp-api"}

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8001)
