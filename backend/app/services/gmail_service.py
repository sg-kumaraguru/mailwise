import os
import base64
from email.mime.text import MIMEText
from typing import List, Dict, Optional

from google.oauth2.credentials import Credentials
from google.auth.transport.requests import Request
from googleapiclient.discovery import build
from sqlalchemy.orm import Session

from app.core.config import settings
from app.models import Session as UserSession
from app.utils.gmail_parser import decode_gmail_body


class GmailService:

    SCOPES = [
        "https://www.googleapis.com/auth/gmail.readonly",
        "https://www.googleapis.com/auth/gmail.send",
        "https://www.googleapis.com/auth/gmail.modify"
    ]

    def __init__(self, db_session: UserSession, db: Session):
        self.db_session = db_session
        self.db = db
        self._creds = None
        self._service = None

    @property
    def creds(self) -> Credentials:
        if self._creds is None:
            self._creds = Credentials(
                token=self.db_session.access_token,
                refresh_token=self.db_session.refresh_token,
                token_uri="https://oauth2.googleapis.com/token",
                client_id=settings.GOOGLE_CLIENT_ID,
                client_secret=settings.GOOGLE_CLIENT_SECRET,
                scopes=self.SCOPES
            )

            if self._creds.expired and self._creds.refresh_token:
                self._creds.refresh(Request())
                self.db_session.access_token = self._creds.token
                self.db_session.token_expiry = self._creds.expiry
                self.db.commit()

        return self._creds

    @property
    def service(self):
        if self._service is None:
            self._service = build("gmail", "v1", credentials=self.creds)
        return self._service

    def list_messages(self, query: str = "label:INBOX", max_results: int = 50) -> List[Dict]:
        try:
            results = self.service.users().messages().list(
                userId="me", q=query, maxResults=max_results
            ).execute()
            return results.get("messages", [])
        except Exception as e:
            print(f"List messages error: {e}")
            return []

    def get_message(self, message_id: str) -> Optional[Dict]:
        try:
            return self.service.users().messages().get(
                userId="me", id=message_id, format="full"
            ).execute()
        except Exception as e:
            print(f"Get message error: {e}")
            return None

    def archive_message(self, message_id: str) -> bool:
        try:
            self.service.users().messages().batchModify(
                userId="me",
                body={"ids": [message_id], "removeLabelIds": ["INBOX"]}
            ).execute()
            return True
        except Exception as e:
            print(f"Archive message error: {e}")
            return False

    def delete_message(self, message_id: str) -> bool:
        try:
            self.service.users().messages().trash(
                userId="me", id=message_id
            ).execute()
            return True
        except Exception as e:
            print(f"Delete message error: {e}")
            return False

    def send_message(self, to: str, subject: str, body: str, thread_id: str = None) -> Optional[Dict]:
        try:
            message = MIMEText(body)
            message['to'] = to
            message['subject'] = subject

            raw_msg = {'raw': base64.urlsafe_b64encode(message.as_bytes()).decode()}
            if thread_id:
                raw_msg['threadId'] = thread_id

            return self.service.users().messages().send(
                userId="me", body=raw_msg
            ).execute()
        except Exception as e:
            print(f"Send message error: {e}")
            return None

    def reply_to_message(self, message_id: str, comment: str) -> Optional[Dict]:
        orig = self.get_message(message_id)
        if not orig:
            return None

        headers = {h["name"].lower(): h["value"] for h in orig.get("payload", {}).get("headers", [])}
        thread_id = orig.get("threadId")
        to_email = headers.get("from", "")

        if "<" in to_email and ">" in to_email:
            to_email = to_email.split("<")[1].split(">")[0]

        subject = headers.get("subject", "")
        if not subject.lower().startswith("re:"):
            subject = f"Re: {subject}"

        return self.send_message(to_email, subject, comment, thread_id=thread_id)

    def forward_message(self, message_id: str, to: str, comment: str = "") -> Optional[Dict]:
        orig = self.get_message(message_id)
        if not orig:
            return None

        headers = {h["name"].lower(): h["value"] for h in orig.get("payload", {}).get("headers", [])}
        subject = headers.get("subject", "")
        if not subject.lower().startswith("fwd:"):
            subject = f"Fwd: {subject}"

        import json
        body = decode_gmail_body(json.dumps(orig))
        full_body = f"{comment}\n\n---------- Forwarded message ----------\n{body}" if comment else body

        return self.send_message(to, subject, full_body)
