import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI } from '@google/genai';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const app = express();
app.use(express.json({ limit: '10mb' }));

// Initialize GoogleGenAI client with server-side API key
const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY || '',
  httpOptions: { headers: { 'User-Agent': 'aistudio-build' } }
});

// API Routes
app.post('/api/gemini/generate', async (req, res) => {
  try {
    const { prompt, model = 'gemini-helium', systemInstruction, thinkingLevel } = req.body;
    
    if (!prompt) {
      return res.status(400).json({ error: 'Prompt is required' });
    }

    const config: any = {};
    if (thinkingLevel && ['minimal', 'low', 'medium', 'high', 'xhigh'].includes(thinkingLevel)) {
      config.thinking_level = thinkingLevel;
    }

    const interaction = await ai.interactions.create({
      model: model,
      input: prompt,
      system_instruction: systemInstruction || 'You are OmniMind, an advanced, helpful AI assistant built into OmniMind AI Studio. Provide accurate, clear, and well-formatted responses.',
      generation_config: config,
      store: false,
    });

    res.json({
      output: interaction.output_text || '',
      steps: interaction.steps || []
    });
  } catch (error: any) {
    console.error('Gemini API Error:', error);
    res.status(500).json({ error: error.message || 'Internal Server Error' });
  }
});

// Flashcards generator endpoint
app.post('/api/gemini/flashcards', async (req, res) => {
  try {
    const { topic, count = 5 } = req.body;
    if (!topic) {
      return res.status(400).json({ error: 'Topic is required' });
    }

    const prompt = `Generate ${count} educational flashcards for the topic: "${topic}". Return valid JSON array of objects with keys "question" and "answer".`;

    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      input: prompt,
      system_instruction: 'You are an expert educator. Output strictly valid JSON array without markdown formatting if possible, or inside a clean json codeblock.',
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              question: { type: 'string' },
              answer: { type: 'string' }
            },
            required: ['question', 'answer']
          }
        }
      },
      store: false,
    });

    let rawText = interaction.output_text?.trim() || '[]';
    // Clean markdown code blocks if present
    if (rawText.startsWith('```')) {
      rawText = rawText.replace(/^```json?\s*/, '').replace(/\s*```$/, '');
    }
    const flashcards = JSON.parse(rawText);
    res.json({ flashcards });
  } catch (error: any) {
    console.error('Flashcards API Error:', error);
    res.status(500).json({ error: error.message || 'Failed to generate flashcards' });
  }
});

// Translation & Language Tutor endpoint
app.post('/api/gemini/translate', async (req, res) => {
  try {
    const { text, targetLanguage } = req.body;
    if (!text || !targetLanguage) {
      return res.status(400).json({ error: 'Text and targetLanguage are required' });
    }

    const prompt = `Translate the following text into ${targetLanguage}. Also provide pronunciation tips and a grammatical breakdown if helpful. Return as JSON with keys "translation", "pronunciation", and "breakdown".`;

    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      input: prompt,
      system_instruction: 'You are a professional polyglot translator and language tutor.',
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            translation: { type: 'string' },
            pronunciation: { type: 'string' },
            breakdown: { type: 'string' }
          },
          required: ['translation', 'pronunciation', 'breakdown']
        }
      },
      store: false,
    });

    let rawText = interaction.output_text?.trim() || '{}';
    if (rawText.startsWith('```')) {
      rawText = rawText.replace(/^```json?\s*/, '').replace(/\s*```$/, '');
    }
    const result = JSON.parse(rawText);
    res.json(result);
  } catch (error: any) {
    console.error('Translation API Error:', error);
    res.status(500).json({ error: error.message || 'Translation failed' });
  }
});

// Setup Vite middleware in development or serve static in production
async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: process.env.DISABLE_HMR !== 'true' },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  const PORT = Number(process.env.PORT || 3000);
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
