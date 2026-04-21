import json
import base64
import re


def decode_gmail_body(payload_json: str) -> str:
    """Extract and decode plain text body from Gmail API payload."""
    try:
        data = json.loads(payload_json)
        payload = data.get("payload", {})

        def find_plain_text(part):
            if part.get("mimeType") == "text/plain" and part.get("body", {}).get("data"):
                return part["body"]["data"]
            if "parts" in part:
                for subpart in part["parts"]:
                    result = find_plain_text(subpart)
                    if result:
                        return result
            return None

        body_data = find_plain_text(payload)

        if not body_data:
            def find_html(part):
                if part.get("mimeType") == "text/html" and part.get("body", {}).get("data"):
                    return part["body"]["data"]
                if "parts" in part:
                    for subpart in part["parts"]:
                        result = find_html(subpart)
                        if result:
                            return result
                return None

            body_data = find_html(payload)
            if body_data:
                text = base64.urlsafe_b64decode(body_data).decode("utf-8", errors="replace")
                text = re.sub(r'<style.*?>.*?</style>', '', text, flags=re.DOTALL | re.IGNORECASE)
                text = re.sub(r'<script.*?>.*?</script>', '', text, flags=re.DOTALL | re.IGNORECASE)
                text = re.sub(r'<.*?>', ' ', text)
                text = re.sub(r'\s+', ' ', text).strip()
                return text
            return ""

        text = base64.urlsafe_b64decode(body_data).decode("utf-8", errors="replace")
        return text

    except Exception as e:
        print(f"Decode body error: {e}")
        return ""
