import { Injectable } from '@nestjs/common';
import { FetchClient, LLMClient } from 'coze-coding-dev-sdk';
import { getSupabaseClient } from '@/storage/database/supabase-client';

interface NoteContent {
  title: string;
  cover: string;
  content: string;
  tags: string[];
}

export interface AnalysisResult {
  title_analysis: {
    score: number;
    suggestions: string[];
  };
  cover_analysis: {
    score: number;
    suggestions: string[];
  };
  content_analysis: {
    score: number;
    structure: string;
    suggestions: string[];
  };
  tag_analysis: {
    score: number;
    tags: string[];
    suggestions: string[];
  };
}

@Injectable()
export class AnalysisService {
  /**
   * 获取笔记内容
   */
  async fetchNoteContent(
    fetchClient: FetchClient,
    input: string
  ): Promise<NoteContent> {
    // 如果是 URL，抓取页面内容
    if (input.startsWith('http')) {
      const response = await fetchClient.fetch(input);
      
      // 提取文本内容
      const textContent = response.content
        .filter(item => item.type === 'text')
        .map(item => item.text)
        .join('\n');

      // 提取封面图片
      const coverImage = response.content
        .filter(item => item.type === 'image')
        .map(item => item.image?.display_url || '')[0];

      return {
        title: response.title || '未知标题',
        cover: coverImage,
        content: textContent,
        tags: this.extractTags(textContent)
      };
    }

    // 如果是关键词，构造模拟内容（实际场景中可调用搜索 API）
    return {
      title: `关键词: ${input}`,
      cover: '',
      content: input,
      tags: [input]
    };
  }

  /**
   * 提取标签
   */
  private extractTags(content: string): string[] {
    const tagRegex = /#(\S+)/g;
    const matches = content.match(tagRegex);
    return matches ? matches.map(tag => tag.replace('#', '')) : [];
  }

  /**
   * AI 分析笔记
   */
  async analyzeWithAI(
    llmClient: LLMClient,
    noteContent: NoteContent
  ): Promise<AnalysisResult> {
    const systemPrompt = `你是一位小红书爆款笔记分析专家。请从以下维度分析笔记的爆款因素：

1. 标题分析（0-100分）：
   - 是否包含吸引人的关键词
   - 是否有悬念或好奇心触发点
   - 长度是否适中

2. 封面分析（0-100分）：
   - 视觉吸引力
   - 色彩搭配
   - 信息量

3. 内容结构分析（0-100分）：
   - 开头是否吸引人
   - 段落结构是否清晰
   - 是否有互动引导

4. 标签分析（0-100分）：
   - 标签数量是否合适
   - 是否包含热门标签
   - 标签与内容的相关性

请返回JSON格式的分析结果，包含每个维度的分数和具体建议。`;

    const userPrompt = `请分析以下小红书笔记：

标题：${noteContent.title}
封面：${noteContent.cover ? '有封面' : '无封面'}
内容：${noteContent.content}
标签：${noteContent.tags.join(', ')}

请返回JSON格式的分析结果：
{
  "title_analysis": {
    "score": <0-100>,
    "suggestions": ["建议1", "建议2"]
  },
  "cover_analysis": {
    "score": <0-100>,
    "suggestions": ["建议1", "建议2"]
  },
  "content_analysis": {
    "score": <0-100>,
    "structure": "内容结构描述",
    "suggestions": ["建议1", "建议2"]
  },
  "tag_analysis": {
    "score": <0-100>,
    "tags": ["标签1", "标签2"],
    "suggestions": ["建议1", "建议2"]
  }
}`;

    const messages = [
      { role: 'system' as const, content: systemPrompt },
      { role: 'user' as const, content: userPrompt }
    ];

    try {
      const response = await llmClient.invoke(messages, {
        model: 'doubao-seed-2-0-pro-260215',
        temperature: 0.7
      });

      // 解析 JSON 结果
      const jsonMatch = response.content.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        return JSON.parse(jsonMatch[0]);
      }

      // 如果解析失败，返回默认结果
      return this.getDefaultAnalysis();
    } catch (error) {
      console.error('AI 分析失败:', error);
      return this.getDefaultAnalysis();
    }
  }

  /**
   * 对比多个笔记
   */
  async compareWithAI(
    llmClient: LLMClient,
    notesContent: NoteContent[]
  ) {
    const systemPrompt = `你是一位小红书爆款笔记对比分析专家。请分析多个笔记的共同规律和差异点。`;

    const userPrompt = `请对比分析以下 ${notesContent.length} 个笔记：

${notesContent.map((note, i) => `
笔记 ${i + 1}：
标题：${note.title}
内容：${note.content}
标签：${note.tags.join(', ')}
`).join('\n')}

请返回JSON格式的对比结果：
{
  "common_patterns": ["共同规律1", "共同规律2"],
  "key_differences": ["关键差异1", "关键差异2"],
  "best_practices": ["最佳实践1", "最佳实践2"]
}`;

    const messages = [
      { role: 'system' as const, content: systemPrompt },
      { role: 'user' as const, content: userPrompt }
    ];

    try {
      const response = await llmClient.invoke(messages, {
        model: 'doubao-seed-2-0-pro-260215',
        temperature: 0.7
      });

      const jsonMatch = response.content.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        return JSON.parse(jsonMatch[0]);
      }

      return {
        common_patterns: [],
        key_differences: [],
        best_practices: []
      };
    } catch (error) {
      console.error('对比分析失败:', error);
      return {
        common_patterns: [],
        key_differences: [],
        best_practices: []
      };
    }
  }

  /**
   * 计算总分
   */
  calculateTotalScore(result: AnalysisResult): number {
    const scores = [
      result.title_analysis.score,
      result.cover_analysis.score,
      result.content_analysis.score,
      result.tag_analysis.score
    ];
    return Math.round(scores.reduce((a, b) => a + b, 0) / scores.length);
  }

  /**
   * 保存分析历史
   */
  async saveHistory(data: {
    note_url: string;
    note_title: string;
    note_cover: string;
    analysis_result: AnalysisResult;
    total_score: number;
  }) {
    const client = getSupabaseClient();
    const { error } = await client.from('analysis_history').insert(data);
    
    if (error) {
      console.error('保存历史失败:', error);
    }
  }

  /**
   * 保存对比记录
   */
  async saveComparison(data: {
    note_urls: string[];
    comparison_result: any;
  }) {
    const client = getSupabaseClient();
    const { error } = await client.from('note_comparison').insert(data);
    
    if (error) {
      console.error('保存对比记录失败:', error);
    }
  }

  /**
   * 获取默认分析结果
   */
  private getDefaultAnalysis(): AnalysisResult {
    return {
      title_analysis: {
        score: 60,
        suggestions: ['标题可以更具吸引力', '可以增加悬念元素']
      },
      cover_analysis: {
        score: 60,
        suggestions: ['封面可以更鲜艳', '建议添加文字说明']
      },
      content_analysis: {
        score: 60,
        structure: '内容结构清晰，段落分明',
        suggestions: ['开头可以更吸引人', '可以增加互动引导']
      },
      tag_analysis: {
        score: 60,
        tags: [],
        suggestions: ['建议添加热门标签', '标签与内容相关']
      }
    };
  }
}