const STOP_WORDS = new Set([
  'a', 'an', 'the', 'and', 'or', 'but', 'in', 'on', 'at', 'to', 'for', 'of', 'with',
  'by', 'from', 'as', 'is', 'was', 'are', 'were', 'been', 'be', 'have', 'has', 'had',
  'do', 'does', 'did', 'will', 'would', 'could', 'should', 'may', 'might', 'can',
  'this', 'that', 'these', 'those', 'it', 'its', 'they', 'them', 'their', 'we', 'our',
  'you', 'your', 'i', 'me', 'my', 'into', 'over', 'after', 'under', 'between', 'through',
  'using', 'used', 'use', 'based', 'work', 'working', 'experience', 'role', 'team',
  'responsibilities', 'requirements', 'preferred', 'required', 'plus', 'years', 'year',
  'etc', 'including', 'well', 'strong', 'good', 'ability', 'knowledge', 'skills',
]);

// Domain semantic clusters so related engineering concepts contribute semantic similarity
// even when exact keywords differ (e.g. FastAPI <-> Django/REST APIs, PyTorch <-> TensorFlow).
const SEMANTIC_CONCEPT_CLUSTERS: Record<string, string[]> = {
  backend_web: [
    'backend', 'api', 'apis', 'rest', 'restful', 'graphql', 'server', 'fastapi',
    'express', 'django', 'flask', 'spring', 'node', 'nodejs', 'microservices', 'endpoint',
  ],
  frontend_web: [
    'frontend', 'ui', 'ux', 'react', 'reactjs', 'angular', 'vue', 'nextjs', 'html',
    'css', 'tailwind', 'responsive', 'component', 'spa', 'browser', 'typescript', 'javascript',
  ],
  ml_ai: [
    'machine', 'learning', 'ml', 'deep', 'neural', 'tensorflow', 'pytorch', 'keras',
    'scikit', 'sklearn', 'model', 'training', 'inference', 'prediction', 'classification',
    'regression', 'clustering', 'nlp', 'transformer', 'llm', 'genai', 'embeddings', 'rag',
    'speech', 'whisper', 'stt', 'tts', 'gtts', 'gemini', 'vision', 'opencv', 'langchain',
  ],
  data_engineering: [
    'data', 'analytics', 'analysis', 'pandas', 'numpy', 'sql', 'etl', 'pipeline',
    'warehouse', 'spark', 'pyspark', 'visualization', 'tableau', 'powerbi', 'dashboard',
  ],
  databases: [
    'database', 'databases', 'sql', 'postgresql', 'postgres', 'mysql', 'sqlite',
    'mongodb', 'nosql', 'redis', 'schema', 'query', 'orm', 'sqlalchemy', 'prisma',
  ],
  cloud_devops: [
    'cloud', 'aws', 'gcp', 'azure', 'docker', 'kubernetes', 'container', 'ci', 'cd',
    'pipeline', 'deployment', 'terraform', 'linux', 'nginx', 'devops', 'serverless',
  ],
  quality_security: [
    'test', 'testing', 'pytest', 'jest', 'vitest', 'unit', 'integration', 'security',
    'oauth', 'jwt', 'authentication', 'authorization', 'encryption', 'validation',
  ],
  accounting_finance: [
    'accounting', 'bookkeeping', 'ledger', 'journal', 'trial', 'balance', 'reconciliation',
    'payable', 'receivable', 'payroll', 'chartered', 'accountant', 'icai', 'ca', 'commerce',
  ],
  taxation_compliance: [
    'tax', 'taxation', 'gst', 'tds', 'income', 'itr', 'filing', 'withholding', 'vat',
    'customs', 'excise', 'gstr', '26q', '3cd', 'assessment', 'transfer', 'pricing',
  ],
  auditing_reporting: [
    'audit', 'auditing', 'statutory', 'internal', 'vouching', 'verification', 'ifrs',
    'gaap', 'ind', 'schedule', 'financial', 'statements', 'cash', 'flow', 'icfr', 'caro',
  ],
  accounting_software: [
    'tally', 'erp', 'sap', 'fico', 'quickbooks', 'zoho', 'excel', 'spreadsheet', 'pivot',
  ],
};

function lightStem(word: string): string {
  if (word.length <= 3) return word;
  return word
    .replace(/(ing|tion|sion|ment|ness|ities|ity|ies|ied|ed|es|s)$/i, (match) => {
      if (match === 'ies' || match === 'ied') return 'y';
      if (match === 'ities' || match === 'ity') return '';
      return '';
    });
}

export function tokenizeNormalized(text: string): string[] {
  const raw = text
    .toLowerCase()
    .replace(/[^a-z0-9+#./\s-]/g, ' ')
    .split(/\s+/)
    .map((t) => t.replace(/^[.-]+|[.-]+$/g, ''))
    .filter((t) => t.length >= 2 && !STOP_WORDS.has(t));

  return raw.map(lightStem);
}

function buildTermFrequency(tokens: string[]): Map<string, number> {
  const tf = new Map<string, number>();
  for (const token of tokens) {
    tf.set(token, (tf.get(token) ?? 0) + 1);
  }
  const total = tokens.length || 1;
  for (const [k, v] of tf.entries()) {
    tf.set(k, v / total);
  }
  return tf;
}

function buildBigrams(tokens: string[]): string[] {
  const bigrams: string[] = [];
  for (let i = 0; i < tokens.length - 1; i++) {
    bigrams.push(`${tokens[i]}_${tokens[i + 1]}`);
  }
  return bigrams;
}

function buildConceptVector(tokens: string[]): number[] {
  const tokenSet = new Set(tokens);
  return Object.values(SEMANTIC_CONCEPT_CLUSTERS).map((clusterTerms) => {
    let hits = 0;
    for (const term of clusterTerms) {
      if (tokenSet.has(lightStem(term)) || tokenSet.has(term)) {
        hits += 1;
      }
    }
    return hits / Math.sqrt(clusterTerms.length);
  });
}

function cosineFromMaps(a: Map<string, number>, b: Map<string, number>): number {
  let dot = 0;
  let normA = 0;
  let normB = 0;

  for (const val of a.values()) {
    normA += val * val;
  }
  for (const val of b.values()) {
    normB += val * val;
  }
  for (const [key, valA] of a.entries()) {
    const valB = b.get(key);
    if (valB !== undefined) {
      dot += valA * valB;
    }
  }

  if (normA === 0 || normB === 0) return 0;
  return dot / (Math.sqrt(normA) * Math.sqrt(normB));
}

function cosineFromVectors(a: number[], b: number[]): number {
  let dot = 0;
  let normA = 0;
  let normB = 0;
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }
  if (normA === 0 || normB === 0) return 0;
  return dot / (Math.sqrt(normA) * Math.sqrt(normB));
}

/**
 * Computes semantic similarity (0 to 100) combining:
 * - Sublinear TF-IDF style lexical cosine similarity
 * - Bigram phrase overlap similarity
 * - Multi-domain concept-cluster vector cosine similarity (uninflated)
 */
export function computeSemanticSimilarity(textA: string, textB: string): number {
  const tokensA = tokenizeNormalized(textA);
  const tokensB = tokenizeNormalized(textB);

  if (tokensA.length === 0 || tokensB.length === 0) {
    return 0;
  }

  const tfA = buildTermFrequency(tokensA);
  const tfB = buildTermFrequency(tokensB);

  const allTerms = new Set([...tfA.keys(), ...tfB.keys()]);
  const tfidfA = new Map<string, number>();
  const tfidfB = new Map<string, number>();

  for (const term of allTerms) {
    const inA = tfA.has(term) ? 1 : 0;
    const inB = tfB.has(term) ? 1 : 0;
    const idf = Math.log(3 / (1 + inA + inB)) + 1;
    if (inA) tfidfA.set(term, (tfA.get(term) ?? 0) * idf);
    if (inB) tfidfB.set(term, (tfB.get(term) ?? 0) * idf);
  }

  const unigramCos = cosineFromMaps(tfidfA, tfidfB);

  const bigramsA = buildTermFrequency(buildBigrams(tokensA));
  const bigramsB = buildTermFrequency(buildBigrams(tokensB));
  const bigramCos = cosineFromMaps(bigramsA, bigramsB);

  const conceptVecA = buildConceptVector(tokensA);
  const conceptVecB = buildConceptVector(tokensB);
  const conceptCos = cosineFromVectors(conceptVecA, conceptVecB);

  const rawScore = 0.45 * unigramCos + 0.2 * bigramCos + 0.35 * conceptCos;

  const calibrated = Math.min(100, Math.round(rawScore * 100));
  return Math.max(0, calibrated);
}
