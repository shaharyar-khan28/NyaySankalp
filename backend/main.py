import os
import ssl

# Disable SSL certificate verification globally (for requests, urllib3, httpx, and urllib)
try:
    orig_wrap_socket = ssl.SSLContext.wrap_socket
    def unverified_wrap_socket(self, sock, *args, **kwargs):
        self.check_hostname = False
        self.verify_mode = ssl.CERT_NONE
        return orig_wrap_socket(self, sock, *args, **kwargs)
    ssl.SSLContext.wrap_socket = unverified_wrap_socket
except Exception:
    pass

try:
    ssl._create_default_https_context = ssl._create_unverified_context
except AttributeError:
    pass

from flask import Flask, request, jsonify, send_from_directory
from flask_cors import CORS
import json
import uuid
import datetime
import hashlib
import hmac
import base64
import time
import secrets
import re
from dotenv import load_dotenv
import google.generativeai as genai

load_dotenv()

UPLOAD_FOLDER = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'uploads')
os.makedirs(UPLOAD_FOLDER, exist_ok=True)

# Initialize Gemini AI
api_key = os.getenv("GEMINI_API_KEY")
if api_key:
    # Use 'rest' transport instead of default gRPC to bypass gRPC SSL issues
    genai.configure(api_key=api_key, transport='rest')
    model_json = genai.GenerativeModel('gemini-2.5-flash', generation_config={"response_mime_type": "application/json"})
    model_text = genai.GenerativeModel('gemini-2.5-flash')
else:
    model_json = None
    model_text = None

app = Flask(__name__)

# Restrict CORS to configured origins (or localhost + Vercel deployments by default)
allowed_origins_env = os.getenv("ALLOWED_ORIGINS", "").strip()
if allowed_origins_env:
    cors_origins = [o.strip() for o in allowed_origins_env.split(",") if o.strip()]
else:
    cors_origins = [
        re.compile(r"^http://(localhost|127\.0\.0\.1)(:\d+)?$"),
        re.compile(r"^https://[a-zA-Z0-9-]+\.vercel\.app$"),
    ]
CORS(app, resources={r"/*": {"origins": cors_origins}})

# File-Based Database for Persisting Data
DB_FILE = os.path.join(os.path.dirname(__file__), "database.json")
AUTH_SECRET_FILE = os.path.join(os.path.dirname(__file__), ".auth_secret")
TOKEN_TTL_SECONDS = 7 * 24 * 60 * 60


def _get_auth_secret() -> bytes:
    env_secret = os.getenv("AUTH_SECRET", "").strip()
    if env_secret:
        return env_secret.encode("utf-8")
    if os.path.exists(AUTH_SECRET_FILE):
        with open(AUTH_SECRET_FILE, "r", encoding="utf-8") as f:
            secret_str = f.read().strip()
            if secret_str:
                return secret_str.encode("utf-8")
    secret_str = secrets.token_hex(32)
    try:
        with open(AUTH_SECRET_FILE, "w", encoding="utf-8") as f:
            f.write(secret_str)
    except Exception:
        pass
    return secret_str.encode("utf-8")


AUTH_SECRET = _get_auth_secret()


def create_auth_token(email: str) -> str:
    payload = {"email": email, "exp": int(time.time()) + TOKEN_TTL_SECONDS}
    payload_bytes = json.dumps(payload, separators=(",", ":")).encode("utf-8")
    payload_b64 = base64.urlsafe_b64encode(payload_bytes).decode("ascii").rstrip("=")
    sig = hmac.new(AUTH_SECRET, payload_b64.encode("ascii"), hashlib.sha256).digest()
    sig_b64 = base64.urlsafe_b64encode(sig).decode("ascii").rstrip("=")
    return f"{payload_b64}.{sig_b64}"


def verify_auth_token(token: str):
    try:
        payload_b64, sig_b64 = token.split(".", 1)
        expected_sig = hmac.new(AUTH_SECRET, payload_b64.encode("ascii"), hashlib.sha256).digest()
        expected_b64 = base64.urlsafe_b64encode(expected_sig).decode("ascii").rstrip("=")
        if not hmac.compare_digest(sig_b64, expected_b64):
            return None
        padded = payload_b64 + "=" * (-len(payload_b64) % 4)
        payload = json.loads(base64.urlsafe_b64decode(padded).decode("utf-8"))
        if int(payload.get("exp", 0)) < int(time.time()):
            return None
        email = payload.get("email")
        return email.strip().lower() if isinstance(email, str) and email.strip() else None
    except Exception:
        return None


# Password Hashing Helpers
def hash_password(password, salt=None):
    if not salt:
        salt = secrets.token_hex(16)
    hashed = hashlib.sha256((password + salt).encode('utf-8')).hexdigest()
    return f"{salt}:{hashed}"


def verify_password(stored_password, provided_password):
    try:
        salt, _ = stored_password.split(':')
        return hmac.compare_digest(hash_password(provided_password, salt), stored_password)
    except Exception:
        return False


def get_current_user_email(allow_query_token: bool = False):
    auth_header = request.headers.get("Authorization", "")
    if auth_header.startswith("Bearer "):
        token = auth_header[7:].strip()
        if token:
            return verify_auth_token(token)
    if allow_query_token:
        query_token = request.args.get("token", "").strip()
        if query_token:
            return verify_auth_token(query_token)
    return None

def load_db():
    if not os.path.exists(DB_FILE):
        # Initialize default cases for a friendly first start
        default_cases = [
            { 
                "id": "1", 
                "title": "State vs. Malhotra", 
                "case_type": "Criminal", 
                "status": "Analyzed", 
                "description": "Accused charged under IPC 307 for alleged attempt to murder following a street brawl. Defense claims self-defense.", 
                "created_at": (datetime.datetime.now() - datetime.timedelta(days=2)).isoformat(),
                "analysis_id": "1",
                "owner_email": "demo@nyaysankalp.ai"
            },
            { 
                "id": "2", 
                "title": "Reliance vs. Amazon", 
                "case_type": "Corporate", 
                "status": "Analyzing", 
                "description": "Contractual dispute regarding exclusivity clauses in retail expansion agreement.", 
                "created_at": (datetime.datetime.now() - datetime.timedelta(days=1)).isoformat(),
                "owner_email": "demo@nyaysankalp.ai"
            }
        ]
        default_analyses = {
            "1": {
                "title": "State vs. Malhotra",
                "case_type": "Criminal",
                "analysis_summary": "State vs. Malhotra involves charges under Section 307 of the IPC. The primary dispute centers around whether the accused acted in self-defense during a physical altercation.",
                "ipc_sections": [
                    "Section 307 IPC (Attempt to Murder) - Relates to the core charge brought by the state.",
                    "Section 96-106 IPC (Right of Private Defence) - The legal justification claimed by the accused."
                ],
                "past_judgments": [
                    {
                        "title": "State of MP vs. Salim (2005)",
                        "year": "2005",
                        "verdict": "Conviction upheld but sentence reduced",
                        "duration": "3 Years",
                        "winning_reason": "Prosecution proved intentional injury to vital organs using a weapon.",
                        "losing_reason": "Accused failed to substantiate the plea of sudden provocation.",
                        "court_type": "SCR"
                    },
                    {
                        "title": "Darshan Singh vs. State of Punjab (2010)",
                        "year": "2010",
                        "verdict": "Acquitted on grounds of private defence",
                        "duration": "4.5 Years",
                        "winning_reason": "Accused demonstrated reasonable apprehension of death or grievous hurt.",
                        "losing_reason": "State failed to prove the accused exceeded the right of private defence.",
                        "court_type": "SCR"
                    },
                    {
                        "title": "State of Maharashtra vs. Kashirao (Bombay HC)",
                        "year": "2003",
                        "verdict": "Allowed - Acquitted",
                        "duration": "2.8 Years",
                        "winning_reason": "Absence of intention to murder; injuries were superficial.",
                        "losing_reason": "Complainant's testimony was inconsistent and lacked medical corroboration.",
                        "court_type": "High Court"
                    },
                    {
                        "title": "Hari Kishan vs. Sukhbir Singh (1988)",
                        "year": "1988",
                        "verdict": "Sentence commuted to compensation",
                        "duration": "5 Years",
                        "winning_reason": "Court balanced justice by ordering financial rehabilitation of victim rather than incarceration.",
                        "losing_reason": "Accused's intent to kill was not established beyond reasonable doubt.",
                        "court_type": "SCR"
                    },
                    {
                        "title": "Viren vs. State of UP (Allahabad HC)",
                        "year": "2020",
                        "verdict": "Dismissed - Appeal rejected",
                        "duration": "1.5 Years",
                        "winning_reason": "State produced robust eyewitness testimony verifying pre-meditated attack.",
                        "losing_reason": "Defense failed to reconcile contradictory statements of key defense witnesses.",
                        "court_type": "High Court"
                    }
                ],
                "strategy": "Emphasize medical reports showing minor/superficial injuries to refute the 'intent to murder' required for Section 307. Build a strong timeline demonstrating the complainant was the aggressor, establishing the right of private defense.",
                "credibility": "High",
                "credibility_reason": "Supported by contradictory prosecution statements and medical evidence showing no major trauma.",
                "strength_score": 75,
                "outcome_prediction": "Likely acquittal under IPC 307, but possible minor conviction under IPC 324 (voluntarily causing hurt) if self-defense is deemed exceeded.",
                "remedies": ["Filing for regular bail under CrPC 439", "Seeking compounding of offense if applicable"],
                "next_actions": [
                    "Secure certified copies of the medico-legal certificate (MLC).",
                    "File an application for summoning independent eyewitnesses.",
                    "Prepare cross-examination points for the investigating officer regarding delay in FIR filing."
                ]
              }
            }
        
        demo_user = {
            "email": "demo@nyaysankalp.ai",
            "password_hash": hash_password("demo123"),
            "full_name": "Adv. Rajesh Sharma",
            "firm_name": "Sharma & Associates Legal LLP"
        }
        
        save_db(default_cases, default_analyses, [demo_user])
        return default_cases, default_analyses, [demo_user]
        
    try:
        with open(DB_FILE, "r", encoding="utf-8") as f:
            data = json.load(f)
            cases = data.get("cases", [])
            analyses = data.get("analyses", {})
            users = data.get("users", [])
            
            # Seeding check for existing databases
            if not users:
                demo_user = {
                    "email": "demo@nyaysankalp.ai",
                    "password_hash": hash_password("demo123"),
                    "full_name": "Adv. Rajesh Sharma",
                    "firm_name": "Sharma & Associates Legal LLP"
                }
                users = [demo_user]
                for c in cases:
                    if 'owner_email' not in c:
                        c['owner_email'] = "demo@nyaysankalp.ai"
                save_db(cases, analyses, users)
                
            return cases, analyses, users
    except Exception as e:
        print("Error loading database:", e)
        return [], {}, []

def save_db(cases, analyses, users):
    try:
        with open(DB_FILE, "w", encoding="utf-8") as f:
            json.dump({"cases": cases, "analyses": analyses, "users": users}, f, indent=2, ensure_ascii=False)
    except Exception as e:
        print("Error saving database:", e)

@app.route("/", methods=["GET"])
def root():
    return jsonify({"message": "Nyay Sankalp AI Backend v5 (Auth Integration) is operational"})

# --- Authentication Endpoints ---
@app.route("/auth/signup/", methods=["POST"])
def auth_signup():
    data = request.json
    email = data.get("email", "").strip().lower()
    password = data.get("password", "")
    full_name = data.get("fullName", "")
    firm_name = data.get("firmName", "")
    
    if not email or not password:
        return jsonify({"detail": "Email and password are required."}), 400
        
    cases, analyses, users = load_db()
    
    if any(u.get("email") == email for u in users):
        return jsonify({"detail": "An advocate account with this email already exists."}), 400
        
    new_user = {
        "email": email,
        "password_hash": hash_password(password),
        "full_name": full_name,
        "firm_name": firm_name
    }
    users.append(new_user)
    save_db(cases, analyses, users)
    
    return jsonify({
        "email": email,
        "fullName": full_name,
        "firmName": firm_name,
        "token": create_auth_token(email)
    }), 201

@app.route("/auth/login/", methods=["POST"])
def auth_login():
    data = request.json
    email = data.get("email", "").strip().lower()
    password = data.get("password", "")
    
    if not email or not password:
        return jsonify({"detail": "Email and password are required."}), 400
        
    cases, analyses, users = load_db()
    
    user = next((u for u in users if u.get("email") == email), None)
    if not user or not verify_password(user.get("password_hash"), password):
        return jsonify({"detail": "Invalid credentials. Please verify your email and password."}), 401
        
    return jsonify({
        "email": user.get("email"),
        "fullName": user.get("full_name"),
        "firmName": user.get("firm_name"),
        "token": create_auth_token(user.get("email"))
    }), 200

# --- Case Portfolio Endpoints (Auth Guarded) ---
@app.route("/cases/", methods=["GET", "POST"])
def manage_cases():
    email = get_current_user_email()
    if not email:
        return jsonify({"detail": "Unauthorized. Active advocate session is required."}), 401
        
    cases, analyses, users = load_db()
    
    if request.method == "GET":
        user_cases = [c for c in cases if c.get('owner_email') == email]
        sorted_cases = sorted(user_cases, key=lambda x: x.get('created_at', ''), reverse=True)
        return jsonify(sorted_cases)
        
    if request.method == "POST":
        data = request.json
        case_dict = {
            "id": str(uuid.uuid4()),
            "title": data.get("title", ""),
            "case_type": data.get("case_type", ""),
            "status": data.get("status", "Analyzing"),
            "description": data.get("description", ""),
            "created_at": datetime.datetime.now().isoformat(),
            "owner_email": email
        }
        cases.append(case_dict)
        save_db(cases, analyses, users)
        return jsonify(case_dict)

@app.route("/cases/<case_id>/", methods=["DELETE"])
def delete_case(case_id):
    email = get_current_user_email()
    if not email:
        return jsonify({"detail": "Unauthorized"}), 401
        
    cases, analyses, users = load_db()
    
    case_obj = next((c for c in cases if c['id'] == case_id), None)
    if not case_obj:
        return jsonify({"detail": "Case not found."}), 404
    if case_obj.get('owner_email') != email:
        return jsonify({"detail": "Forbidden. You do not own this case."}), 403
        
    new_cases = [c for c in cases if c['id'] != case_id]
    if case_id in analyses:
        del analyses[case_id]
        
    save_db(new_cases, analyses, users)
    return jsonify({"success": True, "message": "Case deleted successfully"})

@app.route("/cases/<case_id>/analysis/", methods=["GET"])
def get_case_analysis(case_id):
    email = get_current_user_email()
    if not email:
        return jsonify({"detail": "Unauthorized"}), 401
        
    cases, analyses, users = load_db()
    
    case_obj = next((c for c in cases if c['id'] == case_id), None)
    if not case_obj:
        return jsonify({"detail": "Case brief not found."}), 404
    if case_obj.get('owner_email') != email:
        return jsonify({"detail": "Forbidden. Access denied."}), 403
        
    analysis_data = analyses.get(case_id)
    if not analysis_data:
        return jsonify({"detail": "Analysis not found for this case"}), 404
        
    evidence_text = analysis_data.get("evidence_text", "")
    document_name = analysis_data.get("document_name", "")
    evidence_url = analysis_data.get("evidence_url", "")
    
    if not evidence_text:
        evidence_text = case_obj.get("evidence_text", "")
    if not document_name:
        document_name = case_obj.get("document_name", "")
    if not evidence_url:
        evidence_url = case_obj.get("evidence_url", "")
        
    desc = case_obj.get("description", "")
    if "[Evidence Document:" in desc:
        parts = desc.split("[Evidence Document:", 1)
        if len(parts) > 1:
            subparts = parts[1].split("]", 1)
            if len(subparts) > 1:
                if not document_name:
                    document_name = subparts[0].strip()
                if not evidence_text:
                    evidence_text = subparts[1].strip()
                    
    if not evidence_url and document_name:
        if os.path.exists(os.path.join(UPLOAD_FOLDER, document_name)):
            evidence_url = f"/uploads/{document_name}"
            
    return jsonify({
        **analysis_data, 
        "case_id": case_id, 
        "evidence_text": evidence_text,
        "document_name": document_name,
        "evidence_url": evidence_url
    })

@app.route("/metrics/", methods=["GET"])
def get_metrics():
    email = get_current_user_email()
    if not email:
        return jsonify({"detail": "Unauthorized"}), 401
        
    cases, analyses, users = load_db()
    user_cases = [c for c in cases if c.get('owner_email') == email]
    total_cases = len(user_cases)
    
    user_analyses = {k: v for k, v in analyses.items() if any(c['id'] == k and c.get('owner_email') == email for c in cases)}
    
    if not user_analyses:
        return jsonify({
            "total_records": total_cases,
            "bail_success_prob": "N/A",
            "trial_duration": "N/A",
            "relevant_precedents": 0
        })
        
    total_score = 0
    total_precedents = 0
    
    for r in user_analyses.values():
        total_score += r.get("strength_score", 0)
        total_precedents += len(r.get("past_judgments", []))
        
    avg_score = total_score / len(user_analyses)
    bail_prob = f"{avg_score:.1f}%"
    duration = "1.8 Yrs" if avg_score > 70 else "3.2 Yrs"
    
    return jsonify({
        "total_records": total_cases,
        "bail_success_prob": bail_prob,
        "trial_duration": duration,
        "relevant_precedents": total_precedents
    })

@app.route("/uploads/<filename>", methods=["GET"])
def get_uploaded_file(filename):
    email = get_current_user_email(allow_query_token=True)
    if not email:
        return jsonify({"detail": "Unauthorized"}), 401

    cases, _, _ = load_db()
    target_url = f"/uploads/{filename}"
    matching_cases = [c for c in cases if c.get("evidence_url") == target_url or c.get("document_name") == filename]
    if matching_cases and not any(c.get("owner_email") == email for c in matching_cases):
        return jsonify({"detail": "Forbidden. Access denied."}), 403

    return send_from_directory(UPLOAD_FOLDER, filename)

@app.route("/analyze-document/", methods=["POST"])
def analyze_document():
    if not model_text:
        return jsonify({"detail": "Gemini API Key is missing. Cannot perform live AI analysis."}), 500
        
    email = get_current_user_email()
    if not email:
        return jsonify({"detail": "Unauthorized"}), 401
        
    if 'file' not in request.files:
        return jsonify({"detail": "No file part in the request"}), 400
        
    file = request.files['file']
    if file.filename == '':
        return jsonify({"detail": "No selected file"}), 400
        
    try:
        file_bytes = file.read()
        mime_type = file.content_type
        
        # Save file to uploads folder
        ext = os.path.splitext(file.filename)[1]
        unique_name = f"{uuid.uuid4()}{ext}"
        filepath = os.path.join(UPLOAD_FOLDER, unique_name)
        with open(filepath, "wb") as f:
            f.write(file_bytes)
            
        file_url = f"/uploads/{unique_name}"
        
        prompt = """
        Analyze the attached legal document, petition, charge sheet, or evidence file. 
        Extract and summarize all the key case facts, allegations, involved parties, date of incident, and any evidence mentioned in the document.
        Return a clean, detailed, and professional summary that can be appended to the case facts. Include bullet points for evidence.
        """
        
        response = model_text.generate_content([
            prompt,
            {
                "mime_type": mime_type,
                "data": file_bytes
            }
        ])
        
        extracted_text = response.text.strip()
        return jsonify({"text": extracted_text, "file_url": file_url})
        
    except Exception as e:
        print("Document Analysis Error:", str(e))
        return jsonify({"detail": f"Failed to analyze document: {str(e)}"}), 500



@app.route("/analyze-workflow/", methods=["POST"])
def analyze_workflow():
    if not model_json:
        return jsonify({"detail": "Gemini API Key is missing. Cannot perform live AI analysis."}), 500
        
    email = get_current_user_email()
    if not email:
        return jsonify({"detail": "Unauthorized"}), 401
        
    data = request.json
    facts = data.get("facts", "").strip()
    custom_title = data.get("title", "").strip()
    
    prompt = f"""
    You are an expert Indian Legal AI Assistant named Nyay Sankalp.
    Analyze the following case facts and provide a structured legal strategy report.
    
    Facts: {facts}
    
    Respond EXACTLY in this JSON format. Do not add markdown blocks around the JSON.
    {{
      "title": "A suitable Case Title / Reference generated from the facts (e.g. State of Maharashtra vs. Sonu or Name vs. Name. If no specific parties are mentioned, generate a short 3-4 word description title like Warehouse Theft Allegation)",
      "case_type": "The legal classification of the case. Must be exactly one of: Criminal, Civil, Corporate, Family",
      "analysis_summary": "A 2-sentence professional summary of the case facts.",
      "ipc_sections": ["Section X: Section Title (Brief Description of what it is)", "Section Y: Section Title (Brief Description)"],
      "past_judgments": [
        {{
          "title": "Name v. Name",
          "year": "YYYY",
          "verdict": "Verdict / outcome (e.g. Acquitted, Conviction upheld, Bail granted, Petition dismissed)",
          "duration": "Case duration (e.g. 2.5 Years, 4 Years)",
          "winning_reason": "Reason why the winning party won that case.",
          "losing_reason": "Reason why the losing party failed/lost that case.",
          "court_type": "The court classification. Must be 'SCR' if decided by the Supreme Court of India, or 'High Court' if decided by a state High Court."
        }}
      ],
      "strategy": "Recommended legal actions on the entered case with the best strategy to reach or get a win.",
      "credibility": "High / Medium / Low",
      "credibility_reason": "Detailed explanation of why the case gets that credibility level based on consistency, evidence availability, or contradictions.",
      "strength_score": 85,
      "outcome_prediction": "Predicted outcome of the case in 2 sentences.",
      "remedies": ["Remedy 1", "Remedy 2"],
      "next_actions": ["Action 1", "Action 2", "Action 3"]
    }}
    
    CRITICAL PRECEDENT CONSTRAINT:
    1. If the case facts are extremely brief, gibberish, test characters, or completely lack legal substance (like random letters or a single word), you MUST set "past_judgments": [] (an empty array) and "ipc_sections": [] (an empty array) instead of hallucinating random or placeholder cases.
    2. All 5 past_judgments MUST be actual, genuine, and real Indian legal precedents. Do not manufacture fake case names, years, or citations.
    3. All 5 past_judgments MUST be recent legal precedents decided between 2018 and 2026. Do not suggest older judgments from before 2018 under any circumstances.
    
    The strength_score should be an integer between 0 and 100 representing the probability of a favorable outcome based on the facts provided.
    Ensure exactly 5 past_judgments are provided based on real Indian legal precedents when facts are sufficient. For a balanced and realistic portfolio, always return a combination of exactly 3 Supreme Court (SCR) and 2 High Court precedents.
    """
    
    try:
        response = model_json.generate_content(prompt)
        result_text = response.text.strip()
        
        # Parse the JSON response
        analysis_data = json.loads(result_text)
        
        # Retrieve the generated title and case type
        title = custom_title if custom_title else analysis_data.get("title", "Case Analysis")
        analysis_data["title"] = title
        case_type = analysis_data.get("case_type", "Criminal")
        
        # Store in our persistent DB
        cases, analyses, users = load_db()
        
        evidence_text = data.get("evidence_text", "")
        document_name = data.get("document_name", "")
        evidence_url = data.get("evidence_url", "")
        
        # Generate a unique ID if it doesn't match an existing case owned by the user
        case_id = None
        for c in cases:
            if c['title'] == title and c.get('owner_email') == email:
                c['status'] = "Analyzed"
                c['evidence_text'] = evidence_text
                c['document_name'] = document_name
                c['evidence_url'] = evidence_url
                case_id = c['id']
                c['analysis_id'] = case_id
                break
                
        if not case_id:
            # Create case on the fly if it doesn't exist
            case_id = str(uuid.uuid4())
            case_dict = {
                "id": case_id,
                "title": title,
                "case_type": case_type,
                "status": "Analyzed",
                "description": facts,
                "evidence_text": evidence_text,
                "document_name": document_name,
                "evidence_url": evidence_url,
                "created_at": datetime.datetime.now().isoformat(),
                "analysis_id": case_id,
                "owner_email": email
            }
            cases.append(case_dict)
            
        analyses[case_id] = analysis_data
        analyses[case_id]['evidence_text'] = evidence_text
        analyses[case_id]['document_name'] = document_name
        analyses[case_id]['evidence_url'] = evidence_url
        save_db(cases, analyses, users)
        
        # Return analysis along with the case_id
        return jsonify({**analysis_data, "case_id": case_id, "evidence_text": evidence_text, "document_name": document_name, "evidence_url": evidence_url})
        
    except Exception as e:
        print("AI Error:", str(e))
        return jsonify({"detail": "Failed to generate AI analysis. Please try again."}), 500

@app.route("/chat/", methods=["POST"])
def chat():
    if not model_text:
        return jsonify({"detail": "Gemini API Key is missing. Cannot perform live AI analysis."}), 500
        
    email = get_current_user_email()
    if not email:
        return jsonify({"detail": "Unauthorized"}), 401
        
    data = request.json
    case_id = data.get("case_id", "")
    messages = data.get("messages", [])
    
    # Load case context to give Gemini context about the specific case
    cases, analyses, users = load_db()
    case_obj = next((c for c in cases if c['id'] == case_id), None)
    if not case_obj:
        return jsonify({"detail": "Case not found."}), 404
    if case_obj.get('owner_email') != email:
        return jsonify({"detail": "Forbidden. Access denied."}), 403
        
    analysis_obj = analyses.get(case_id, None)
    
    context = ""
    if case_obj:
        context += f"Case Title: {case_obj.get('title')}\nCase Type: {case_obj.get('case_type')}\nFacts: {case_obj.get('description')}\n"
    if analysis_obj:
        context += f"AI Legal Strategy: {analysis_obj.get('strategy')}\n"
        context += f"IPC/CrPC Sections: {', '.join(analysis_obj.get('ipc_sections', []))}\n"
        context += f"Predicted Outcome: {analysis_obj.get('outcome_prediction')}\n"
        context += f"Strength Score: {analysis_obj.get('strength_score')}%\n"
        context += f"Case Credibility: {analysis_obj.get('credibility')} ({analysis_obj.get('credibility_reason')})\n"
        
    chat_prompt = f"""
    You are Nyay Sankalp, an expert Indian Legal AI Assistant. 
    You are assisting an advocate with the following case:
    {context}
    
    CRITICAL CONSTRAINTS:
    1. If the advocate's query is a short conversational acknowledgment, feedback, or greeting (e.g. "ok", "yes", "hello", "thanks", "sure", "got it", "i see", "fine", "alright"), respond with exactly a single short sentence (e.g. "Alright. Let me know what specific legal strategy question you have next." or "Understood. How can I assist you further with this case?"). DO NOT explain case facts, legal strategies, or list options in response to these short feedbacks.
    2. For actual legal queries, provide deep, precise, and highly practical responses based on Indian law (IPC, CrPC, etc.).
    3. Keep responses deep but concise. A response should be structurally precise and short (typically 1-3 short paragraphs or 5-10 lines), focusing strictly on direct legal answers, relevant sections, and case laws. Do not output lengthy verbose explanations.
    4. When providing list items, evidence lists, or sequential steps, format them using clear, line-by-line bullet points (e.g. starting with '* ' or '1. ' on new lines) so that the formatting remains clean, readable, and structured for the advocate.
    """
    
    history_str = ""
    for msg in messages:
        role_label = "Advocate" if msg.get("role") == "user" else "Assistant"
        history_str += f"{role_label}: {msg.get('content')}\n"
        
    prompt = f"{chat_prompt}\n\nConversation History:\n{history_str}\nAssistant:"
    
    try:
        response = model_text.generate_content(prompt)
        reply = response.text.strip()
        return jsonify({"reply": reply})
    except Exception as e:
        print("Chat Error:", str(e))
        return jsonify({"detail": f"Failed to get AI response: {str(e)}"}), 500

@app.route("/draft-petition/", methods=["POST"])
def draft_petition():
    if not model_text:
        return jsonify({"detail": "Gemini API Key is missing. Cannot perform live AI analysis."}), 500
        
    email = get_current_user_email()
    if not email:
        return jsonify({"detail": "Unauthorized"}), 401
        
    data = request.json
    case_id = data.get("case_id", "")
    petition_type = data.get("petition_type", "Bail Application")
    
    cases, analyses, users = load_db()
    case_obj = next((c for c in cases if c['id'] == case_id), None)
    if not case_obj:
        return jsonify({"detail": "Case not found."}), 404
    if case_obj.get('owner_email') != email:
        return jsonify({"detail": "Forbidden. Access denied."}), 403
        
    analysis_obj = analyses.get(case_id, None)
    
    context = f"Case Title: {case_obj.get('title')}\nCase Type: {case_obj.get('case_type')}\nFacts: {case_obj.get('description')}\n"
    if analysis_obj:
        context += f"AI Legal Strategy: {analysis_obj.get('strategy')}\n"
        context += f"IPC/CrPC Sections: {', '.join(analysis_obj.get('ipc_sections', []))}\n"
        
    prompt = f"""
    You are an expert Indian Legal Draftsman. Draft a high-fidelity, comprehensive, and professional legal document of type '{petition_type}' for the following case:
    {context}
    
    The petition must follow standard Indian Court formatting and conventions:
    1. Court Name header at the top (e.g. IN THE COURT OF THE SESSIONS JUDGE AT [PLACE] or IN THE HIGH COURT OF [STATE]). Leave brackets [ ] for user-filled details like case numbers and dates.
    2. Case Reference Number line.
    3. Memo of Parties (Petitioner vs Respondent/State).
    4. Relevant provisions of law (e.g. Section 439 of CrPC or Section 482 of BNSS).
    5. Detailed statement of facts (numbered paragraphs).
    6. Grounds for the petition (cogent legal arguments based on case facts, lack of evidence, cooperation of petitioner, no custodial interrogation needed, etc. in numbered paragraphs).
    7. Prayer section (clearly detailing what the petitioner wants the Hon'ble Court to order).
    8. Verification clause at the end.
    
    Ensure the draft is highly detailed, professional, utilizes formal legal language, and is directly ready for an advocate to customize and file.
    Do not add markdown formatting or symbols around the draft. Return the raw draft text.
    """
    
    try:
        response = model_text.generate_content(prompt)
        draft = response.text.strip()
        return jsonify({"draft": draft, "case_title": case_obj.get('title')})
    except Exception as e:
        print("Drafting Error:", str(e))
        return jsonify({"detail": f"Failed to generate petition draft: {str(e)}"}), 500

if __name__ == "__main__":
    port = int(os.environ.get("PORT", 8000))
    print(f"Starting Nyay Sankalp AI Backend on port {port}...")
    app.run(host="0.0.0.0", port=port, debug=False)
