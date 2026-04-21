from apscheduler.schedulers.background import BackgroundScheduler


def start_worker():
    from app.services.sync_service import sync_all_accounts
    from app.core.config import settings

    scheduler = BackgroundScheduler()
    scheduler.add_job(sync_all_accounts, 'interval', minutes=settings.SYNC_INTERVAL_MINUTES)
    scheduler.start()
    print("Background worker started.")
