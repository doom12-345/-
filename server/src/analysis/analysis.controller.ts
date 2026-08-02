import { Controller, Post, Body, Headers } from '@nestjs/common';
import { AnalysisService } from './analysis.service';
import { HeaderUtils, FetchClient, Config, LLMClient } from 'coze-coding-dev-sdk';

@Controller('analysis')
export class AnalysisController {
  constructor(private readonly analysisService: AnalysisService) {}

  /**
   * 分析单个笔记
   */
  @Post('analyze')
  async analyzeNote(
    @Body() body: { input: string },
    @Headers() headers: Record<string, string>
  ) {
    const customHeaders = HeaderUtils.extractForwardHeaders(headers);
    const config = new Config();
    
    // 1. 获取笔记内容
    const fetchClient = new FetchClient(config, customHeaders);
    const noteContent = await this.analysisService.fetchNoteContent(
      fetchClient,
      body.input
    );

    // 2. AI 分析
    const llmClient = new LLMClient(config, customHeaders);
    const analysisResult = await this.analysisService.analyzeWithAI(
      llmClient,
      noteContent
    );

    // 3. 计算总分
    const totalScore = this.analysisService.calculateTotalScore(analysisResult);

    // 4. 保存历史记录
    await this.analysisService.saveHistory({
      note_url: body.input,
      note_title: noteContent.title,
      note_cover: noteContent.cover,
      analysis_result: analysisResult,
      total_score: totalScore
    });

    return {
      code: 200,
      msg: '分析成功',
      data: {
        analysis_result: analysisResult,
        total_score: totalScore
      }
    };
  }

  /**
   * 对比多个笔记
   */
  @Post('compare')
  async compareNotes(
    @Body() body: { urls: string[] },
    @Headers() headers: Record<string, string>
  ) {
    const customHeaders = HeaderUtils.extractForwardHeaders(headers);
    const config = new Config();
    
    // 1. 获取所有笔记内容
    const fetchClient = new FetchClient(config, customHeaders);
    const notesContent = await Promise.all(
      body.urls.map(url => 
        this.analysisService.fetchNoteContent(fetchClient, url)
      )
    );

    // 2. AI 对比分析
    const llmClient = new LLMClient(config, customHeaders);
    const comparisonResult = await this.analysisService.compareWithAI(
      llmClient,
      notesContent
    );

    // 3. 保存对比记录
    await this.analysisService.saveComparison({
      note_urls: body.urls,
      comparison_result: comparisonResult
    });

    return {
      code: 200,
      msg: '对比分析成功',
      data: comparisonResult
    };
  }
}