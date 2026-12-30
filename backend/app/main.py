from fastapi import FastAPI, UploadFile, File, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from app.parser import load_specification, extract_operations
from app.analyzer import compare_operations
from app.impact_analyzer import analyze_impact, load_dependencies
from app.risk_scorer import calculate_risk
from app.test_generator import suggest_tests
from app.intelligence import build_intelligence

app = FastAPI(title="API DriftWatch")

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "https://apidriftwatch.vercel.app",
        "https://apidriftwatch-nine.vercel.app",
    ],
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/")
def root():
    return {"message": "API DriftWatch backend is running"}


@app.get("/health")
def health():
    return {"status": "ok"}


async def _load_pair(old_spec: UploadFile, new_spec: UploadFile):
    try:
        old = load_specification(await old_spec.read(), old_spec.filename)
        new = load_specification(await new_spec.read(), new_spec.filename)
    except (ValueError, UnicodeDecodeError) as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Could not parse file: {e}")
    return old, new


@app.post("/api/compare")
async def compare(old_spec: UploadFile = File(...), new_spec: UploadFile = File(...)):
    old, new = await _load_pair(old_spec, new_spec)
    return compare_operations(extract_operations(old), extract_operations(new))


@app.post("/api/impact")
async def impact(
    old_spec: UploadFile = File(...),
    new_spec: UploadFile = File(...),
    dependencies: UploadFile | None = File(None),
):
    old, new = await _load_pair(old_spec, new_spec)

    deps = None  # None means use the sample dependencies
    if dependencies is not None:
        try:
            deps = load_dependencies(await dependencies.read())
        except (ValueError, UnicodeDecodeError) as e:
            raise HTTPException(status_code=400, detail=f"Dependency file error: {e}")

    comparison = compare_operations(extract_operations(old), extract_operations(new))
    impact_result = analyze_impact(comparison, deps)
    risk = calculate_risk(comparison, impact_result)
    return {
        "comparison": comparison,
        "impact": impact_result,
        "risk": risk,
        "tests": suggest_tests(comparison),
        "intelligence": build_intelligence(comparison, impact_result, risk),
    }