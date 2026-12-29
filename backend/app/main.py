# backend/app/main.py
from fastapi import FastAPI, UploadFile, File, HTTPException
from app.parser import load_specification, extract_operations
from app.analyzer import compare_operations

app = FastAPI(title="API DriftWatch")


@app.get("/")
def root():
    return {"message": "API DriftWatch backend is running"}


@app.get("/health")
def health():
    return {"status": "ok"}


@app.post("/api/compare")
async def compare(old_spec: UploadFile = File(...), new_spec: UploadFile = File(...)):
    try:
        old = load_specification(await old_spec.read(), old_spec.filename)
        new = load_specification(await new_spec.read(), new_spec.filename)
    except (ValueError, UnicodeDecodeError) as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:  # malformed JSON/YAML
        raise HTTPException(status_code=400, detail=f"Could not parse file: {e}")

    return compare_operations(extract_operations(old), extract_operations(new))