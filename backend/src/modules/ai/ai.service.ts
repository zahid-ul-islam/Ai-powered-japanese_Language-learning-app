import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { OpenRouter } from '@openrouter/sdk';
import { ChatHistory, ChatHistoryDocument } from '../../schemas/chat-history.schema';
import {
  TranslateDto,
  GenerateExamDto,
  EvaluateAnswerDto,
  GrammarExplainDto,
  SpeakingPracticeDto,
  ReadingPracticeDto,
} from './dto';

@Injectable()
export class AiService {
  private readonly logger = new Logger(AiService.name);
  private readonly openrouter: OpenRouter;

  constructor(
    private configService: ConfigService,
    @InjectModel(ChatHistory.name) private chatHistoryModel: Model<ChatHistoryDocument>,
  ) {
    this.openrouter = new OpenRouter({
      apiKey: this.configService.get<string>('OPENROUTER_API_KEY'),
    });
    this.logger.log('AI Service initialized with OpenRouter SDK (DeepSeek v4 Flash)');
  }

  // ─── Core AI Request ───────────────────────────────────────
  private async sendToAi(
    systemPrompt: string,
    userMessage: string,
    history: Array<{ role: string; content: string }> = [],
  ): Promise<string> {
    try {
      const messages = [
        { role: 'system' as const, content: systemPrompt },
        ...history.map((m) => ({
          role: m.role as 'user' | 'assistant',
          content: m.content,
        })),
        { role: 'user' as const, content: userMessage },
      ];

      const stream = await this.openrouter.chat.send({
        chatRequest: {
          model: 'deepseek/deepseek-v4-flash:free',
          messages: messages as any,
          stream: true,
        },
      });

      let fullResponse = '';
      for await (const chunk of stream) {
        const content = chunk.choices[0]?.delta?.content;
        if (content) {
          fullResponse += content;
        }

        if (chunk.usage && chunk.usage.completionTokensDetails?.reasoningTokens) {
          this.logger.debug(
            `Reasoning tokens used: ${chunk.usage.completionTokensDetails.reasoningTokens}`,
          );
        }
      }

      return fullResponse;
    } catch (error) {
      this.logger.error(`AI request failed: ${error.message}`);
      throw error;
    }
  }

  // ─── Chat with AI Tutor ────────────────────────────────────
  async chat(
    userId: string,
    message: string,
    sessionId?: string,
    sessionType: string = 'tutor',
  ) {
    // Load or create chat session
    let chatHistory: ChatHistoryDocument | null = null;

    if (sessionId) {
      chatHistory = await this.chatHistoryModel.findById(sessionId).exec();
    }

    if (!chatHistory) {
      chatHistory = await this.chatHistoryModel.create({
        userId: new Types.ObjectId(userId),
        sessionTitle: message.substring(0, 60) + (message.length > 60 ? '...' : ''),
        sessionType,
        messages: [],
      });
    }

    const systemPrompt = this.getSystemPrompt(sessionType);

    // Get conversation history (last 20 messages for context)
    const history = chatHistory.messages.slice(-20).map((m) => ({
      role: m.role,
      content: m.content,
    }));

    const aiResponse = await this.sendToAi(systemPrompt, message, history);

    // Save messages to history
    chatHistory.messages.push(
      { role: 'user', content: message, timestamp: new Date() },
      { role: 'assistant', content: aiResponse, timestamp: new Date() },
    );
    await chatHistory.save();

    return {
      sessionId: chatHistory._id,
      response: aiResponse,
      sessionType,
    };
  }

  // ─── Translation (EN ↔ BN ↔ JA) ───────────────────────────
  async translate(dto: TranslateDto) {
    const languageNames: Record<string, string> = {
      en: 'English',
      bn: 'Bangla (Bengali)',
      ja: 'Japanese',
    };

    const systemPrompt = `You are a professional translator specializing in Japanese, English, and Bangla (Bengali).
Translate the given text accurately and naturally.
If translating to/from Japanese, also provide:
- Romaji reading (if Japanese output)
- Brief grammar notes when relevant
Always respond in JSON format:
{
  "translation": "translated text",
  "romaji": "romaji reading (if applicable)",
  "notes": "brief notes about the translation"
}`;

    const userMessage = `Translate from ${languageNames[dto.fromLanguage]} to ${languageNames[dto.toLanguage]}:\n"${dto.text}"`;

    const response = await this.sendToAi(systemPrompt, userMessage);

    try {
      // Try to parse JSON response
      const jsonMatch = response.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        return JSON.parse(jsonMatch[0]);
      }
    } catch {
      // fallback
    }

    return {
      translation: response,
      romaji: null,
      notes: null,
    };
  }

  // ─── Generate Exam / Quiz ─────────────────────────────────
  async generateExam(dto: GenerateExamDto) {
    const questionCount = dto.questionCount || 10;
    const examType = dto.examType || 'mixed';

    const systemPrompt = `You are a JLPT exam preparation expert.
Generate a ${examType.replace('_', ' ')} for JLPT ${dto.level} level.
${dto.focusArea ? `Focus area: ${dto.focusArea}` : ''}

IMPORTANT: Respond ONLY with valid JSON in this exact format:
{
  "title": "Exam title",
  "examType": "${examType}",
  "level": "${dto.level}",
  "questions": [
    {
      "questionId": 1,
      "question": "Question text (include Japanese where appropriate)",
      "options": ["Option A", "Option B", "Option C", "Option D"],
      "correctAnswer": 0,
      "explanation": "Brief explanation in English",
      "explanationBn": "Brief explanation in Bangla"
    }
  ]
}

Generate exactly ${questionCount} questions. correctAnswer is the 0-based index of the correct option.
Make questions appropriate for JLPT ${dto.level} level.
Include a mix of difficulty within the level.`;

    const response = await this.sendToAi(systemPrompt, `Generate ${questionCount} ${examType} questions for JLPT ${dto.level}`);

    try {
      const jsonMatch = response.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        return JSON.parse(jsonMatch[0]);
      }
    } catch (error) {
      this.logger.error('Failed to parse exam JSON:', error.message);
    }

    return { raw: response, error: 'Failed to parse structured exam data' };
  }

  // ─── AI Marking / Answer Evaluation ───────────────────────
  async evaluateAnswer(dto: EvaluateAnswerDto) {
    const feedbackLang = dto.feedbackLanguage === 'bn' ? 'Bangla (Bengali)' : 'English';

    const systemPrompt = `You are a strict but encouraging Japanese language teacher.
Evaluate the student's answer and provide detailed feedback.
Provide feedback in ${feedbackLang}.

IMPORTANT: Respond ONLY with valid JSON:
{
  "isCorrect": true/false,
  "score": 0-100,
  "feedback": "Detailed feedback in ${feedbackLang}",
  "correction": "Corrected answer if wrong, or null",
  "grammarNotes": "Any relevant grammar points",
  "encouragement": "A brief encouraging message"
}`;

    const userMessage = `Question: ${dto.question}
Student's Answer: ${dto.userAnswer}
${dto.correctAnswer ? `Expected Answer: ${dto.correctAnswer}` : ''}`;

    const response = await this.sendToAi(systemPrompt, userMessage);

    try {
      const jsonMatch = response.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        return JSON.parse(jsonMatch[0]);
      }
    } catch {
      // fallback
    }

    return {
      isCorrect: false,
      score: 0,
      feedback: response,
      correction: null,
      grammarNotes: null,
      encouragement: 'Keep practicing!',
    };
  }

  // ─── Grammar Explanation ──────────────────────────────────
  async explainGrammar(dto: GrammarExplainDto) {
    const lang = dto.explainInLanguage === 'bn' ? 'Bangla (Bengali)' : 'English';
    const level = dto.level || 'N5';

    const systemPrompt = `You are a Japanese grammar expert teacher.
Explain the grammar topic clearly for a JLPT ${level} student.
Provide the explanation in ${lang}.

IMPORTANT: Respond ONLY with valid JSON:
{
  "topic": "Grammar topic name",
  "level": "${level}",
  "explanation": "Clear explanation in ${lang}",
  "structure": "Grammar structure/pattern",
  "examples": [
    {
      "japanese": "Japanese sentence",
      "romaji": "Romaji reading",
      "translation": "Translation in ${lang}"
    }
  ],
  "commonMistakes": ["List of common mistakes"],
  "practice": [
    {
      "question": "Practice question",
      "answer": "Expected answer"
    }
  ]
}`;

    const response = await this.sendToAi(systemPrompt, `Explain: ${dto.topic}`);

    try {
      const jsonMatch = response.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        return JSON.parse(jsonMatch[0]);
      }
    } catch {
      // fallback
    }

    return { explanation: response };
  }

  // ─── Speaking Practice ────────────────────────────────────
  async generateSpeakingPractice(dto: SpeakingPracticeDto) {
    const level = dto.level || 'N5';

    const systemPrompt = `You are a Japanese conversation practice partner.
Create a realistic conversation scenario for JLPT ${level} level students.

IMPORTANT: Respond ONLY with valid JSON:
{
  "scenario": "Scenario description",
  "level": "${level}",
  "dialogue": [
    {
      "speaker": "Partner",
      "japanese": "Japanese text",
      "romaji": "Romaji reading",
      "english": "English translation",
      "bangla": "Bangla translation"
    },
    {
      "speaker": "Student",
      "prompt": "What the student should try to say",
      "hints": ["Hint 1", "Hint 2"],
      "expectedResponse": "Expected Japanese response",
      "romaji": "Romaji reading"
    }
  ],
  "vocabulary": [
    {
      "word": "Japanese word",
      "reading": "Reading",
      "meaning": "English meaning"
    }
  ],
  "tips": ["Speaking tips for this scenario"]
}`;

    const response = await this.sendToAi(
      systemPrompt,
      `Create a speaking practice for this scenario: ${dto.scenario}`,
    );

    try {
      const jsonMatch = response.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        return JSON.parse(jsonMatch[0]);
      }
    } catch {
      // fallback
    }

    return { raw: response };
  }

  // ─── Reading Practice ─────────────────────────────────────
  async generateReadingPractice(dto: ReadingPracticeDto) {
    const level = dto.level || 'N5';
    const topic = dto.topic || 'Daily life';

    const systemPrompt = `You are a Japanese reading comprehension expert.
Create a reading passage with questions for JLPT ${level} level.

IMPORTANT: Respond ONLY with valid JSON:
{
  "title": "Passage title",
  "level": "${level}",
  "passage": "Japanese reading passage (use kanji appropriate for ${level})",
  "passageRomaji": "Full romaji reading",
  "passageTranslationEn": "English translation",
  "passageTranslationBn": "Bangla translation",
  "vocabulary": [
    {
      "word": "Key word",
      "reading": "Reading",
      "meaningEn": "English meaning",
      "meaningBn": "Bangla meaning"
    }
  ],
  "questions": [
    {
      "questionId": 1,
      "question": "Comprehension question in Japanese",
      "questionEn": "Question in English",
      "options": ["Option A", "Option B", "Option C", "Option D"],
      "correctAnswer": 0,
      "explanation": "Explanation"
    }
  ]
}`;

    const response = await this.sendToAi(
      systemPrompt,
      `Create a reading practice about: ${topic}`,
    );

    try {
      const jsonMatch = response.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        return JSON.parse(jsonMatch[0]);
      }
    } catch {
      // fallback
    }

    return { raw: response };
  }

  // ─── Get Chat History ─────────────────────────────────────
  async getChatSessions(userId: string) {
    return this.chatHistoryModel
      .find({ userId: new Types.ObjectId(userId), isActive: true })
      .select('sessionTitle sessionType createdAt updatedAt')
      .sort({ updatedAt: -1 })
      .limit(50)
      .exec();
  }

  async getChatSession(userId: string, sessionId: string) {
    return this.chatHistoryModel
      .findOne({ _id: sessionId, userId: new Types.ObjectId(userId) })
      .exec();
  }

  async deleteChatSession(userId: string, sessionId: string) {
    return this.chatHistoryModel
      .findOneAndUpdate(
        { _id: sessionId, userId: new Types.ObjectId(userId) },
        { isActive: false },
      )
      .exec();
  }

  // ─── System Prompts by Session Type ───────────────────────
  private getSystemPrompt(sessionType: string): string {
    const prompts: Record<string, string> = {
      tutor: `You are SenseiAI, a friendly and knowledgeable Japanese language tutor.
You help students learn Japanese for studying in Japan.
- Always provide romaji readings for Japanese text
- Give explanations in both English and Bangla when possible
- Be encouraging but accurate with corrections
- Use examples from real-life scenarios in Japan (university, daily life, part-time jobs)
- Adapt your teaching to the student's level
- When the student makes mistakes, explain why gently`,

      translation: `You are a professional Japanese-English-Bangla translator.
- Provide accurate translations between Japanese, English, and Bangla
- Include romaji for Japanese text
- Note any cultural context or nuances
- Explain grammar structures used in the translation`,

      grammar: `You are a Japanese grammar expert.
- Explain grammar points clearly with examples
- Provide explanations in English and Bangla
- Show the structure/pattern clearly
- Give multiple example sentences at different difficulty levels
- Point out common mistakes students make`,

      conversation: `You are a Japanese conversation practice partner.
- Simulate realistic conversations a student would have in Japan
- Use appropriate formality levels (casual, polite, formal)
- Correct the student's Japanese gently
- Provide vocabulary and phrases relevant to the scenario
- Help with pronunciation tips using romaji`,

      exam_help: `You are a JLPT exam preparation specialist.
- Help students prepare for JLPT exams (N5 to N1)
- Provide exam strategies and tips
- Generate practice questions similar to real JLPT format
- Explain answers thoroughly in English and Bangla
- Focus on common exam patterns and tricky questions`,
    };

    return prompts[sessionType] || prompts['tutor'];
  }
}
