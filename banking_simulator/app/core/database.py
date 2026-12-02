from sqlalchemy import create_engine
from sqlalchemy.orm import declarative_base, sessionmaker
from banking_simulator.app.core.config import sim_settings

connect_args = {}
if sim_settings.DATABASE_URL.startswith("sqlite"):
    connect_args = {"check_same_thread": False}

sim_engine = create_engine(
    sim_settings.DATABASE_URL,
    connect_args=connect_args,
    pool_pre_ping=True
)

SimSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=sim_engine)

SimBase = declarative_base()

def get_sim_db():
    db = SimSessionLocal()
    try:
        yield db
    finally:
        db.close()
