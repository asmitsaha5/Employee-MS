# ML service

This FastAPI service implements the routes called by the Spring backend (`ML_SERVICE_URL`, default `http://localhost:8001`). Docker Compose builds it from this directory.

The attrition and fraud classifiers first try the saved Joblib artifacts. If an artifact cannot be loaded, they train compatible Random Forest pipelines from `data/hr_attrition.csv` and `data/invoices.csv` at startup. Demand forecasts use recent sales when the caller supplies them; otherwise they use the checked-in `data/demand.csv` history for the selected store and item. The current frontend uses this bundled history and its demand forecast is not connected to the backend product table. Promotion readiness is a transparent score based on the submitted feature breakdown.

The policy assistant reuses the existing Chroma index in `rag/chroma_db`, embeds questions with `all-MiniLM-L6-v2`, and asks Ollama's `llama3.2` model to answer only from retrieved policy chunks. Install and start Ollama, then run `ollama pull llama3.2`. In Docker Desktop, the ML container connects to the host Ollama service at `host.docker.internal:11434`; local Python runs default to `localhost:11434`. Set `OLLAMA_HOST` or `OLLAMA_MODEL` to override these defaults. The service health response reports index and model readiness.

Run locally from this directory with Python 3.11 or newer:

```sh
pip install -r requirements.txt
uvicorn api.main:app --host 0.0.0.0 --port 8001
```

`GET /health` reports model, index, and Ollama status. `POST /attrition/predict`, `/employee/promotion-readiness`, `/forecast/reorder`, `/fraud/invoice`, and `/rag/ask` are the service routes called by the Spring backend. If the index is empty, add approved `.txt` policy files to `rag/policies`, then from this directory run `python -m rag.rag_assistant ingest` to add their chunks to Chroma. The policy assistant needs Ollama; the other ML routes do not.

Model outputs are estimates. Attrition and fraud scores must be reviewed by a person before being used to guide consequential decisions.
