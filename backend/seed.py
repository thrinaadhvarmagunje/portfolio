"""Initial seed data and idempotent resume sync for projects, profile, and experiences."""

from sqlalchemy import select
from sqlalchemy.orm import Session

from backend.config import RESUME_FILENAME
from backend.models import Experience, PortfolioProfile, Project

EXISTING_PROJECTS = [
    {
        "title": "Rythu Mythri – AI Farming Assistant App",
        "tools": "TensorFlow, Keras, MobileNetV2, Streamlit, gTTS",
        "description": (
            "Built a smart farming assistant for crop disease detection with MobileNetV2 (95% accuracy), "
            "plus pesticide recommendation, irrigation analysis, yield prediction, and multilingual voice alerts (gTTS)."
        ),
        "category": "AI / ML",
        "image_url": None,
        "live_url": None,
        "github_url": None,
        "is_existing": True,
        "display_order": 1,
    },
    {
        "title": "Movie Recommendation System",
        "tools": "Python, NumPy, Pandas, Scikit-learn, Cosine Similarity",
        "description": (
            "Built a content-based recommendation engine using cosine similarity on movie metadata, "
            "achieving 95% relevance accuracy in evaluation testing."
        ),
        "category": "Machine Learning",
        "image_url": "/media/project2.jpg",
        "live_url": "https://www.behance.net/gallery/240749351/Movie-Recommendation-System-Using-Machine-Learning",
        "github_url": None,
        "is_existing": True,
        "display_order": 2,
    },
    {
        "title": "Live Drowsiness Detection of Drivers",
        "tools": "YOLO, CNN, OpenCV, Python, EAR",
        "description": (
            "Developed a real-time driver fatigue monitor using YOLO-based face/eye detection and "
            "Eye Aspect Ratio (EAR), reaching 90% detection accuracy."
        ),
        "category": "Computer Vision",
        "image_url": "/media/project3.jpeg",
        "live_url": None,
        "github_url": None,
        "is_existing": True,
        "display_order": 3,
    },
    {
        "title": "Text-to-Image Generator",
        "tools": "PyTorch, Transformers, Diffusers, Stable Diffusion, Hugging Face",
        "description": (
            "Built a Stable Diffusion + Hugging Face Diffusers pipeline generating realistic images from "
            "natural-language prompts (95% qualitative accuracy in user evaluation)."
        ),
        "category": "Generative AI",
        "image_url": "/media/project5.jpg",
        "live_url": None,
        "github_url": None,
        "is_existing": True,
        "display_order": 4,
    },
    {
        "title": "Predictive Maintenance System",
        "tools": "NumPy, Pandas, Scikit-learn, TensorFlow, Streamlit",
        "description": (
            "Predictive maintenance model on NASA CMAPSS turbofan sensor data estimating Remaining Useful Life (RUL) "
            "at 90% prediction accuracy across multiple engine units."
        ),
        "category": "Predictive Analytics",
        "image_url": "/media/project6.jpg",
        "live_url": None,
        "github_url": None,
        "is_existing": True,
        "display_order": 5,
    },
    {
        "title": "Bank Insurance Prediction",
        "tools": "Scikit-learn, Python",
        "description": "Predicting insurance eligibility based on customer profile and historical data.",
        "category": "Machine Learning",
        "image_url": "/media/project1.jpeg",
        "live_url": None,
        "github_url": None,
        "is_existing": True,
        "display_order": 6,
    },
    {
        "title": "Image Classification on CIFAR Dataset",
        "tools": "CNN, TensorFlow",
        "description": "Multiclass classification using deep convolutional networks.",
        "category": "Deep Learning",
        "image_url": "/media/project4.jpg",
        "live_url": None,
        "github_url": None,
        "is_existing": True,
        "display_order": 7,
    },
    {
        "title": "WhatsApp Chat Analyser",
        "tools": "NumPy, Pandas, Regex, Matplotlib, Streamlit",
        "description": "Analyzing active group members, frequent keywords, and messaging patterns across chat logs.",
        "category": "Data Science",
        "image_url": "/media/project7.jpeg",
        "live_url": None,
        "github_url": None,
        "is_existing": True,
        "display_order": 8,
    },
    {
        "title": "Employee Salary Prediction",
        "tools": "NumPy, Pandas, Scikit-learn, Matplotlib, Streamlit",
        "description": "Predicting employee compensation using education, locality, and domain features.",
        "category": "Machine Learning",
        "image_url": None,
        "live_url": None,
        "github_url": None,
        "is_existing": True,
        "display_order": 9,
    },
]


EXISTING_EXPERIENCES = [
    {
        "entry_type": "Internship",
        "role": "Intern",
        "organization": "Coastal Seven Technologies Pvt Ltd",
        "subtitle": "Knowledge Factory Programme",
        "location": "Remote",
        "period": "Sept 2026 – Oct 2026",
        "highlights": (
            "Built full-stack apps with React.js, FastAPI, and PostgreSQL: REST API endpoints, JWT authentication, "
            "role-based authorization, CRUD, and frontend-backend integration in a shared codebase.\n"
            "Used Celery, Redis, and Flower for background tasks and monitoring; Git/GitHub, Postman, pgAdmin, "
            "and Pytest for development and testing."
        ),
        "is_current": True,
        "display_order": 1,
    },
    {
        "entry_type": "Internship",
        "role": "AI/ML Intern",
        "organization": "Infosys Springboard",
        "subtitle": "Predictive Maintenance & Time-Series Modeling",
        "location": "Remote",
        "period": "Aug 2025 – Oct 2025",
        "highlights": (
            "Built a predictive maintenance model on NASA CMAPSS turbofan sensor data to estimate Remaining Useful "
            "Life (RUL), achieving 90% prediction accuracy.\n"
            "Engineered time-series and sensor-degradation features and tuned hyperparameters to reduce estimation "
            "error across multiple engine units."
        ),
        "is_current": False,
        "display_order": 2,
    },
    {
        "entry_type": "Internship",
        "role": "AI & ML Intern",
        "organization": "Edunet Foundation",
        "subtitle": "IBM SkillsBuild & AICTE",
        "location": "Remote",
        "period": "Jun 2025 – Aug 2025",
        "highlights": (
            "Developed and evaluated classification and regression models using Python, NumPy, Pandas, and Scikit-learn "
            "(90% test accuracy); handled the full lifecycle from preprocessing to deployment and presented results to mentors."
        ),
        "is_current": False,
        "display_order": 3,
    },
    {
        "entry_type": "Internship",
        "role": "AI / ML Intern",
        "organization": "Null Class Edtech Pvt. Ltd.",
        "subtitle": "Applied Machine Learning",
        "location": "Remote",
        "period": "Mar 2025 – May 2025",
        "highlights": "Worked remotely on practical AI/ML systems and deployment-ready model pipelines.",
        "is_current": False,
        "display_order": 4,
    },
    {
        "entry_type": "Internship",
        "role": "ML Intern",
        "organization": "Teachnook",
        "subtitle": "IIT Roorkee Mentorship",
        "location": "Remote",
        "period": "Jun 2024 – Aug 2024",
        "highlights": (
            "Built classification and collaborative recommendation models.\n"
            "Developed GAN-based generative image prototypes under IIT mentorship."
        ),
        "is_current": False,
        "display_order": 5,
    },
]


def seed_existing_projects(db: Session) -> None:
    """Populate or sync resume-updated projects while keeping existing live links intact."""
    existing_by_title = {p.title: p for p in db.scalars(select(Project)).all()}

    if not existing_by_title:
        for item in EXISTING_PROJECTS:
            db.add(Project(**item))
        db.commit()
        return

    # Idempotently sync renamed/new resume projects into existing databases
    legacy_title_map = {
        "Live Drowsiness Detection": "Live Drowsiness Detection of Drivers",
        "Text-to-Image Generator with GANs": "Text-to-Image Generator",
    }
    changed = False
    for old_title, new_title in legacy_title_map.items():
        if old_title in existing_by_title and new_title not in existing_by_title:
            proj = existing_by_title.pop(old_title)
            proj.title = new_title
            existing_by_title[new_title] = proj
            changed = True

    for item in EXISTING_PROJECTS:
        title = item["title"]
        if title not in existing_by_title:
            db.add(Project(**item))
            changed = True
        elif existing_by_title[title].is_existing:
            proj = existing_by_title[title]
            proj.tools = item["tools"]
            proj.description = item["description"]
            proj.display_order = item["display_order"]
            changed = True

    if changed:
        db.commit()


def seed_profile_and_experiences(db: Session) -> None:
    """Ensure singleton profile uses the latest resume defaults and sync experiences."""
    profile = db.get(PortfolioProfile, 1)
    if profile is None:
        db.add(PortfolioProfile(id=1))
        db.commit()
    elif profile.resume_filename == "GUNJE_THRINAADH_VARMA_RESUME_06_06_2026.pdf":
        # Upgrade legacy initial resume/profile defaults to match the updated resume
        profile.full_name = "Thrinaadh Varma Gunje"
        profile.status_badge = "AI/ML Engineer • LLM & LangGraph • Python Full Stack"
        profile.headline = (
            "AI/ML Engineer, LLM & LangChain/LangGraph Developer, and Python Full Stack Developer."
        )
        profile.bio = (
            "Computer Science undergraduate with 3+ industry internships building production-grade AI/ML systems "
            "in LLM applications, computer vision, predictive maintenance, and generative AI. Hands-on with LangChain, "
            "LangGraph, RAG, vector search, prompt engineering, and agentic workflows — backed by 4+ end-to-end "
            "projects (~90% model accuracy), a published research paper, and 100+ LeetCode problems solved."
        )
        profile.resume_filename = RESUME_FILENAME
        profile.resume_bytes = None
        db.commit()

    existing_exps = list(db.scalars(select(Experience)).all())
    if not existing_exps:
        for exp in EXISTING_EXPERIENCES:
            db.add(Experience(**exp))
        db.commit()
        return

    # Sync new/updated resume internships into already-populated databases
    by_org = {e.organization: e for e in existing_exps}
    changed = False
    for item in EXISTING_EXPERIENCES:
        org = item["organization"]
        if org not in by_org:
            db.add(Experience(**item))
            changed = True
        elif org in {"Infosys Springboard", "Edunet Foundation"}:
            exp = by_org[org]
            exp.role = item["role"]
            exp.subtitle = item["subtitle"]
            exp.period = item["period"]
            exp.highlights = item["highlights"]
            exp.is_current = item["is_current"]
            exp.display_order = item["display_order"]
            changed = True

    if changed:
        db.commit()
