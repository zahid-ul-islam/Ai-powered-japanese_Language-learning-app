import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { ExamResult, ExamResultDocument } from '../../schemas/exam-result.schema';
import { SubmitExamDto } from './dto/exam.dto';
import { AiService } from '../ai/ai.service';

@Injectable()
export class ExamsService {
  private readonly logger = new Logger(ExamsService.name);

  constructor(
    @InjectModel(ExamResult.name) private examResultModel: Model<ExamResultDocument>,
    private aiService: AiService,
  ) {}

  async submitExam(userId: string, submitDto: SubmitExamDto) {
    const { examType, level, title, answers, questions, timeSpentSeconds } = submitDto;

    // Grade the exam
    let correctAnswers = 0;
    const gradedAnswers = answers.map((answer) => {
      const question = questions.find((q: any) => q.questionId === answer.questionId);
      const isCorrect = question && answer.userAnswer === question.correctAnswer;
      if (isCorrect) correctAnswers++;

      return {
        questionId: answer.questionId,
        question: question?.question || '',
        options: question?.options || [],
        userAnswer: answer.userAnswer,
        correctAnswer: question?.correctAnswer || 0,
        isCorrect: !!isCorrect,
        explanation: question?.explanation || '',
      };
    });

    const totalQuestions = questions.length;
    const score = totalQuestions > 0 ? Math.round((correctAnswers / totalQuestions) * 100) : 0;
    const passed = score >= 60; // JLPT-style pass threshold

    // Get AI feedback on the overall performance
    let aiFeedback = '';
    try {
      const wrongAnswers = gradedAnswers.filter((a) => !a.isCorrect);
      if (wrongAnswers.length > 0) {
        const feedbackResult = await this.aiService.evaluateAnswer({
          question: `JLPT ${level} ${examType} exam with ${totalQuestions} questions`,
          userAnswer: `Got ${correctAnswers}/${totalQuestions} correct (${score}%). Wrong on: ${wrongAnswers.map((a) => a.question).join('; ')}`,
          feedbackLanguage: undefined,
        });
        aiFeedback = typeof feedbackResult === 'object' ? feedbackResult.feedback || JSON.stringify(feedbackResult) : String(feedbackResult);
      } else {
        aiFeedback = 'Perfect score! Excellent work! You have mastered this material.';
      }
    } catch (err) {
      this.logger.warn(`AI feedback generation failed: ${err.message}`);
      aiFeedback = `You scored ${score}% (${correctAnswers}/${totalQuestions}).`;
    }

    const examResult = await this.examResultModel.create({
      userId: new Types.ObjectId(userId),
      examType,
      level,
      title,
      totalQuestions,
      correctAnswers,
      score,
      timeSpentSeconds: timeSpentSeconds || 0,
      passed,
      answers: gradedAnswers,
      aiFeedback,
    });

    this.logger.log(`Exam submitted: ${title} - Score: ${score}% for user ${userId}`);

    return {
      examResultId: examResult._id,
      score,
      totalQuestions,
      correctAnswers,
      passed,
      aiFeedback,
      answers: gradedAnswers,
    };
  }

  async getExamHistory(userId: string, filters: {
    examType?: string;
    level?: string;
    page?: number;
    limit?: number;
  }) {
    const { examType, level, page = 1, limit = 20 } = filters;
    const query: any = { userId: new Types.ObjectId(userId) };

    if (examType) query.examType = examType;
    if (level) query.level = level;

    const [results, total] = await Promise.all([
      this.examResultModel
        .find(query)
        .select('-answers')
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .exec(),
      this.examResultModel.countDocuments(query),
    ]);

    return {
      results,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async getExamResult(userId: string, examResultId: string) {
    const result = await this.examResultModel
      .findOne({ _id: examResultId, userId: new Types.ObjectId(userId) })
      .exec();
    if (!result) {
      throw new NotFoundException('Exam result not found');
    }
    return result;
  }

  async getExamStats(userId: string) {
    const results = await this.examResultModel
      .find({ userId: new Types.ObjectId(userId) })
      .exec();

    const totalExams = results.length;
    const averageScore = totalExams > 0
      ? Math.round(results.reduce((sum, r) => sum + r.score, 0) / totalExams)
      : 0;
    const passRate = totalExams > 0
      ? Math.round((results.filter((r) => r.passed).length / totalExams) * 100)
      : 0;

    // Group by level
    const byLevel: Record<string, { count: number; avgScore: number }> = {};
    for (const result of results) {
      if (!byLevel[result.level]) {
        byLevel[result.level] = { count: 0, avgScore: 0 };
      }
      byLevel[result.level].count += 1;
      byLevel[result.level].avgScore += result.score;
    }
    for (const level of Object.keys(byLevel)) {
      byLevel[level].avgScore = Math.round(byLevel[level].avgScore / byLevel[level].count);
    }

    return { totalExams, averageScore, passRate, byLevel };
  }
}
