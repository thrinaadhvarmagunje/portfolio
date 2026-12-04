"""Initial seed data preserving the existing portfolio projects."""

from sqlalchemy import select
from sqlalchemy.orm import Session

from backend.models import Project

EXISTING_PROJECTS = [
    {
        "title": "Bank Insurance Prediction",
        "tools": "Scikit-learn, Python",
        "description": "Predicting insurance eligibility based on customer profile and historical data.",
        "category": "Machine Learning",
        "image_url": "/media/project1.jpeg",
        "live_url": None,
        "github_url": None,
        "is_existing": True,
        "display_order": 1,
    },
    {
        "title": "Movie Recommendation System",
        "tools": "Cosine Similarity, Pandas",
        "description": "Personalized recommendations using collaborative filtering techniques.",
        "category": "Machine Learning",
        "image_url": "/media/project2.jpg",
        "live_url": "https://www.behance.net/gallery/240749351/Movie-Recommendation-System-Using-Machine-Learning",
        "github_url": None,
        "is_existing": True,
        "display_order": 2,
    },
    {
        "title": "Live Drowsiness Detection",
        "tools": "YOLO, EAR, CNN",
        "description": "Real-time eye blink detection using facial landmarks and CNNs.",
        "category": "Computer Vision",
        "image_url": "/media/project3.jpeg",
        "live_url": None,
        "github_url": None,
        "is_existing": True,
        "display_order": 3,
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
        "display_order": 4,
    },
    {
        "title": "Text-to-Image Generator with GANs",
        "tools": "Stable Diffusion, GAN",
        "description": "Generative AI model that converts textual prompts into realistic images.",
        "category": "Generative AI",
        "image_url": "/media/project5.jpg",
        "live_url": None,
        "github_url": None,
        "is_existing": True,
        "display_order": 5,
    },
    {
        "title": "Predictive Maintenance System",
        "tools": "NumPy, Pandas, Scikit-learn, TensorFlow, Streamlit",
        "description": "Real-time sensor data and advanced analysis to predict equipment failures before they occur.",
        "category": "Predictive Analytics",
        "image_url": "/media/project6.jpg",
        "live_url": None,
        "github_url": None,
        "is_existing": True,
        "display_order": 6,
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
        "display_order": 7,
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
        "display_order": 8,
    },
]


def seed_existing_projects(db: Session) -> None:
    """Populate the database with the existing portfolio projects if empty."""
    has_any = db.execute(select(Project.id).limit(1)).first()
    if has_any is not None:
        return

    for item in EXISTING_PROJECTS:
        db.add(Project(**item))
    db.commit()
