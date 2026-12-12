export interface DocumentChunk {
  id: string;
  content: string;
  embedding?: number[];
  metadata: {
    source: string;
    page?: number;
  };
}

export interface ComplianceResult {
  decision: 'Allowed' | 'Not Allowed' | 'Risky' | 'Inconclusive';
  answer: string;
  citations: string[];
  confidenceScore: number;
  riskLevel: 'Low' | 'Medium' | 'High';
  riskExplanation: string;
  keyExcerpts: string[];
  isFailure: boolean;
  failureReason?: string;
  suggestedAction?: string;
}

async function postToApi<T>(endpoint: string, body: unknown): Promise<T> {
  const response = await fetch(endpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json'
    },
    body: JSON.stringify(body)
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.error || `API request failed: ${response.status}`);
  }

  return data as T;
}

export async function embedText(text: string): Promise<number[]> {
  const result = await postToApi<{ embedding: number[] }>('/api/embed', {
    text
  });

  return result.embedding;
}

export function cosineSimilarity(vecA: number[], vecB: number[]): number {
  if (!vecA || !vecB || vecA.length !== vecB.length) {
    return 0;
  }

  let dotProduct = 0;
  let normA = 0;
  let normB = 0;

  for (let i = 0; i < vecA.length; i++) {
    dotProduct += vecA[i] * vecB[i];
    normA += vecA[i] * vecA[i];
    normB += vecB[i] * vecB[i];
  }

  if (normA === 0 || normB === 0) {
    return 0;
  }

  return dotProduct / (Math.sqrt(normA) * Math.sqrt(normB));
}

export async function reRankChunks(
  query: string,
  chunks: DocumentChunk[]
): Promise<DocumentChunk[]> {
  if (chunks.length <= 1) {
    return chunks;
  }

  const result = await postToApi<{ chunks: DocumentChunk[] }>('/api/rerank', {
    query,
    chunks
  });

  return result.chunks;
}

export async function generateAnswer(
  query: string,
  context: DocumentChunk[],
  role: 'employee' | 'legal' = 'employee'
): Promise<ComplianceResult> {
  return postToApi<ComplianceResult>('/api/answer', {
    query,
    context,
    role
  });
}
