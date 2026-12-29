from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.middleware.gzip import GZipMiddleware  # OC — compress JSON responses

from database import connect_to_mongo
from routes import chatbot_router, driver_router, user_router  # OC — chatbot_router जोड़ा


@asynccontextmanager
async def lifespan(app: FastAPI):
    client = await connect_to_mongo()
    yield
    await client.close()


app = FastAPI(
    title="Car Driving School API",
    version="0.1.0",
    lifespan=lifespan,
)

# Allow frontend (Next.js dev server) to call the API
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:3001",
        "http://127.0.0.1:3001",
        "http://localhost:3000",  # OC — Next.js default dev port
        "http://127.0.0.1:3000",  # OC — Next.js default dev port
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)
app.add_middleware(GZipMiddleware, minimum_size=500)  # OC — gzip large JSON responses like /drivers

app.include_router(driver_router)
app.include_router(chatbot_router)  # OC — OpenCode ने जोड़ा (POST /chatbot/multiply)
app.include_router(user_router)
