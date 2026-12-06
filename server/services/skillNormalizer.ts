import type {
  RequirementCategory,
  SkillEvidenceClassification,
} from '../../src/types/analysis.ts';

export type SkillCategory =
  | 'Programming Languages'
  | 'Frontend & UI'
  | 'Backend & APIs'
  | 'AI/ML & Data Science'
  | 'NLP & Speech Technologies'
  | 'Databases'
  | 'Cloud & DevOps'
  | 'Software Engineering'
  | 'Testing & Security'
  | 'Accounting'
  | 'Taxation'
  | 'Auditing'
  | 'Financial Reporting'
  | 'Accounting Software'
  | 'Regulatory Compliance'
  | 'Finance Certifications'
  | 'Soft Skills';

export type SkillDomain = 'software_it' | 'finance_accounting' | 'general';

export interface ContextualEquivalentRule {
  sourceCanonical: string;
  note: string;
}

export interface PartialEvidenceRule {
  sourceCanonical?: string;
  phrases?: RegExp[];
  note: string;
}

export interface SkillDefinition {
  canonicalId: string;
  canonical: string;
  category: SkillCategory;
  requirementCategory: RequirementCategory;
  domain: SkillDomain;
  aliases: string[];
  /**
   * Specific tools/standards whose mastery contextually satisfies THIS requirement
   * (e.g., OpenAI Whisper -> Speech-to-Text, gTTS -> Text-to-Speech, MySQL -> RDBMS).
   */
  contextualEquivalents?: ContextualEquivalentRule[];
  /**
   * Sources or project/functional descriptions that provide partial evidence for THIS requirement
   * without proving full/direct mastery (e.g., OpenAI Whisper -> OpenAI API,
   * career recommendation features -> Recommendation Systems).
   */
  partialEvidenceFrom?: PartialEvidenceRule[];
  /**
   * Peer technologies in the same tier that are related but NEVER interchangeable
   * (e.g., TensorFlow <-> PyTorch, MySQL <-> PostgreSQL, React <-> Angular).
   */
  relatedNotEquivalent?: string[];
  related: string[];
  aliasValidator?: (text: string, matchedAlias: string) => boolean;
}

export const SKILL_TAXONOMY: SkillDefinition[] = [
  // ========================
  // Programming Languages
  // ========================
  {
    canonicalId: 'python',
    canonical: 'Python',
    category: 'Programming Languages',
    requirementCategory: 'Programming Language',
    domain: 'software_it',
    aliases: ['python', 'python3', 'python 3', 'python programming', 'python language', 'py'],
    related: ['FastAPI', 'Django', 'Flask', 'Pandas', 'NumPy', 'Scikit-learn', 'TensorFlow', 'PyTorch'],
  },
  {
    canonicalId: 'javascript',
    canonical: 'JavaScript',
    category: 'Programming Languages',
    requirementCategory: 'Programming Language',
    domain: 'software_it',
    aliases: ['javascript', 'js', 'ecmascript', 'es6', 'es2015', 'vanilla js'],
    related: ['React', 'Node.js', 'Express', 'Next.js', 'TypeScript', 'Vue.js', 'Angular'],
  },
  {
    canonicalId: 'typescript',
    canonical: 'TypeScript',
    category: 'Programming Languages',
    requirementCategory: 'Programming Language',
    domain: 'software_it',
    aliases: ['typescript', 'ts'],
    related: ['JavaScript', 'React', 'Next.js', 'Node.js', 'Angular', 'NestJS'],
  },
  {
    canonicalId: 'java',
    canonical: 'Java',
    category: 'Programming Languages',
    requirementCategory: 'Programming Language',
    domain: 'software_it',
    aliases: ['java', 'java 17', 'java 11', 'java 8', 'j2ee', 'core java'],
    related: ['Spring Boot', 'Maven', 'Gradle', 'Hibernate', 'JUnit'],
    aliasValidator: (text, matchedAlias) => {
      if (matchedAlias !== 'java') return true;
      // Never let "JavaScript" trigger Java
      const stripped = text.replace(/\bjavascript\b/gi, ' ');
      return /\bjava\b/i.test(stripped);
    },
  },
  {
    canonicalId: 'cpp',
    canonical: 'C++',
    category: 'Programming Languages',
    requirementCategory: 'Programming Language',
    domain: 'software_it',
    aliases: ['c++', 'cpp', 'cplusplus', 'c plus plus'],
    related: ['C', 'Data Structures and Algorithms', 'CMake'],
  },
  {
    canonicalId: 'c_language',
    canonical: 'C',
    category: 'Programming Languages',
    requirementCategory: 'Programming Language',
    domain: 'software_it',
    aliases: ['c programming', 'ansi c', 'c language'],
    related: ['C++', 'Linux'],
  },
  {
    canonicalId: 'c_sharp',
    canonical: 'C#',
    category: 'Programming Languages',
    requirementCategory: 'Programming Language',
    domain: 'software_it',
    aliases: ['c#', 'c sharp', 'csharp', '.net', 'asp.net'],
    related: ['SQL', 'Azure'],
  },
  {
    canonicalId: 'go',
    canonical: 'Go',
    category: 'Programming Languages',
    requirementCategory: 'Programming Language',
    domain: 'software_it',
    aliases: ['golang', 'go language', 'go programming'],
    related: ['Docker', 'Kubernetes', 'RESTful API', 'Microservices'],
  },
  {
    canonicalId: 'rust',
    canonical: 'Rust',
    category: 'Programming Languages',
    requirementCategory: 'Programming Language',
    domain: 'software_it',
    aliases: ['rust', 'rustlang', 'rust programming'],
    related: ['Linux'],
  },
  {
    canonicalId: 'sql',
    canonical: 'SQL',
    category: 'Programming Languages',
    requirementCategory: 'Programming Language',
    domain: 'software_it',
    aliases: ['sql', 'structured query language', 't-sql', 'pl/sql'],
    related: ['PostgreSQL', 'MySQL', 'SQLite', 'Microsoft SQL Server', 'RDBMS'],
  },
  {
    canonicalId: 'r_programming',
    canonical: 'R',
    category: 'Programming Languages',
    requirementCategory: 'Programming Language',
    domain: 'software_it',
    aliases: ['r programming', 'r language', 'rstudio', 'ggplot2'],
    related: ['Data Analysis', 'Machine Learning'],
  },
  {
    canonicalId: 'kotlin',
    canonical: 'Kotlin',
    category: 'Programming Languages',
    requirementCategory: 'Programming Language',
    domain: 'software_it',
    aliases: ['kotlin'],
    related: ['Java'],
  },
  {
    canonicalId: 'swift',
    canonical: 'Swift',
    category: 'Programming Languages',
    requirementCategory: 'Programming Language',
    domain: 'software_it',
    aliases: ['swift', 'swiftui'],
    related: [],
  },
  {
    canonicalId: 'php',
    canonical: 'PHP',
    category: 'Programming Languages',
    requirementCategory: 'Programming Language',
    domain: 'software_it',
    aliases: ['php', 'laravel'],
    related: ['MySQL', 'HTML5', 'CSS3'],
  },

  // ========================
  // Artificial Intelligence & Machine Learning
  // ========================
  {
    canonicalId: 'artificial_intelligence',
    canonical: 'Artificial Intelligence',
    category: 'AI/ML & Data Science',
    requirementCategory: 'AI/ML Technology',
    domain: 'software_it',
    aliases: ['artificial intelligence', 'ai systems', 'ai engineering', 'ai'],
    related: ['Machine Learning', 'Generative AI', 'NLP', 'Computer Vision'],
    aliasValidator: (text, matchedAlias) => {
      if (matchedAlias !== 'ai') return true;
      // "AI" matches standalone AI or "AI/ML" or "AI Engineer" etc.
      return /\bai\b/i.test(text);
    },
  },
  {
    canonicalId: 'machine_learning',
    canonical: 'Machine Learning',
    category: 'AI/ML & Data Science',
    requirementCategory: 'AI/ML Technology',
    domain: 'software_it',
    aliases: ['machine learning', 'ml', 'supervised learning', 'unsupervised learning', 'ai/ml'],
    // Note: "AI" alone does NOT trigger Machine Learning; "ML" or "AI/ML" does.
    related: ['Python', 'Scikit-learn', 'TensorFlow', 'PyTorch', 'Deep Learning'],
    aliasValidator: (text, matchedAlias) => {
      if (matchedAlias !== 'ml') return true;
      // Avoid matching "100 ml" (milliliters)
      const stripped = text.replace(/\b\d+\s*ml\b/gi, ' ');
      return /\bml\b/i.test(stripped);
    },
  },
  {
    canonicalId: 'deep_learning',
    canonical: 'Deep Learning',
    category: 'AI/ML & Data Science',
    requirementCategory: 'AI/ML Technology',
    domain: 'software_it',
    aliases: ['deep learning', 'dl', 'neural networks', 'neural network', 'cnn', 'rnn', 'lstm'],
    partialEvidenceFrom: [
      {
        sourceCanonical: 'PyTorch',
        note: 'PyTorch proficiency provides supporting deep learning framework background.',
      },
      {
        sourceCanonical: 'TensorFlow',
        note: 'TensorFlow background indicates familiarity with deep learning workflows.',
      },
    ],
    related: ['PyTorch', 'TensorFlow', 'Machine Learning', 'Computer Vision', 'NLP'],
  },
  {
    canonicalId: 'generative_ai',
    canonical: 'Generative AI',
    category: 'AI/ML & Data Science',
    requirementCategory: 'AI/ML Technology',
    domain: 'software_it',
    aliases: ['generative ai', 'genai', 'gen ai', 'generative artificial intelligence'],
    contextualEquivalents: [
      {
        sourceCanonical: 'Large Language Models',
        note: 'Large Language Models (LLMs) implementation demonstrates Generative AI experience.',
      },
      {
        sourceCanonical: 'Retrieval-Augmented Generation',
        note: 'RAG architecture demonstrates applied Generative AI development.',
      },
      {
        sourceCanonical: 'Google Gemini',
        note: 'Google Gemini generative model integration demonstrates Generative AI experience.',
      },
    ],
    related: ['Large Language Models', 'Retrieval-Augmented Generation', 'Google Gemini', 'OpenAI API'],
  },
  {
    canonicalId: 'large_language_models',
    canonical: 'Large Language Models',
    category: 'AI/ML & Data Science',
    requirementCategory: 'AI/ML Technology',
    domain: 'software_it',
    aliases: ['large language models', 'large language model', 'llms', 'llm', 'prompt engineering', 'fine-tuning llms'],
    contextualEquivalents: [
      {
        sourceCanonical: 'Google Gemini',
        note: 'Building workflows with Google Gemini demonstrates applied LLM integration.',
      },
      {
        sourceCanonical: 'OpenAI API',
        note: 'Building workflows with OpenAI API demonstrates applied LLM integration.',
      },
      {
        sourceCanonical: 'Retrieval-Augmented Generation',
        note: 'Implementing Retrieval-Augmented Generation (RAG) demonstrates applied LLM orchestration.',
      },
    ],
    partialEvidenceFrom: [
      {
        sourceCanonical: 'NLP',
        note: 'NLP background provides foundational language modeling context, though explicit LLM orchestration should be verified.',
      },
    ],
    related: ['NLP', 'Python', 'Vector Databases', 'Hugging Face Transformers', 'Google Gemini', 'LangChain'],
  },
  {
    canonicalId: 'retrieval_augmented_generation',
    canonical: 'Retrieval-Augmented Generation',
    category: 'AI/ML & Data Science',
    requirementCategory: 'AI/ML Technology',
    domain: 'software_it',
    aliases: [
      'rag',
      'retrieval-augmented generation',
      'retrieval augmented generation',
      'retrieval_augmented_generation',
      'rag pipeline',
      'rag architecture',
    ],
    partialEvidenceFrom: [
      {
        sourceCanonical: 'Semantic Search',
        note: 'Semantic search / retrieval experience supports the retrieval half of RAG.',
      },
      {
        sourceCanonical: 'Vector Databases',
        note: 'Vector database experience supports retrieval grounding for RAG pipelines.',
      },
    ],
    related: ['Large Language Models', 'Vector Databases', 'Sentence Transformers', 'LangChain', 'Semantic Search'],
  },
  {
    canonicalId: 'reinforcement_learning',
    canonical: 'Reinforcement Learning',
    category: 'AI/ML & Data Science',
    requirementCategory: 'AI/ML Technology',
    domain: 'software_it',
    aliases: ['reinforcement learning', 'rl', 'rlhf', 'q-learning', 'policy gradient'],
    related: ['Deep Learning', 'Machine Learning', 'PyTorch'],
  },
  {
    canonicalId: 'explainable_ai',
    canonical: 'Explainable AI',
    category: 'AI/ML & Data Science',
    requirementCategory: 'AI/ML Technology',
    domain: 'software_it',
    aliases: ['explainable ai', 'xai', 'shap', 'lime', 'model interpretability'],
    related: ['Machine Learning', 'Scikit-learn'],
  },
  {
    canonicalId: 'recommendation_systems',
    canonical: 'Recommendation Systems',
    category: 'AI/ML & Data Science',
    requirementCategory: 'AI/ML Technology',
    domain: 'software_it',
    aliases: [
      'recommendation systems',
      'recommendation system',
      'recommender systems',
      'recommender system',
      'recommendation engine',
      'collaborative filtering',
      'content-based filtering',
      'recsys',
    ],
    partialEvidenceFrom: [
      {
        phrases: [
          /\b(?:career|job|skill|course|project|product|content|learning)\s+(?:path\s+)?recommendations?\b/i,
          /\brecommendation\s+features?\b/i,
          /\bdynamic\s+skill[-\s]?gap\s+prioritization\b/i,
          /\bskill[-\s]?gap\s+prioritization\b/i,
          /\bpersonali[sz]ed\s+(?:career|learning|path|role)\s+(?:recommendations?|suggestions?|roadmap)\b/i,
          /\brecommendation\s+module\b/i,
        ],
        note: 'Career recommendation, skill-gap prioritization, or personalized recommendation functionality is described in resume projects, though formal recommender algorithm evaluation (e.g., collaborative filtering or ranking metrics) needs verification.',
      },
    ],
    related: ['Machine Learning', 'Scikit-learn', 'Sentence Transformers', 'Data Science'],
  },
  {
    canonicalId: 'data_science',
    canonical: 'Data Science',
    category: 'AI/ML & Data Science',
    requirementCategory: 'Domain Knowledge',
    domain: 'software_it',
    aliases: ['data science', 'data scientist'],
    // Strictly distinct from Python alone ("Python does not automatically equal Data Science")
    partialEvidenceFrom: [
      {
        sourceCanonical: 'Data Analysis',
        note: 'Data analysis experience supports exploratory and analytical aspects of Data Science.',
      },
    ],
    related: ['Machine Learning', 'Pandas', 'NumPy', 'Scikit-learn', 'Data Analysis', 'SQL'],
  },

  // ========================
  // NLP & Speech Technologies
  // ========================
  {
    canonicalId: 'natural_language_processing',
    canonical: 'NLP',
    category: 'NLP & Speech Technologies',
    requirementCategory: 'AI/ML Technology',
    domain: 'software_it',
    aliases: [
      'nlp',
      'natural language processing',
      'text mining',
      'sentiment analysis',
      'spacy',
      'nltk',
      'text classification',
    ],
    related: ['Hugging Face Transformers', 'Sentence Transformers', 'Large Language Models', 'Python'],
  },
  {
    canonicalId: 'computer_vision',
    canonical: 'Computer Vision',
    category: 'AI/ML & Data Science',
    requirementCategory: 'AI/ML Technology',
    domain: 'software_it',
    aliases: ['computer vision', 'cv', 'yolo', 'object detection', 'image classification', 'image processing'],
    contextualEquivalents: [
      {
        sourceCanonical: 'OpenCV',
        note: 'OpenCV (cv2) implementation demonstrates practical Computer Vision experience.',
      },
    ],
    related: ['Deep Learning', 'PyTorch', 'TensorFlow', 'OpenCV', 'Python'],
    aliasValidator: (text, matchedAlias) => {
      if (matchedAlias !== 'cv') return true;
      const withoutResumeCv = text.replace(/\b(upload|attach|send|submit|update|your|my|the|resume|curriculum\s+vitae)\s+cv\b/gi, ' ');
      if (!/\bcv\b/i.test(withoutResumeCv)) return false;
      return /\b(ai|ml|machine learning|deep learning|nlp|opencv|cv2|python|vision|image|yolo|pytorch|tensorflow|skills?|engineer|computer)\b/i.test(
        text
      );
    },
  },
  {
    canonicalId: 'speech_to_text',
    canonical: 'Speech-to-Text',
    category: 'NLP & Speech Technologies',
    requirementCategory: 'AI/ML Technology',
    domain: 'software_it',
    aliases: ['speech-to-text', 'speech to text', 'stt', 'speech recognition', 'voice recognition', 'audio transcription'],
    contextualEquivalents: [
      {
        sourceCanonical: 'OpenAI Whisper',
        note: 'OpenAI Whisper demonstrates practical Speech-to-Text / audio transcription experience.',
      },
      {
        sourceCanonical: 'Automatic Speech Recognition',
        note: 'Automatic Speech Recognition (ASR) is contextually equivalent to Speech-to-Text.',
      },
    ],
    related: ['Text-to-Speech', 'OpenAI Whisper', 'Automatic Speech Recognition', 'Python', 'NLP'],
  },
  {
    canonicalId: 'automatic_speech_recognition',
    canonical: 'Automatic Speech Recognition',
    category: 'NLP & Speech Technologies',
    requirementCategory: 'AI/ML Technology',
    domain: 'software_it',
    aliases: ['automatic speech recognition', 'asr'],
    contextualEquivalents: [
      {
        sourceCanonical: 'OpenAI Whisper',
        note: 'OpenAI Whisper implements Automatic Speech Recognition (ASR).',
      },
      {
        sourceCanonical: 'Speech-to-Text',
        note: 'Speech-to-Text (STT) systems implement Automatic Speech Recognition.',
      },
    ],
    related: ['Speech-to-Text', 'OpenAI Whisper', 'Deep Learning'],
  },
  {
    canonicalId: 'text_to_speech',
    canonical: 'Text-to-Speech',
    category: 'NLP & Speech Technologies',
    requirementCategory: 'AI/ML Technology',
    domain: 'software_it',
    aliases: ['text-to-speech', 'text to speech', 'tts', 'speech synthesis', 'voice synthesis'],
    contextualEquivalents: [
      {
        sourceCanonical: 'gTTS',
        note: 'gTTS (Google Text-to-Speech) demonstrates practical Text-to-Speech synthesis experience.',
      },
    ],
    related: ['Speech-to-Text', 'gTTS', 'Python', 'NLP'],
  },
  {
    canonicalId: 'named_entity_recognition',
    canonical: 'Named Entity Recognition',
    category: 'NLP & Speech Technologies',
    requirementCategory: 'AI/ML Technology',
    domain: 'software_it',
    aliases: ['named entity recognition', 'ner', 'entity extraction'],
    partialEvidenceFrom: [
      {
        sourceCanonical: 'NLP',
        note: 'NLP background supports entity extraction tasks, though dedicated NER tagging accuracy needs verification.',
      },
    ],
    related: ['NLP', 'Hugging Face Transformers', 'Python'],
  },
  {
    canonicalId: 'optical_character_recognition',
    canonical: 'Optical Character Recognition',
    category: 'NLP & Speech Technologies',
    requirementCategory: 'AI/ML Technology',
    domain: 'software_it',
    aliases: ['optical character recognition', 'ocr', 'tesseract', 'paddleocr', 'easyocr'],
    related: ['Computer Vision', 'PDFPlumber / Document Parsing', 'Python'],
  },
  {
    canonicalId: 'semantic_search',
    canonical: 'Semantic Search',
    category: 'NLP & Speech Technologies',
    requirementCategory: 'AI/ML Technology',
    domain: 'software_it',
    aliases: ['semantic search', 'semantic information retrieval', 'semantic retrieval', 'dense retrieval'],
    contextualEquivalents: [
      {
        sourceCanonical: 'Sentence Transformers',
        note: 'Sentence Transformers embeddings enable semantic search and similarity ranking.',
      },
      {
        sourceCanonical: 'Vector Databases',
        note: 'Vector database indexing supports semantic retrieval.',
      },
    ],
    related: ['Sentence Transformers', 'Vector Databases', 'Retrieval-Augmented Generation', 'NLP'],
  },

  // ========================
  // Frameworks & Libraries
  // ========================
  {
    canonicalId: 'scikit_learn',
    canonical: 'Scikit-learn',
    category: 'AI/ML & Data Science',
    requirementCategory: 'Framework / Library',
    domain: 'software_it',
    aliases: ['scikit-learn', 'scikit learn', 'sklearn'],
    related: ['Python', 'Machine Learning', 'Pandas', 'NumPy'],
  },
  {
    canonicalId: 'tensorflow',
    canonical: 'TensorFlow',
    category: 'AI/ML & Data Science',
    requirementCategory: 'Framework / Library',
    domain: 'software_it',
    aliases: ['tensorflow', 'tensor flow', 'keras', 'tf'],
    relatedNotEquivalent: ['PyTorch'],
    related: ['Python', 'Deep Learning', 'Machine Learning'],
    aliasValidator: (text, matchedAlias) => {
      if (matchedAlias !== 'tf') return true;
      // Never let "TF-IDF" trigger TensorFlow!
      const stripped = text.replace(/\btf[-\s]?idf\b/gi, ' ');
      return /\btf\b/i.test(stripped);
    },
  },
  {
    canonicalId: 'pytorch',
    canonical: 'PyTorch',
    category: 'AI/ML & Data Science',
    requirementCategory: 'Framework / Library',
    domain: 'software_it',
    aliases: ['pytorch', 'torch'],
    relatedNotEquivalent: ['TensorFlow'],
    related: ['Python', 'Deep Learning', 'Hugging Face Transformers', 'Computer Vision'],
  },
  {
    canonicalId: 'react',
    canonical: 'React',
    category: 'Frontend & UI',
    requirementCategory: 'Framework / Library',
    domain: 'software_it',
    aliases: ['react', 'react.js', 'reactjs', 'react js', 'react 18', 'react 19'],
    relatedNotEquivalent: ['Angular', 'Vue.js'],
    related: ['JavaScript', 'TypeScript', 'Redux', 'Next.js', 'Tailwind CSS'],
  },
  {
    canonicalId: 'nextjs',
    canonical: 'Next.js',
    category: 'Frontend & UI',
    requirementCategory: 'Framework / Library',
    domain: 'software_it',
    aliases: ['next.js', 'nextjs', 'next js'],
    related: ['React', 'TypeScript', 'Node.js'],
  },
  {
    canonicalId: 'angular',
    canonical: 'Angular',
    category: 'Frontend & UI',
    requirementCategory: 'Framework / Library',
    domain: 'software_it',
    aliases: ['angular', 'angularjs', 'angular.js'],
    relatedNotEquivalent: ['React', 'Vue.js'],
    related: ['TypeScript', 'HTML5', 'CSS3'],
  },
  {
    canonicalId: 'vuejs',
    canonical: 'Vue.js',
    category: 'Frontend & UI',
    requirementCategory: 'Framework / Library',
    domain: 'software_it',
    aliases: ['vue', 'vue.js', 'vuejs', 'vue js', 'nuxt', 'nuxt.js'],
    relatedNotEquivalent: ['React', 'Angular'],
    related: ['JavaScript', 'TypeScript', 'Tailwind CSS'],
  },
  {
    canonicalId: 'nodejs',
    canonical: 'Node.js',
    category: 'Backend & APIs',
    requirementCategory: 'Framework / Library',
    domain: 'software_it',
    aliases: ['node.js', 'nodejs', 'node js', 'node'],
    related: ['Express', 'JavaScript', 'TypeScript', 'RESTful API', 'MongoDB', 'PostgreSQL'],
    aliasValidator: (text, matchedAlias) => {
      if (matchedAlias !== 'node') return true;
      // Avoid matching DSA "tree node", "graph node", "linked list node"
      const stripped = text.replace(/\b(tree|graph|leaf|root|child|parent|linked\s+list|dom|cluster)\s+node\b/gi, ' ');
      return /\bnode\b/i.test(stripped);
    },
  },
  {
    canonicalId: 'express',
    canonical: 'Express',
    category: 'Backend & APIs',
    requirementCategory: 'Framework / Library',
    domain: 'software_it',
    aliases: ['express.js', 'expressjs', 'express js', 'express'],
    relatedNotEquivalent: ['FastAPI', 'Django', 'Flask'],
    related: ['Node.js', 'RESTful API', 'MongoDB'],
  },
  {
    canonicalId: 'fastapi',
    canonical: 'FastAPI',
    category: 'Backend & APIs',
    requirementCategory: 'Framework / Library',
    domain: 'software_it',
    aliases: ['fastapi', 'fast api', 'fast-api'],
    relatedNotEquivalent: ['Django', 'Flask', 'Express', 'Spring Boot'],
    related: ['Python', 'RESTful API', 'Docker'],
  },
  {
    canonicalId: 'django',
    canonical: 'Django',
    category: 'Backend & APIs',
    requirementCategory: 'Framework / Library',
    domain: 'software_it',
    aliases: ['django', 'django rest framework', 'drf'],
    relatedNotEquivalent: ['FastAPI', 'Flask', 'Express', 'Spring Boot'],
    related: ['Python', 'PostgreSQL', 'RESTful API'],
  },
  {
    canonicalId: 'flask',
    canonical: 'Flask',
    category: 'Backend & APIs',
    requirementCategory: 'Framework / Library',
    domain: 'software_it',
    aliases: ['flask'],
    relatedNotEquivalent: ['FastAPI', 'Django', 'Express'],
    related: ['Python', 'RESTful API'],
  },
  {
    canonicalId: 'spring_boot',
    canonical: 'Spring Boot',
    category: 'Backend & APIs',
    requirementCategory: 'Framework / Library',
    domain: 'software_it',
    aliases: ['spring boot', 'springboot', 'spring mvc', 'spring framework'],
    relatedNotEquivalent: ['FastAPI', 'Django', 'Express'],
    related: ['Java', 'RESTful API', 'Microservices', 'PostgreSQL', 'MySQL'],
  },
  {
    canonicalId: 'nestjs',
    canonical: 'NestJS',
    category: 'Backend & APIs',
    requirementCategory: 'Framework / Library',
    domain: 'software_it',
    aliases: ['nestjs', 'nest.js'],
    relatedNotEquivalent: ['Express', 'FastAPI'],
    related: ['TypeScript', 'Node.js', 'PostgreSQL'],
  },
  {
    canonicalId: 'opencv',
    canonical: 'OpenCV',
    category: 'AI/ML & Data Science',
    requirementCategory: 'Framework / Library',
    domain: 'software_it',
    aliases: ['opencv', 'cv2', 'open cv'],
    related: ['Computer Vision', 'Python', 'Deep Learning'],
  },
  {
    canonicalId: 'hugging_face_transformers',
    canonical: 'Hugging Face Transformers',
    category: 'NLP & Speech Technologies',
    requirementCategory: 'Framework / Library',
    domain: 'software_it',
    aliases: ['hugging face transformers', 'transformers library', 'hugging face', 'huggingface'],
    related: ['NLP', 'PyTorch', 'Large Language Models', 'Python'],
  },
  {
    canonicalId: 'langchain',
    canonical: 'LangChain',
    category: 'AI/ML & Data Science',
    requirementCategory: 'Framework / Library',
    domain: 'software_it',
    aliases: ['langchain', 'langgraph', 'llamaindex'],
    related: ['Large Language Models', 'Retrieval-Augmented Generation', 'Python', 'Vector Databases'],
  },
  {
    canonicalId: 'pandas',
    canonical: 'Pandas',
    category: 'AI/ML & Data Science',
    requirementCategory: 'Framework / Library',
    domain: 'software_it',
    aliases: ['pandas'],
    related: ['Python', 'NumPy', 'Data Analysis', 'SQL'],
  },
  {
    canonicalId: 'numpy',
    canonical: 'NumPy',
    category: 'AI/ML & Data Science',
    requirementCategory: 'Framework / Library',
    domain: 'software_it',
    aliases: ['numpy'],
    related: ['Python', 'Pandas', 'Scikit-learn', 'Machine Learning'],
  },
  {
    canonicalId: 'pdfplumber',
    canonical: 'PDFPlumber / Document Parsing',
    category: 'NLP & Speech Technologies',
    requirementCategory: 'Framework / Library',
    domain: 'software_it',
    aliases: ['pdfplumber', 'pymupdf', 'fitz', 'pypdf', 'python-docx', 'pdf-parse'],
    related: ['Python', 'NLP', 'Optical Character Recognition'],
  },
  {
    canonicalId: 'tailwind_css',
    canonical: 'Tailwind CSS',
    category: 'Frontend & UI',
    requirementCategory: 'Framework / Library',
    domain: 'software_it',
    aliases: ['tailwind css', 'tailwindcss', 'tailwind'],
    related: ['CSS3', 'React', 'Next.js', 'UI/UX Design'],
  },
  {
    canonicalId: 'redux',
    canonical: 'Redux',
    category: 'Frontend & UI',
    requirementCategory: 'Framework / Library',
    domain: 'software_it',
    aliases: ['redux', 'redux toolkit', 'zustand'],
    related: ['React', 'TypeScript', 'JavaScript'],
  },
  {
    canonicalId: 'figma',
    canonical: 'Figma',
    category: 'Frontend & UI',
    requirementCategory: 'Technical Skill',
    domain: 'software_it',
    aliases: ['figma'],
    related: ['UI/UX Design'],
  },
  {
    canonicalId: 'ui_ux_design',
    canonical: 'UI/UX Design',
    category: 'Frontend & UI',
    requirementCategory: 'Technical Skill',
    domain: 'software_it',
    aliases: ['ui/ux', 'ui ux', 'ux design', 'ui design', 'user experience'],
    related: ['Figma', 'Tailwind CSS'],
  },
  {
    canonicalId: 'flutter',
    canonical: 'Flutter',
    category: 'Frontend & UI',
    requirementCategory: 'Framework / Library',
    domain: 'software_it',
    aliases: ['flutter', 'dart'],
    related: ['Firebase', 'RESTful API'],
  },
  {
    canonicalId: 'streamlit',
    canonical: 'Streamlit',
    category: 'Frontend & UI',
    requirementCategory: 'Framework / Library',
    domain: 'software_it',
    aliases: ['streamlit'],
    related: ['Python', 'Machine Learning', 'Gradio'],
  },
  {
    canonicalId: 'gradio',
    canonical: 'Gradio',
    category: 'Frontend & UI',
    requirementCategory: 'Framework / Library',
    domain: 'software_it',
    aliases: ['gradio'],
    related: ['Python', 'Hugging Face Transformers', 'Streamlit'],
  },

  // ========================
  // AI Models & Tools
  // ========================
  {
    canonicalId: 'google_gemini',
    canonical: 'Google Gemini',
    category: 'AI/ML & Data Science',
    requirementCategory: 'AI/ML Technology',
    domain: 'software_it',
    aliases: [
      'google gemini',
      'gemini api',
      'google generative ai api',
      'google generative ai',
      '@google/genai',
      'google-genai',
      'gemini',
    ],
    related: ['Large Language Models', 'Generative AI', 'Python', 'NLP'],
  },
  {
    canonicalId: 'openai_whisper',
    canonical: 'OpenAI Whisper',
    category: 'NLP & Speech Technologies',
    requirementCategory: 'AI/ML Technology',
    domain: 'software_it',
    aliases: ['openai whisper', 'whisper api', 'whisper'],
    related: ['Speech-to-Text', 'Automatic Speech Recognition', 'Python'],
  },
  {
    canonicalId: 'openai_api',
    canonical: 'OpenAI API',
    category: 'AI/ML & Data Science',
    requirementCategory: 'AI/ML Technology',
    domain: 'software_it',
    aliases: ['openai api', 'general openai api', 'chatgpt api', 'gpt-4', 'gpt-4o', 'gpt-3.5', 'openai sdk', 'openai'],
    partialEvidenceFrom: [
      {
        sourceCanonical: 'OpenAI Whisper',
        note: 'OpenAI Whisper is mentioned for speech transcription, though general OpenAI API (GPT/Chat Completions) experience is not fully established.',
      },
    ],
    related: ['Large Language Models', 'LangChain', 'Python'],
    aliasValidator: (text, matchedAlias) => {
      if (matchedAlias !== 'openai') return true;
      // Crucial context safety guard: "OpenAI Whisper" alone must NOT grant direct OpenAI API match
      const stripped = text.replace(/\bopenai\s+whisper\b/gi, ' ');
      return /\bopenai\b/i.test(stripped);
    },
  },
  {
    canonicalId: 'gtts',
    canonical: 'gTTS',
    category: 'NLP & Speech Technologies',
    requirementCategory: 'Framework / Library',
    domain: 'software_it',
    aliases: ['gtts', 'google text-to-speech', 'google text to speech'],
    related: ['Text-to-Speech', 'Python'],
  },
  {
    canonicalId: 'sentence_transformers',
    canonical: 'Sentence Transformers',
    category: 'NLP & Speech Technologies',
    requirementCategory: 'AI/ML Technology',
    domain: 'software_it',
    aliases: ['sentence transformers', 'sentence-transformers', 'sbert', 'sbert ecosystem', 'text embeddings', 'embeddings'],
    related: ['Semantic Search', 'MiniLM', 'Hugging Face Transformers', 'NLP', 'PyTorch'],
  },
  {
    canonicalId: 'minilm',
    canonical: 'MiniLM',
    category: 'NLP & Speech Technologies',
    requirementCategory: 'AI/ML Technology',
    domain: 'software_it',
    aliases: ['minilm', 'minilm model family', 'all-minilm', 'all-minilm-l6-v2'],
    related: ['Sentence Transformers', 'Semantic Search', 'Hugging Face Transformers'],
  },
  {
    canonicalId: 'data_analysis',
    canonical: 'Data Analysis',
    category: 'AI/ML & Data Science',
    requirementCategory: 'Technical Skill',
    domain: 'software_it',
    aliases: ['data analysis', 'data analytics', 'exploratory data analysis', 'eda', 'data visualization', 'matplotlib', 'seaborn'],
    related: ['Pandas', 'SQL', 'Power BI', 'Tableau', 'Python'],
  },
  {
    canonicalId: 'power_bi',
    canonical: 'Power BI',
    category: 'AI/ML & Data Science',
    requirementCategory: 'Technical Skill',
    domain: 'software_it',
    aliases: ['power bi', 'powerbi'],
    relatedNotEquivalent: ['Tableau'],
    related: ['SQL', 'Data Analysis', 'Microsoft Excel'],
  },
  {
    canonicalId: 'tableau',
    canonical: 'Tableau',
    category: 'AI/ML & Data Science',
    requirementCategory: 'Technical Skill',
    domain: 'software_it',
    aliases: ['tableau'],
    relatedNotEquivalent: ['Power BI'],
    related: ['SQL', 'Data Analysis'],
  },
  {
    canonicalId: 'apache_spark',
    canonical: 'Apache Spark',
    category: 'AI/ML & Data Science',
    requirementCategory: 'Framework / Library',
    domain: 'software_it',
    aliases: ['apache spark', 'pyspark', 'spark'],
    related: ['Python', 'SQL', 'AWS'],
  },

  // ========================
  // Databases
  // ========================
  {
    canonicalId: 'rdbms',
    canonical: 'RDBMS',
    category: 'Databases',
    requirementCategory: 'Technical Skill',
    domain: 'software_it',
    aliases: ['rdbms', 'relational database management system', 'relational database management', 'relational database', 'relational databases'],
    contextualEquivalents: [
      { sourceCanonical: 'MySQL', note: 'MySQL is a relational database management system (RDBMS).' },
      { sourceCanonical: 'PostgreSQL', note: 'PostgreSQL is a relational database management system (RDBMS).' },
      { sourceCanonical: 'Microsoft SQL Server', note: 'Microsoft SQL Server is a relational database management system (RDBMS).' },
      { sourceCanonical: 'SQLite', note: 'SQLite is an embedded relational database management system (RDBMS).' },
    ],
    related: ['SQL', 'PostgreSQL', 'MySQL', 'Microsoft SQL Server', 'DBMS'],
  },
  {
    canonicalId: 'mysql',
    canonical: 'MySQL',
    category: 'Databases',
    requirementCategory: 'Technical Skill',
    domain: 'software_it',
    aliases: ['mysql'],
    // Distinct RDBMS engines are related but NOT equivalent; MongoDB (NoSQL) is NOT related-equivalent
    relatedNotEquivalent: ['PostgreSQL', 'Microsoft SQL Server', 'SQLite'],
    related: ['SQL', 'RDBMS', 'PHP', 'Spring Boot'],
  },
  {
    canonicalId: 'postgresql',
    canonical: 'PostgreSQL',
    category: 'Databases',
    requirementCategory: 'Technical Skill',
    domain: 'software_it',
    aliases: ['postgresql', 'postgres'],
    relatedNotEquivalent: ['MySQL', 'Microsoft SQL Server', 'SQLite'],
    related: ['SQL', 'RDBMS', 'Docker'],
  },
  {
    canonicalId: 'sql_server',
    canonical: 'Microsoft SQL Server',
    category: 'Databases',
    requirementCategory: 'Technical Skill',
    domain: 'software_it',
    aliases: ['microsoft sql server', 'ms sql server', 'sql server', 'mssql'],
    relatedNotEquivalent: ['MySQL', 'PostgreSQL', 'SQLite'],
    related: ['SQL', 'RDBMS', 'C#'],
  },
  {
    canonicalId: 'sqlite',
    canonical: 'SQLite',
    category: 'Databases',
    requirementCategory: 'Technical Skill',
    domain: 'software_it',
    aliases: ['sqlite', 'sqlite3'],
    relatedNotEquivalent: ['MySQL', 'PostgreSQL', 'Microsoft SQL Server'],
    related: ['SQL', 'RDBMS', 'Python', 'Node.js'],
  },
  {
    canonicalId: 'mongodb',
    canonical: 'MongoDB',
    category: 'Databases',
    requirementCategory: 'Technical Skill',
    domain: 'software_it',
    aliases: ['mongodb', 'mongo', 'mongoose'],
    // Strictly NOT equivalent to MySQL / PostgreSQL
    related: ['Node.js', 'Express', 'React'],
  },
  {
    canonicalId: 'redis',
    canonical: 'Redis',
    category: 'Databases',
    requirementCategory: 'Technical Skill',
    domain: 'software_it',
    aliases: ['redis'],
    related: ['Docker', 'Microservices', 'Node.js'],
  },
  {
    canonicalId: 'firebase',
    canonical: 'Firebase',
    category: 'Databases',
    requirementCategory: 'Technical Skill',
    domain: 'software_it',
    aliases: ['firebase', 'firestore'],
    related: ['React', 'Flutter'],
  },
  {
    canonicalId: 'vector_databases',
    canonical: 'Vector Databases',
    category: 'Databases',
    requirementCategory: 'AI/ML Technology',
    domain: 'software_it',
    aliases: ['vector databases', 'vector database', 'vector db', 'pinecone', 'weaviate', 'chromadb', 'chroma', 'faiss', 'pgvector', 'qdrant'],
    related: ['Retrieval-Augmented Generation', 'Semantic Search', 'Large Language Models', 'Sentence Transformers'],
  },

  // ========================
  // Web Development
  // ========================
  {
    canonicalId: 'rest_api',
    canonical: 'RESTful API',
    category: 'Backend & APIs',
    requirementCategory: 'Technical Skill',
    domain: 'software_it',
    aliases: ['restful api', 'restful apis', 'rest api', 'rest apis', 'restful web service', 'restful web services', 'rest', 'http apis', 'api development'],
    related: ['Node.js', 'FastAPI', 'Express', 'Django', 'Spring Boot', 'GraphQL'],
  },
  {
    canonicalId: 'graphql',
    canonical: 'GraphQL',
    category: 'Backend & APIs',
    requirementCategory: 'Technical Skill',
    domain: 'software_it',
    aliases: ['graphql', 'apollo graphql', 'apollo'],
    related: ['RESTful API', 'Node.js', 'TypeScript', 'React'],
  },
  {
    canonicalId: 'microservices',
    canonical: 'Microservices',
    category: 'Backend & APIs',
    requirementCategory: 'Technical Skill',
    domain: 'software_it',
    aliases: ['microservices', 'microservice architecture'],
    related: ['Docker', 'Kubernetes', 'RESTful API', 'Redis'],
  },
  {
    canonicalId: 'html5',
    canonical: 'HTML5',
    category: 'Frontend & UI',
    requirementCategory: 'Technical Skill',
    domain: 'software_it',
    aliases: ['html5', 'html'],
    // Strictly NOT equivalent to React
    related: ['CSS3', 'JavaScript'],
  },
  {
    canonicalId: 'css3',
    canonical: 'CSS3',
    category: 'Frontend & UI',
    requirementCategory: 'Technical Skill',
    domain: 'software_it',
    aliases: ['css3', 'css', 'scss', 'sass'],
    related: ['HTML5', 'Tailwind CSS'],
  },
  {
    canonicalId: 'jwt',
    canonical: 'JSON Web Token',
    category: 'Testing & Security',
    requirementCategory: 'Technical Skill',
    domain: 'software_it',
    aliases: ['jwt', 'json web token', 'json web tokens'],
    related: ['Authentication & Security', 'RESTful API'],
  },
  {
    canonicalId: 'authentication_security',
    canonical: 'Authentication & Security',
    category: 'Testing & Security',
    requirementCategory: 'Technical Skill',
    domain: 'software_it',
    aliases: ['oauth', 'oauth2', 'rbac', 'cybersecurity', 'owasp', 'authentication', 'authorization'],
    related: ['JSON Web Token', 'RESTful API', 'Express', 'FastAPI'],
  },

  // ========================
  // Software Engineering
  // ========================
  {
    canonicalId: 'object_oriented_programming',
    canonical: 'Object-Oriented Programming',
    category: 'Software Engineering',
    requirementCategory: 'Technical Skill',
    domain: 'software_it',
    aliases: ['object-oriented programming', 'object oriented programming', 'oop', 'oops'],
    related: ['Java', 'Python', 'C++', 'C#', 'Data Structures and Algorithms'],
  },
  {
    canonicalId: 'data_structures_and_algorithms',
    canonical: 'Data Structures and Algorithms',
    category: 'Software Engineering',
    requirementCategory: 'Technical Skill',
    domain: 'software_it',
    aliases: ['data structures and algorithms', 'data structures & algorithms', 'data structures', 'algorithms', 'dsa'],
    related: ['Python', 'Java', 'C++', 'Object-Oriented Programming'],
  },
  {
    canonicalId: 'dbms',
    canonical: 'Database Management System',
    category: 'Software Engineering',
    requirementCategory: 'Technical Skill',
    domain: 'software_it',
    aliases: ['database management system', 'database management systems', 'dbms'],
    contextualEquivalents: [
      { sourceCanonical: 'RDBMS', note: 'RDBMS experience demonstrates Database Management System fundamentals.' },
      { sourceCanonical: 'MySQL', note: 'MySQL experience demonstrates practical DBMS usage.' },
      { sourceCanonical: 'PostgreSQL', note: 'PostgreSQL experience demonstrates practical DBMS usage.' },
    ],
    related: ['SQL', 'RDBMS', 'MySQL', 'PostgreSQL'],
  },
  {
    canonicalId: 'operating_systems',
    canonical: 'Operating Systems',
    category: 'Software Engineering',
    requirementCategory: 'Technical Skill',
    domain: 'software_it',
    aliases: ['operating systems', 'operating system', 'os concepts'],
    related: ['Linux', 'Data Structures and Algorithms'],
  },
  {
    canonicalId: 'system_design',
    canonical: 'System Design',
    category: 'Software Engineering',
    requirementCategory: 'Technical Skill',
    domain: 'software_it',
    aliases: ['system design', 'distributed systems', 'software architecture'],
    related: ['Microservices', 'RESTful API', 'Docker', 'Kubernetes'],
  },
  {
    canonicalId: 'ci_cd',
    canonical: 'CI/CD',
    category: 'Cloud & DevOps',
    requirementCategory: 'Technical Skill',
    domain: 'software_it',
    aliases: [
      'ci/cd',
      'cicd',
      'continuous integration and continuous delivery',
      'continuous integration and continuous deployment',
      'continuous integration',
      'continuous deployment',
      'continuous delivery',
      'github actions',
      'jenkins',
      'gitlab ci',
    ],
    related: ['Docker', 'Git', 'AWS', 'Kubernetes'],
  },
  {
    canonicalId: 'automated_testing',
    canonical: 'Automated Testing',
    category: 'Testing & Security',
    requirementCategory: 'Technical Skill',
    domain: 'software_it',
    aliases: ['automated testing', 'pytest', 'jest', 'vitest', 'junit', 'playwright', 'cypress', 'selenium', 'unit testing', 'integration testing'],
    related: ['CI/CD', 'TypeScript', 'Python'],
  },
  {
    canonicalId: 'agile_scrum',
    canonical: 'Agile / Scrum',
    category: 'Software Engineering',
    requirementCategory: 'Technical Skill',
    domain: 'software_it',
    aliases: ['agile', 'scrum', 'jira', 'kanban'],
    related: ['Git', 'Team Collaboration'],
  },

  // ========================
  // Cloud & DevOps
  // ========================
  {
    canonicalId: 'docker',
    canonical: 'Docker',
    category: 'Cloud & DevOps',
    requirementCategory: 'Technical Skill',
    domain: 'software_it',
    aliases: ['docker', 'dockerfile', 'docker-compose', 'containers', 'containerization'],
    related: ['Kubernetes', 'CI/CD', 'Linux', 'AWS', 'FastAPI'],
  },
  {
    canonicalId: 'kubernetes',
    canonical: 'Kubernetes',
    category: 'Cloud & DevOps',
    requirementCategory: 'Technical Skill',
    domain: 'software_it',
    aliases: ['kubernetes', 'k8s'],
    related: ['Docker', 'AWS', 'GCP', 'CI/CD', 'Microservices'],
  },
  {
    canonicalId: 'aws',
    canonical: 'AWS',
    category: 'Cloud & DevOps',
    requirementCategory: 'Technical Skill',
    domain: 'software_it',
    aliases: ['aws', 'amazon web services', 'ec2', 's3', 'aws lambda', 'sagemaker'],
    relatedNotEquivalent: ['GCP', 'Azure'],
    related: ['Docker', 'Terraform', 'CI/CD'],
  },
  {
    canonicalId: 'gcp',
    canonical: 'GCP',
    category: 'Cloud & DevOps',
    requirementCategory: 'Technical Skill',
    domain: 'software_it',
    aliases: ['gcp', 'google cloud platform', 'google cloud', 'cloud run', 'bigquery'],
    relatedNotEquivalent: ['AWS', 'Azure'],
    related: ['Docker', 'Kubernetes'],
  },
  {
    canonicalId: 'azure',
    canonical: 'Azure',
    category: 'Cloud & DevOps',
    requirementCategory: 'Technical Skill',
    domain: 'software_it',
    aliases: ['azure', 'microsoft azure'],
    relatedNotEquivalent: ['AWS', 'GCP'],
    related: ['Docker', 'CI/CD'],
  },
  {
    canonicalId: 'git',
    canonical: 'Git',
    category: 'Cloud & DevOps',
    requirementCategory: 'Technical Skill',
    domain: 'software_it',
    aliases: ['git', 'github', 'gitlab', 'version control'],
    related: ['CI/CD', 'Docker'],
  },
  {
    canonicalId: 'linux',
    canonical: 'Linux',
    category: 'Cloud & DevOps',
    requirementCategory: 'Technical Skill',
    domain: 'software_it',
    aliases: ['linux', 'ubuntu', 'bash', 'shell scripting'],
    related: ['Docker', 'Git', 'AWS', 'Operating Systems'],
  },
  {
    canonicalId: 'infrastructure_as_code',
    canonical: 'Infrastructure as Code',
    category: 'Cloud & DevOps',
    requirementCategory: 'Technical Skill',
    domain: 'software_it',
    aliases: ['infrastructure as code', 'iac', 'terraform', 'cloudformation', 'pulumi'],
    related: ['AWS', 'GCP', 'Kubernetes'],
  },

  // ========================
  // Accounting, Taxation, Auditing, Reporting & Finance
  // ========================
  {
    canonicalId: 'financial_accounting',
    canonical: 'Financial Accounting',
    category: 'Accounting',
    requirementCategory: 'Domain Knowledge',
    domain: 'finance_accounting',
    aliases: ['financial accounting', 'general ledger', 'bookkeeping', 'journal entries', 'trial balance', 'accounts payable', 'accounts receivable', 'bank reconciliation'],
    related: ['Financial Statements', 'Ind AS', 'Tally Prime / ERP 9'],
  },
  {
    canonicalId: 'cost_management_accounting',
    canonical: 'Cost & Management Accounting',
    category: 'Accounting',
    requirementCategory: 'Domain Knowledge',
    domain: 'finance_accounting',
    aliases: ['cost accounting', 'management accounting', 'variance analysis', 'budgeting & forecasting', 'working capital'],
    related: ['Financial Accounting', 'Financial Statements'],
  },
  {
    canonicalId: 'gst_compliance',
    canonical: 'GST Compliance & Filings',
    category: 'Taxation',
    requirementCategory: 'Domain Knowledge',
    domain: 'finance_accounting',
    aliases: ['gst', 'goods and services tax', 'gstr-1', 'gstr-3b', 'gstr-9', 'gst return', 'gst filing', 'input tax credit', 'itc reconciliation'],
    related: ['Indirect Taxation', 'TDS & Withholding Tax', 'Tally Prime / ERP 9'],
  },
  {
    canonicalId: 'tds_withholding_tax',
    canonical: 'TDS & Withholding Tax',
    category: 'Taxation',
    requirementCategory: 'Domain Knowledge',
    domain: 'finance_accounting',
    aliases: ['tds', 'tax deducted at source', 'withholding tax', 'form 26q', 'form 24q', '26as', 'ais reconciliation'],
    related: ['Direct Taxation', 'Income Tax Return (ITR)', 'GST Compliance & Filings'],
  },
  {
    canonicalId: 'direct_taxation',
    canonical: 'Direct Taxation',
    category: 'Taxation',
    requirementCategory: 'Domain Knowledge',
    domain: 'finance_accounting',
    aliases: ['direct tax', 'direct taxation', 'income tax', 'corporate tax', 'tax planning', 'tax assessment', 'income tax act'],
    related: ['Income Tax Return (ITR)', 'TDS & Withholding Tax', 'Tax Audit'],
  },
  {
    canonicalId: 'indirect_taxation',
    canonical: 'Indirect Taxation',
    category: 'Taxation',
    requirementCategory: 'Domain Knowledge',
    domain: 'finance_accounting',
    aliases: ['indirect tax', 'indirect taxation', 'customs duty', 'vat'],
    related: ['GST Compliance & Filings'],
  },
  {
    canonicalId: 'income_tax_return',
    canonical: 'Income Tax Return (ITR)',
    category: 'Taxation',
    requirementCategory: 'Domain Knowledge',
    domain: 'finance_accounting',
    aliases: ['itr', 'income tax return', 'itr filing', 'tax computation'],
    related: ['Direct Taxation', 'TDS & Withholding Tax'],
  },
  {
    canonicalId: 'tax_audit',
    canonical: 'Tax Audit',
    category: 'Taxation',
    requirementCategory: 'Domain Knowledge',
    domain: 'finance_accounting',
    aliases: ['tax audit', 'form 3cd', 'section 44ab'],
    related: ['Statutory Audit', 'Direct Taxation'],
  },
  {
    canonicalId: 'transfer_pricing',
    canonical: 'Transfer Pricing',
    category: 'Taxation',
    requirementCategory: 'Domain Knowledge',
    domain: 'finance_accounting',
    aliases: ['transfer pricing', 'international taxation', 'dtaa'],
    related: ['Direct Taxation', 'Tax Audit'],
  },
  {
    canonicalId: 'statutory_audit',
    canonical: 'Statutory Audit',
    category: 'Auditing',
    requirementCategory: 'Domain Knowledge',
    domain: 'finance_accounting',
    aliases: ['statutory audit', 'external audit', 'caro', 'audit report', 'financial audit', 'financial auditing'],
    relatedNotEquivalent: ['Internal Audit'],
    related: ['Internal Audit', 'Vouching & Verification', 'Ind AS'],
  },
  {
    canonicalId: 'internal_audit',
    canonical: 'Internal Audit',
    category: 'Auditing',
    requirementCategory: 'Domain Knowledge',
    domain: 'finance_accounting',
    aliases: ['internal audit', 'risk-based audit', 'risk assessment', 'compliance audit'],
    relatedNotEquivalent: ['Statutory Audit'],
    related: ['Statutory Audit', 'Internal Controls (ICFR)'],
  },
  {
    canonicalId: 'internal_controls_icfr',
    canonical: 'Internal Controls (ICFR)',
    category: 'Auditing',
    requirementCategory: 'Domain Knowledge',
    domain: 'finance_accounting',
    aliases: ['icfr', 'internal controls', 'sox', 'internal financial controls', 'ifc'],
    related: ['Internal Audit', 'Statutory Audit'],
  },
  {
    canonicalId: 'vouching_verification',
    canonical: 'Vouching & Verification',
    category: 'Auditing',
    requirementCategory: 'Domain Knowledge',
    domain: 'finance_accounting',
    aliases: ['vouching', 'verification', 'audit evidence', 'ledger scrutiny', 'physical verification'],
    related: ['Statutory Audit', 'Financial Accounting'],
  },
  {
    canonicalId: 'ind_as',
    canonical: 'Ind AS',
    category: 'Financial Reporting',
    requirementCategory: 'Domain Knowledge',
    domain: 'finance_accounting',
    aliases: ['ind as', 'indian accounting standards', 'accounting standards'],
    relatedNotEquivalent: ['IFRS & GAAP'],
    related: ['IFRS & GAAP', 'Financial Statements'],
  },
  {
    canonicalId: 'ifrs_gaap',
    canonical: 'IFRS & GAAP',
    category: 'Financial Reporting',
    requirementCategory: 'Domain Knowledge',
    domain: 'finance_accounting',
    aliases: ['ifrs', 'gaap', 'us gaap', 'ias'],
    relatedNotEquivalent: ['Ind AS'],
    related: ['Ind AS', 'Financial Statements'],
  },
  {
    canonicalId: 'financial_statements',
    canonical: 'Financial Statements',
    category: 'Financial Reporting',
    requirementCategory: 'Domain Knowledge',
    domain: 'finance_accounting',
    aliases: ['financial statements', 'balance sheet', 'profit and loss', 'p&l', 'cash flow statement', 'schedule iii', 'financial reporting'],
    related: ['Ind AS', 'IFRS & GAAP', 'Financial Accounting'],
  },
  {
    canonicalId: 'tally_prime',
    canonical: 'Tally Prime / ERP 9',
    category: 'Accounting Software',
    requirementCategory: 'Technical Skill',
    domain: 'finance_accounting',
    aliases: ['tally', 'tally prime', 'tally erp 9', 'tally erp9'],
    relatedNotEquivalent: ['SAP FICO', 'QuickBooks / Zoho Books'],
    related: ['GST Compliance & Filings', 'Financial Accounting'],
  },
  {
    canonicalId: 'sap_fico',
    canonical: 'SAP FICO',
    category: 'Accounting Software',
    requirementCategory: 'Technical Skill',
    domain: 'finance_accounting',
    aliases: ['sap fico', 'sap fi', 'sap co', 'sap erp'],
    relatedNotEquivalent: ['Tally Prime / ERP 9', 'QuickBooks / Zoho Books'],
    related: ['Financial Accounting', 'Financial Statements'],
  },
  {
    canonicalId: 'quickbooks_zoho',
    canonical: 'QuickBooks / Zoho Books',
    category: 'Accounting Software',
    requirementCategory: 'Technical Skill',
    domain: 'finance_accounting',
    aliases: ['quickbooks', 'zoho books', 'xero', 'busy accounting'],
    relatedNotEquivalent: ['Tally Prime / ERP 9', 'SAP FICO'],
    related: ['Tally Prime / ERP 9', 'Financial Accounting'],
  },
  {
    canonicalId: 'microsoft_excel',
    canonical: 'Microsoft Excel',
    category: 'Accounting Software',
    requirementCategory: 'Technical Skill',
    domain: 'general',
    aliases: ['microsoft excel', 'ms excel', 'advanced excel', 'excel', 'vlookup', 'pivot tables'],
    related: ['Financial Accounting', 'Data Analysis', 'Power BI'],
  },
  {
    canonicalId: 'companies_act',
    canonical: 'Companies Act Compliance',
    category: 'Regulatory Compliance',
    requirementCategory: 'Domain Knowledge',
    domain: 'finance_accounting',
    aliases: ['companies act', 'roc filing', 'roc filings', 'mca filings', 'corporate law', 'sebi', 'fema'],
    related: ['Statutory Compliance', 'Statutory Audit'],
  },
  {
    canonicalId: 'statutory_compliance',
    canonical: 'Statutory Compliance',
    category: 'Regulatory Compliance',
    requirementCategory: 'Domain Knowledge',
    domain: 'finance_accounting',
    aliases: ['statutory compliance', 'regulatory compliance', 'corporate governance', 'tax compliance'],
    related: ['Companies Act Compliance', 'GST Compliance & Filings', 'TDS & Withholding Tax'],
  },
  {
    canonicalId: 'chartered_accountant_icai',
    canonical: 'Chartered Accountant (ICAI)',
    category: 'Finance Certifications',
    requirementCategory: 'Certification',
    domain: 'finance_accounting',
    aliases: [
      'chartered accountant',
      'qualified chartered accountant',
      'chartered accountant qualification',
      'icai',
      'ca final',
      'ca inter',
      'aca',
      'fca',
    ],
    related: ['Statutory Audit', 'Direct Taxation', 'GST Compliance & Filings'],
  },
  {
    canonicalId: 'cpa_acca_cfa',
    canonical: 'CPA / ACCA / CFA',
    category: 'Finance Certifications',
    requirementCategory: 'Certification',
    domain: 'finance_accounting',
    aliases: ['cpa', 'acca', 'cfa', 'cma'],
    related: ['IFRS & GAAP', 'Financial Statements'],
  },
  {
    canonicalId: 'bcom_mcom_finance',
    canonical: 'B.Com / M.Com Finance',
    category: 'Finance Certifications',
    requirementCategory: 'Educational Qualification',
    domain: 'finance_accounting',
    aliases: ['b.com', 'bcom', 'm.com', 'mcom', 'bachelor of commerce', 'master of commerce'],
    related: ['Financial Accounting'],
  },

  // ========================
  // Soft Skills / Transferable Abilities
  // ========================
  {
    canonicalId: 'communication',
    canonical: 'Communication',
    category: 'Soft Skills',
    requirementCategory: 'Soft Skill',
    domain: 'general',
    aliases: ['communication', 'verbal communication', 'written communication', 'presentation', 'client communication'],
    related: ['Team Collaboration'],
  },
  {
    canonicalId: 'team_collaboration',
    canonical: 'Team Collaboration',
    category: 'Soft Skills',
    requirementCategory: 'Soft Skill',
    domain: 'general',
    aliases: ['teamwork', 'team collaboration', 'collaboration', 'cross-functional', 'team player'],
    related: ['Communication', 'Agile / Scrum'],
  },
  {
    canonicalId: 'leadership',
    canonical: 'Leadership',
    category: 'Soft Skills',
    requirementCategory: 'Soft Skill',
    domain: 'general',
    aliases: ['leadership', 'mentoring', 'mentorship', 'team lead'],
    related: ['Communication'],
  },
  {
    canonicalId: 'problem_solving',
    canonical: 'Problem Solving',
    category: 'Soft Skills',
    requirementCategory: 'Soft Skill',
    domain: 'general',
    aliases: ['problem solving', 'problem-solving', 'critical thinking'],
    related: ['Analytical Thinking'],
  },
  {
    canonicalId: 'analytical_thinking',
    canonical: 'Analytical Thinking',
    category: 'Soft Skills',
    requirementCategory: 'Soft Skill',
    domain: 'general',
    aliases: ['analytical thinking', 'analytical skills', 'attention to detail', 'quantitative analysis'],
    related: ['Problem Solving', 'Data Analysis'],
  },
  {
    canonicalId: 'time_management',
    canonical: 'Time Management',
    category: 'Soft Skills',
    requirementCategory: 'Soft Skill',
    domain: 'general',
    aliases: ['time management', 'prioritization', 'adaptability'],
    related: ['Agile / Scrum'],
  },
];

function escapeRegex(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Normalizes punctuation, unicode dashes, underscores, and casing for robust matching
 * (so "Retrieval-Augmented Generation", "Retrieval_Augmented_Generation", and "Retrieval Augmented Generation" match uniformly).
 */
export function normalizeComparisonText(input: string): string {
  return input
    .toLowerCase()
    .replace(/[–—−_]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Collapses punctuation/separators into a canonical slug-like surface string
 * for exact vs alias surface comparison.
 */
export function normalizeSurfaceToken(input: string): string {
  return normalizeComparisonText(input)
    .replace(/\s+(?:project\s+development|development|programming\s+language|language|framework|library|experience|knowledge)$/i, '')
    .replace(/\s*\([^)]*\)\s*/g, ' ')
    .replace(/[-.,/]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

const SHORT_BOUNDARY_TOKENS = new Set([
  'py',
  'js',
  'ts',
  'tf',
  'cv',
  'ml',
  'ai',
  'dl',
  'rl',
  'os',
  'go',
  'r',
  'c',
]);

export function containsSkillAlias(text: string, alias: string, def?: SkillDefinition): boolean {
  const normAlias = alias.toLowerCase().trim();
  if (!normAlias) return false;

  let matched = false;
  if (normAlias === 'c++' || normAlias === 'c#' || normAlias === '.net' || normAlias === 'ci/cd') {
    const escaped = escapeRegex(normAlias);
    const re = new RegExp(`(^|[^a-z0-9])${escaped}([^a-z0-9]|$)`, 'i');
    matched = re.test(text.toLowerCase());
  } else if (SHORT_BOUNDARY_TOKENS.has(normAlias)) {
    const re = new RegExp(`\\b${escapeRegex(normAlias)}\\b`, 'i');
    matched = re.test(text);
  } else {
    // Check both raw lowercase text and hyphen/underscore-normalized text
    const rawLower = text.toLowerCase();
    const normText = normalizeComparisonText(text);
    const normAliasSpace = normalizeComparisonText(normAlias);

    const reRaw = new RegExp(`(^|[^a-z0-9])${escapeRegex(normAlias)}([^a-z0-9]|$)`, 'i');
    const reNorm = new RegExp(`(^|[^a-z0-9])${escapeRegex(normAliasSpace)}([^a-z0-9]|$)`, 'i');
    matched = reRaw.test(rawLower) || reNorm.test(normText);
  }

  if (!matched) return false;
  if (def?.aliasValidator) {
    return def.aliasValidator(text, normAlias);
  }
  return true;
}

/**
 * Returns the exact alias string from the source text if matched (useful to explain
 * "Matched via RAG", "Matched via OpenAI Whisper", "Matched via gTTS", etc.).
 */
export function findMatchedAliasInText(text: string, def: SkillDefinition): string | null {
  const sortedAliases = [...def.aliases].sort((a, b) => b.length - a.length);
  for (const alias of sortedAliases) {
    if (containsSkillAlias(text, alias, def)) {
      return alias;
    }
  }
  return null;
}

export interface ExtractedSkillsResult {
  technicalSkills: string[];
  softSkills: string[];
  skillCategories: Record<string, SkillCategory>;
  skillDomains: Record<string, SkillDomain>;
  matchedAliases: Record<string, string>;
  canonicalIds: Record<string, string>;
}

export function extractSkillsFromText(text: string): ExtractedSkillsResult {
  const technicalSkills: string[] = [];
  const softSkills: string[] = [];
  const skillCategories: Record<string, SkillCategory> = {};
  const skillDomains: Record<string, SkillDomain> = {};
  const matchedAliases: Record<string, string> = {};
  const canonicalIds: Record<string, string> = {};

  for (const def of SKILL_TAXONOMY) {
    const aliasHit = findMatchedAliasInText(text, def);
    if (aliasHit) {
      skillCategories[def.canonical] = def.category;
      skillDomains[def.canonical] = def.domain;
      matchedAliases[def.canonical] = aliasHit;
      canonicalIds[def.canonical] = def.canonicalId;
      if (def.category === 'Soft Skills') {
        if (!softSkills.includes(def.canonical)) {
          softSkills.push(def.canonical);
        }
      } else {
        if (!technicalSkills.includes(def.canonical)) {
          technicalSkills.push(def.canonical);
        }
      }
    }
  }

  return {
    technicalSkills,
    softSkills,
    skillCategories,
    skillDomains,
    matchedAliases,
    canonicalIds,
  };
}

export function getSkillDefinition(canonicalOrId: string): SkillDefinition | undefined {
  const target = canonicalOrId.toLowerCase().trim();
  return SKILL_TAXONOMY.find(
    (s) => s.canonical.toLowerCase() === target || s.canonicalId === target
  );
}

/**
 * Resolves any raw skill/requirement string to its ontology SkillDefinition (if registered).
 */
export function resolveSkillConcept(rawSkill: string): SkillDefinition | undefined {
  const trimmed = rawSkill.trim();
  if (!trimmed) return undefined;

  const direct = getSkillDefinition(trimmed);
  if (direct) return direct;

  const clean = trimmed
    .replace(/\s+(?:project\s+development|development|programming\s+language|language|framework|library|experience|knowledge)$/i, '')
    .trim();

  const directClean = getSkillDefinition(clean);
  if (directClean) return directClean;

  const normClean = normalizeComparisonText(clean);
  const withoutParens = normClean.replace(/\s*\([^)]*\)\s*/g, ' ').replace(/\s+/g, ' ').trim();
  const collapsedParens = normalizeSurfaceToken(clean);

  // 1. Exact alias or canonical match (normalized)
  for (const def of SKILL_TAXONOMY) {
    const canonNorm = normalizeComparisonText(def.canonical);
    if (canonNorm === withoutParens || normalizeSurfaceToken(def.canonical) === collapsedParens) {
      return def;
    }
    if (
      def.aliases.some((a) => {
        const na = normalizeComparisonText(a);
        const sa = normalizeSurfaceToken(a);
        return na === normClean || na === withoutParens || sa === collapsedParens;
      })
    ) {
      return def;
    }
  }

  // 2. Prefix / boundary match for phrases like "FastAPI microservices" or "Google Gemini API"
  for (const def of SKILL_TAXONOMY) {
    const aliasHit = findMatchedAliasInText(clean, def);
    if (aliasHit && (aliasHit.length >= 3 || clean.length <= 8)) {
      return def;
    }
  }

  return undefined;
}

/**
 * Generates a deterministic snake_case canonical identifier for any skill
 * (e.g. "RAG" -> "retrieval_augmented_generation", "React.js" -> "react").
 */
export function getCanonicalId(rawSkill: string): string {
  const resolved = resolveSkillConcept(rawSkill);
  if (resolved) return resolved.canonicalId;
  return normalizeSurfaceToken(rawSkill)
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '');
}

/**
 * Normalizes raw skill or requirement phrases into canonical tokens when possible,
 * stripping noisy suffixes like "project development", "experience", or parenthetical notes.
 */
export function normalizeSkillCanonical(rawSkill: string): string {
  const resolved = resolveSkillConcept(rawSkill);
  if (resolved) return resolved.canonical;

  const clean = rawSkill
    .trim()
    .replace(/\s+(?:project\s+development|development|programming\s+language|language|framework|library|experience|knowledge)$/i, '')
    .trim();

  return clean || rawSkill.trim();
}

export interface BidirectionalConceptMatchResult {
  classification: SkillEvidenceClassification;
  resumeCanonical: string;
  jdCanonical: string;
  canonicalId: string;
  matchedVia: string;
  explanation: string;
}

/**
 * Pure bidirectional concept comparison between a resume term and a JD requirement term.
 * Works identically in both directions (abbreviation <-> full form, alias <-> canonical,
 * spelling variants, contextual equivalents, partial evidence, and related-not-equivalent).
 */
export function compareSkillConcepts(
  resumeTerm: string,
  jdTerm: string
): BidirectionalConceptMatchResult {
  const jdDef = resolveSkillConcept(jdTerm);
  const resDef = resolveSkillConcept(resumeTerm);

  const jdCanon = jdDef?.canonical ?? normalizeSkillCanonical(jdTerm);
  const resCanon = resDef?.canonical ?? normalizeSkillCanonical(resumeTerm);
  const jdId = jdDef?.canonicalId ?? getCanonicalId(jdTerm);
  const resId = resDef?.canonicalId ?? getCanonicalId(resumeTerm);

  // 1. Same canonical concept -> Exact Match or Alias Match
  if (jdId && resId && jdId === resId) {
    const jdSurface = normalizeSurfaceToken(jdTerm);
    const resSurface = normalizeSurfaceToken(resumeTerm);
    if (jdSurface === resSurface) {
      return {
        classification: 'Exact Match',
        resumeCanonical: resCanon,
        jdCanonical: jdCanon,
        canonicalId: jdId,
        matchedVia: resumeTerm.trim(),
        explanation: `"${resumeTerm.trim()}" directly matches "${jdTerm.trim()}".`,
      };
    }
    return {
      classification: 'Alias Match',
      resumeCanonical: resCanon,
      jdCanonical: jdCanon,
      canonicalId: jdId,
      matchedVia: resumeTerm.trim(),
      explanation: `"${resumeTerm.trim()}" and "${jdTerm.trim()}" normalize to the same canonical concept "${jdCanon}".`,
    };
  }

  // 2. Contextual Equivalent (e.g., OpenAI Whisper -> Speech-to-Text, gTTS -> Text-to-Speech, MySQL -> RDBMS)
  if (jdDef && resDef && jdDef.contextualEquivalents) {
    const ctxHit = jdDef.contextualEquivalents.find(
      (c) => c.sourceCanonical.toLowerCase() === resDef.canonical.toLowerCase()
    );
    if (ctxHit) {
      return {
        classification: 'Contextual Equivalent',
        resumeCanonical: resCanon,
        jdCanonical: jdCanon,
        canonicalId: jdId,
        matchedVia: resumeTerm.trim(),
        explanation: ctxHit.note,
      };
    }
  }

  // 3. Partially Supported (e.g., OpenAI Whisper -> OpenAI API, Data Analysis -> Data Science)
  if (jdDef && jdDef.partialEvidenceFrom) {
    for (const rule of jdDef.partialEvidenceFrom) {
      if (
        rule.sourceCanonical &&
        resDef &&
        rule.sourceCanonical.toLowerCase() === resDef.canonical.toLowerCase()
      ) {
        return {
          classification: 'Partially Supported',
          resumeCanonical: resCanon,
          jdCanonical: jdCanon,
          canonicalId: jdId,
          matchedVia: resumeTerm.trim(),
          explanation: rule.note,
        };
      }
      if (rule.phrases && rule.phrases.some((re) => re.test(resumeTerm))) {
        return {
          classification: 'Partially Supported',
          resumeCanonical: resCanon,
          jdCanonical: jdCanon,
          canonicalId: jdId,
          matchedVia: resumeTerm.trim(),
          explanation: rule.note,
        };
      }
    }
  }

  // 4. Related but Not Equivalent (e.g., TensorFlow vs PyTorch, MySQL vs PostgreSQL, React vs Angular)
  if (jdDef && resDef) {
    const isPeer =
      jdDef.relatedNotEquivalent?.some(
        (p) => p.toLowerCase() === resDef.canonical.toLowerCase()
      ) ||
      resDef.relatedNotEquivalent?.some(
        (p) => p.toLowerCase() === jdDef.canonical.toLowerCase()
      );
    if (isPeer) {
      return {
        classification: 'Related but Not Equivalent',
        resumeCanonical: resCanon,
        jdCanonical: jdCanon,
        canonicalId: jdId,
        matchedVia: resumeTerm.trim(),
        explanation: `${resCanon} and ${jdCanon} are peer technologies in the same category, not interchangeable equivalents.`,
      };
    }
  }

  return {
    classification: 'Missing',
    resumeCanonical: resCanon,
    jdCanonical: jdCanon,
    canonicalId: jdId,
    matchedVia: '',
    explanation: `No equivalence between "${resumeTerm.trim()}" and "${jdTerm.trim()}".`,
  };
}

export function classifyRequirementCategory(rawOrCanonical: string): RequirementCategory {
  const resolved = resolveSkillConcept(rawOrCanonical);
  if (resolved) return resolved.requirementCategory;

  const lower = rawOrCanonical.toLowerCase();
  if (/\b(b\.?tech|b\.?e\.?|b\.?sc|m\.?tech|bachelor|master|degree|b\.?com|m\.?com|diploma)\b/i.test(lower)) {
    return 'Educational Qualification';
  }
  if (/\b(certified|certification|icai|chartered accountant|cpa|acca|aws certified)\b/i.test(lower)) {
    return 'Certification';
  }
  if (/\b(years?|experience|internship)\b/i.test(lower)) {
    return 'Work Experience';
  }
  if (/\b(project|portfolio|case study)\b/i.test(lower)) {
    return 'Project Experience';
  }
  if (isSoftOrTransferableSkill(rawOrCanonical)) {
    return 'Soft Skill';
  }
  return 'Technical Skill';
}

export function isSoftOrTransferableSkill(skillName: string): boolean {
  const resolved = resolveSkillConcept(skillName);
  if (resolved) return resolved.category === 'Soft Skills';
  return /\b(communication|leadership|teamwork|team collaboration|problem solving|analytical thinking|time management|interpersonal|adaptability)\b/i.test(
    skillName
  );
}
