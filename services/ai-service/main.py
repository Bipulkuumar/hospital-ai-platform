
from fastapi import FastAPI

app = FastAPI(
    title="Hospital AI Service",
    description="AI services for hospital resource optimization",
    version="1.0.0"
)

@app.get("/")
def root():
    return {
        "message": "Hospital AI Service is running"
    }

@app.get("/health")
def health_check():
    return {
        "status": "healthy",
        "service": "hospital-ai-service"
    }
