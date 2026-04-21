import os
import pickle
import numpy as np
import faiss
from typing import List, Dict

from app.core.config import settings


class VectorService:

    def __init__(self, account_id: str, dimension: int = 384):
        self.account_id = account_id
        self.dimension = dimension
        self.index_path = settings.VECTOR_DIR / f"{account_id}.index"
        self.meta_path = settings.VECTOR_DIR / f"{account_id}.meta"
        self.index = self._load_index()
        self.metadata = self._load_metadata()

    def _load_index(self):
        if os.path.exists(self.index_path):
            try:
                return faiss.read_index(str(self.index_path))
            except Exception as e:
                print(f"Failed to load index, creating new: {e}")
        return faiss.IndexFlatL2(self.dimension)

    def _load_metadata(self) -> List[Dict]:
        if os.path.exists(self.meta_path):
            try:
                with open(self.meta_path, "rb") as f:
                    return pickle.load(f)
            except Exception as e:
                print(f"Failed to load metadata: {e}")
        return []

    def save(self):
        try:
            faiss.write_index(self.index, str(self.index_path))
            with open(self.meta_path, "wb") as f:
                pickle.dump(self.metadata, f)
        except Exception as e:
            print(f"Failed to save vector store: {e}")

    def add_vector(self, vector: List[float], meta: Dict):
        vector_np = np.array([vector]).astype("float32")
        self.index.add(vector_np)
        self.metadata.append(meta)
        self.save()

    def search(self, query_vector: List[float], top_k: int = 5) -> List[Dict]:
        if self.index.ntotal == 0:
            return []

        vector_np = np.array([query_vector]).astype("float32")
        distances, indices = self.index.search(vector_np, min(top_k, self.index.ntotal))

        results = []
        for i, idx in enumerate(indices[0]):
            if idx != -1 and idx < len(self.metadata):
                results.append({
                    "metadata": self.metadata[idx],
                    "score": float(distances[0][i])
                })
        return results

    @property
    def count(self) -> int:
        return self.index.ntotal
