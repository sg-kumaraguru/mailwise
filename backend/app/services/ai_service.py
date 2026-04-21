import os
import json
import hashlib
import requests
import numpy as np
import onnxruntime as ort
from tokenizers import Tokenizer
from huggingface_hub import hf_hub_download
from typing import List, Optional, Dict
from pathlib import Path

from app.core.config import settings


class ONNXEmbeddingService:

    MODEL_ID = "sentence-transformers/all-MiniLM-L6-v2"
    MODEL_FILES = {
        "onnx": "onnx/model.onnx",
        "tokenizer": "tokenizer.json",
    }
    EMBEDDING_DIM = 384
    MAX_LENGTH = 512

    _instance: Optional["ONNXEmbeddingService"] = None
    _session: Optional[ort.InferenceSession] = None
    _tokenizer: Optional[Tokenizer] = None
    _initialized: bool = False

    def __new__(cls):
        if cls._instance is None:
            cls._instance = super().__new__(cls)
        return cls._instance

    def __init__(self):
        if self._initialized:
            return

        self._model_path = None
        self._tokenizer_path = None

        self._download_model()
        self._load_model()
        self._initialized = True

    def _download_model(self):
        for file_key, filename in self.MODEL_FILES.items():
            try:
                downloaded_path = hf_hub_download(
                    repo_id=self.MODEL_ID,
                    filename=filename,
                    cache_dir=str(settings.MODEL_CACHE_DIR),
                    resume_download=True,
                )
                print(f"Downloaded {filename} to {downloaded_path}")
                if file_key == "onnx":
                    self._model_path = Path(downloaded_path)
                elif file_key == "tokenizer":
                    self._tokenizer_path = Path(downloaded_path)
            except Exception as e:
                raise RuntimeError(f"Failed to download {filename}: {e}")

    def _load_model(self):
        if not self._model_path or not self._tokenizer_path:
            raise RuntimeError("Model or tokenizer path not set after download.")

        sess_options = ort.SessionOptions()
        sess_options.graph_optimization_level = ort.GraphOptimizationLevel.ORT_ENABLE_ALL
        sess_options.intra_op_num_threads = 4
        sess_options.inter_op_num_threads = 1
        sess_options.enable_cpu_mem_arena = True
        sess_options.enable_mem_pattern = True

        try:
            self._session = ort.InferenceSession(
                str(self._model_path),
                sess_options=sess_options,
                providers=['CPUExecutionProvider']
            )
            self._tokenizer = Tokenizer.from_file(str(self._tokenizer_path))
            print(f"ONNX model and tokenizer loaded: {self.MODEL_ID}")
        except Exception as e:
            raise RuntimeError(f"Failed to load ONNX model or tokenizer: {e}")

    def _mean_pooling(self, token_embeddings: np.ndarray, attention_mask: np.ndarray) -> np.ndarray:
        input_mask_expanded = np.expand_dims(attention_mask, axis=-1)
        input_mask_expanded = np.broadcast_to(input_mask_expanded, token_embeddings.shape)
        sum_embeddings = np.sum(token_embeddings * input_mask_expanded, axis=1)
        sum_mask = np.clip(np.sum(input_mask_expanded, axis=1), a_min=1e-9, a_max=None)
        return sum_embeddings / sum_mask

    def _normalize(self, embeddings: np.ndarray) -> np.ndarray:
        norms = np.linalg.norm(embeddings, axis=1, keepdims=True)
        return embeddings / np.clip(norms, a_min=1e-12, a_max=None)

    def _tokenize(self, texts: List[str]) -> Dict[str, np.ndarray]:
        if isinstance(texts, str):
            texts = [texts]

        encodings = self._tokenizer.encode_batch(texts)
        max_len = min(max(len(e.ids) for e in encodings), self.MAX_LENGTH)

        input_ids = []
        attention_mask = []
        token_type_ids = []

        for encoding in encodings:
            ids = encoding.ids[:max_len]
            mask = encoding.attention_mask[:max_len]
            type_ids = encoding.type_ids[:max_len]

            pad_len = max_len - len(ids)
            if pad_len > 0:
                ids.extend([0] * pad_len)
                mask.extend([0] * pad_len)
                type_ids.extend([0] * pad_len)

            input_ids.append(ids)
            attention_mask.append(mask)
            token_type_ids.append(type_ids)

        return {
            "input_ids": np.array(input_ids, dtype=np.int64),
            "attention_mask": np.array(attention_mask, dtype=np.int64),
            "token_type_ids": np.array(token_type_ids, dtype=np.int64)
        }

    def embed(self, texts: List[str]) -> np.ndarray:
        if isinstance(texts, str):
            texts = [texts]
        if not texts:
            return np.array([]).reshape(0, self.EMBEDDING_DIM)

        inputs = self._tokenize(texts)

        output_names = [out.name for out in self._session.get_outputs()]
        if not output_names:
            raise RuntimeError("Model has no outputs")
        output_name = output_names[0]

        outputs = self._session.run(
            [output_name],
            {
                "input_ids": inputs["input_ids"],
                "attention_mask": inputs["attention_mask"],
                "token_type_ids": inputs["token_type_ids"]
            }
        )
        token_embeddings = outputs[0]
        embeddings = self._mean_pooling(token_embeddings, inputs["attention_mask"])
        embeddings = self._normalize(embeddings)
        return embeddings

    def embed_single(self, text: str) -> List[float]:
        if not text:
            return [0.0] * self.EMBEDDING_DIM
        embeddings = self.embed([text])
        return embeddings[0].tolist()


class AIService:

    _embed_service: Optional[ONNXEmbeddingService] = None

    @classmethod
    def _get_embed_service(cls) -> ONNXEmbeddingService:
        if cls._embed_service is None:
            cls._embed_service = ONNXEmbeddingService()
        return cls._embed_service

    @staticmethod
    def analyze_email(body: str, user_settings=None) -> Optional[dict]:
        if not body or not body.strip():
            return None

        try:
            priority_rules = "Standard professional criteria: urgent requests, meetings, and important updates are high priority."
            categories_list = ["Work", "Personal", "Finance", "Education"]

            if user_settings:
                priority_rules = user_settings.priority_rules
                try:
                    categories_list = json.loads(user_settings.categories)
                except Exception:
                    pass

            prompt = f"""Analyze the following email. Return ONLY a valid JSON object with these exact keys:

- "subject": The email subject line
- "sender": The name or email of the sender
- "summary": A brief 1-2 sentence summary
- "is_spam": boolean
- "spam_confidence": float between 0 and 1
- "category": Exactly one from: {categories_list}
- "priority": One of: ["high", "medium", "low"]
- "priority_reason": Why this priority based on: {priority_rules}
- "tasks": List of {{"title": string, "description": string, "deadline": string or null}}

Email content:
{body[:4000]}"""

            res = requests.post(
                "https://api.groq.com/openai/v1/chat/completions",
                headers={"Authorization": f"Bearer {settings.GROQ_API_KEY}", "Content-Type": "application/json"},
                json={
                    "model": "llama-3.1-8b-instant",
                    "messages": [
                        {"role": "system", "content": "You are an email analysis assistant. Output ONLY valid JSON."},
                        {"role": "user", "content": prompt}
                    ],
                    "response_format": {"type": "json_object"},
                    "temperature": 0.1
                },
                timeout=30
            )
            res.raise_for_status()
            data = res.json()
            content = data["choices"][0]["message"]["content"]
            return json.loads(content)

        except Exception as e:
            print(f"AI Analysis Error: {e}")
            return None

    @staticmethod
    def chat_completion(prompt: str, context: str = "") -> Optional[str]:
        try:
            system_prompt = """You are MailWise AI, a professional Gmail assistant.
Answer questions based on the provided email context. Be concise and helpful.
Always cite specific emails when relevant (sender, subject)."""

            full_prompt = f"Context:\n{context}\n\nUser Query: {prompt}" if context else prompt

            res = requests.post(
                "https://api.groq.com/openai/v1/chat/completions",
                headers={"Authorization": f"Bearer {settings.GROQ_API_KEY}", "Content-Type": "application/json"},
                json={
                    "model": "llama-3.1-8b-instant",
                    "messages": [
                        {"role": "system", "content": system_prompt},
                        {"role": "user", "content": full_prompt}
                    ],
                    "temperature": 0.3,
                    "max_tokens": 1024
                },
                timeout=30
            )
            res.raise_for_status()
            return res.json()["choices"][0]["message"]["content"]

        except Exception as e:
            print(f"Chat completion error: {e}")
            return None

    @classmethod
    def generate_embedding(cls, text: str) -> List[float]:
        if not text or not text.strip():
            return [0.0] * 384

        try:
            service = cls._get_embed_service()
            return service.embed_single(text)
        except Exception as e:
            print(f"Embedding error: {e}")
            return cls._fallback_embedding(text)

    @classmethod
    def _fallback_embedding(cls, text: str) -> List[float]:
        vector = np.zeros(384)
        text_lower = text.lower()
        for n in range(3, 6):
            for i in range(len(text_lower) - n + 1):
                ngram = text_lower[i:i+n]
                hash_val = int(hashlib.md5(ngram.encode()).hexdigest(), 16)
                idx = hash_val % 384
                vector[idx] += 1.0
        norm = np.linalg.norm(vector)
        if norm > 0:
            vector = vector / norm
        return vector.tolist()

    @staticmethod
    def suggest_reply(email_body: str, sender_name: str = None, my_name: str = None) -> str:
        if not email_body or not email_body.strip():
            return "No content to reply to."

        try:
            sender = sender_name or "the sender"
            me = my_name or "me"

            prompt = f"""Suggest a professional and concise reply to this email from {sender}.
Sign off as {me}. Address all points made in the email.
Return ONLY the reply text, no placeholders.

Email:
{email_body[:4000]}"""

            res = requests.post(
                "https://api.groq.com/openai/v1/chat/completions",
                headers={"Authorization": f"Bearer {settings.GROQ_API_KEY}", "Content-Type": "application/json"},
                json={
                    "model": "llama-3.1-8b-instant",
                    "messages": [
                        {"role": "system", "content": "You are a professional email assistant."},
                        {"role": "user", "content": prompt}
                    ],
                    "temperature": 0.3
                },
                timeout=30
            )
            res.raise_for_status()
            return res.json()["choices"][0]["message"]["content"]

        except Exception as e:
            print(f"Suggest reply error: {e}")
            return "Could not generate suggestion. Please try again."
