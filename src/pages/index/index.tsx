import { useState } from 'react';
import { View, Text, ScrollView } from '@tarojs/components';
import Taro from '@tarojs/taro';
import { Network } from '@/network';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Sparkles, TrendingUp, Target, Hash, Info } from 'lucide-react-taro';
import './index.css';

interface AnalysisResult {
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

const IndexPage = () => {
  const [inputValue, setInputValue] = useState('');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisResult, setAnalysisResult] = useState<AnalysisResult | null>(null);
  const [totalScore, setTotalScore] = useState(0);
  const [compareUrls, setCompareUrls] = useState<string[]>(['', '', '']);
  const [isComparing, setIsComparing] = useState(false);

  // 分析单个笔记
  const handleAnalyze = async () => {
    if (!inputValue.trim()) {
      Taro.showToast({ title: '请输入笔记链接或关键词', icon: 'none' });
      return;
    }

    setIsAnalyzing(true);
    try {
      const res = await Network.request({
        url: '/api/analysis/analyze',
        method: 'POST',
        data: { input: inputValue }
      });
      
      console.log('分析结果:', res.data);
      
      if (res.data?.code === 200) {
        setAnalysisResult(res.data.data.analysis_result);
        setTotalScore(res.data.data.total_score);
        Taro.showToast({ title: '分析完成', icon: 'success' });
      } else {
        throw new Error(res.data?.msg || '分析失败');
      }
    } catch (error: any) {
      console.error('分析失败:', error);
      Taro.showToast({ title: error.message || '分析失败', icon: 'none' });
    } finally {
      setIsAnalyzing(false);
    }
  };

  // 对比多个笔记
  const handleCompare = async () => {
    const validUrls = compareUrls.filter(url => url.trim());
    if (validUrls.length < 2) {
      Taro.showToast({ title: '请至少输入2个笔记链接', icon: 'none' });
      return;
    }

    setIsComparing(true);
    try {
      const res = await Network.request({
        url: '/api/analysis/compare',
        method: 'POST',
        data: { urls: validUrls }
      });

      if (res.data?.code === 200) {
        Taro.showToast({ title: '对比分析完成', icon: 'success' });
      } else {
        throw new Error(res.data?.msg || '对比分析失败');
      }
    } catch (error: any) {
      console.error('对比失败:', error);
      Taro.showToast({ title: error.message || '对比失败', icon: 'none' });
    } finally {
      setIsComparing(false);
    }
  };

  // 更新对比链接
  const updateCompareUrl = (index: number, value: string) => {
    const newUrls = [...compareUrls];
    newUrls[index] = value;
    setCompareUrls(newUrls);
  };

  // 获取分数颜色
  const getScoreColor = (score: number) => {
    if (score >= 80) return 'text-[#52C41A]';
    if (score >= 60) return 'text-[#FA8C16]';
    return 'text-[#F5222D]';
  };

  return (
    <View className="min-h-screen bg-gray-50">
      <ScrollView scrollY className="h-screen">
        <View className="px-4 py-6">
          {/* 标题 */}
          <View className="mb-6">
            <Text className="block text-2xl font-bold text-gray-900 mb-2">
              小红书爆款分析
            </Text>
            <Text className="block text-sm text-gray-400">
              智能分析笔记爆款因素，提供优化建议
            </Text>
          </View>

          {/* 功能切换标签页 */}
          <Tabs defaultValue="single" className="w-full">
            <TabsList className="w-full mb-4">
              <TabsTrigger value="single" className="flex-1">
                单笔记分析
              </TabsTrigger>
              <TabsTrigger value="compare" className="flex-1">
                多笔记对比
              </TabsTrigger>
            </TabsList>

            {/* 单笔记分析 */}
            <TabsContent value="single">
              {/* 输入区 */}
              <Card className="mb-4">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Sparkles size={20} color="#FF2442" />
                    <Text>输入笔记链接或关键词</Text>
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <View className="flex flex-col gap-3">
                    <View className="bg-gray-50 rounded-xl px-4 py-3">
                      <Input
                        className="w-full bg-transparent"
                        placeholder="粘贴小红书笔记链接或输入关键词"
                        value={inputValue}
                        onInput={(e) => setInputValue(e.detail.value)}
                      />
                    </View>
                    <Button
                      className="w-full bg-[#FF2442] text-white"
                      onClick={handleAnalyze}
                      disabled={isAnalyzing}
                    >
                      {isAnalyzing ? '分析中...' : '开始分析'}
                    </Button>
                  </View>
                </CardContent>
              </Card>

              {/* 分析结果 */}
              {analysisResult && (
                <View className="space-y-4">
                  {/* 总分卡片 */}
                  <Card className="bg-gradient-to-r from-[#FF2442] to-[#FF6B81]">
                    <CardContent className="pt-6">
                      <View className="flex items-center justify-between">
                        <View>
                          <Text className="block text-white text-sm mb-1">
                            爆款预测分数
                          </Text>
                          <Text className="block text-white text-4xl font-bold">
                            {totalScore}
                          </Text>
                        </View>
                        <View className="w-24 h-24">
                          <Progress value={totalScore} className="w-full h-full" />
                        </View>
                      </View>
                    </CardContent>
                  </Card>

                  {/* 标题分析 */}
                  <Card>
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2">
                        <Target size={18} color="#1890FF" />
                        <Text>标题分析</Text>
                        <Text className={`ml-auto text-lg font-bold ${getScoreColor(analysisResult.title_analysis.score)}`}>
                          {analysisResult.title_analysis.score}分
                        </Text>
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <View className="space-y-2">
                        {analysisResult.title_analysis.suggestions.map((suggestion, index) => (
                          <View key={index} className="flex items-start gap-2">
                            <Info size={16} className="text-gray-400 mt-1" color="#A3A3A3" />
                            <Text className="block text-sm text-gray-600">{suggestion}</Text>
                          </View>
                        ))}
                      </View>
                    </CardContent>
                  </Card>

                  {/* 封面分析 */}
                  <Card>
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2">
                        <TrendingUp size={18} color="#1890FF" />
                        <Text>封面分析</Text>
                        <Text className={`ml-auto text-lg font-bold ${getScoreColor(analysisResult.cover_analysis.score)}`}>
                          {analysisResult.cover_analysis.score}分
                        </Text>
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <View className="space-y-2">
                        {analysisResult.cover_analysis.suggestions.map((suggestion, index) => (
                          <View key={index} className="flex items-start gap-2">
                            <Info size={16} className="text-gray-400 mt-1" color="#A3A3A3" />
                            <Text className="block text-sm text-gray-600">{suggestion}</Text>
                          </View>
                        ))}
                      </View>
                    </CardContent>
                  </Card>

                  {/* 内容分析 */}
                  <Card>
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2">
                        <TrendingUp size={18} color="#1890FF" />
                        <Text>内容结构分析</Text>
                        <Text className={`ml-auto text-lg font-bold ${getScoreColor(analysisResult.content_analysis.score)}`}>
                          {analysisResult.content_analysis.score}分
                        </Text>
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <Text className="block text-sm text-gray-600 mb-3">
                        {analysisResult.content_analysis.structure}
                      </Text>
                      <View className="space-y-2">
                        {analysisResult.content_analysis.suggestions.map((suggestion, index) => (
                          <View key={index} className="flex items-start gap-2">
                            <Info size={16} className="text-gray-400 mt-1" color="#A3A3A3" />
                            <Text className="block text-sm text-gray-600">{suggestion}</Text>
                          </View>
                        ))}
                      </View>
                    </CardContent>
                  </Card>

                  {/* 标签分析 */}
                  <Card>
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2">
                        <Hash size={18} color="#1890FF" />
                        <Text>标签分析</Text>
                        <Text className={`ml-auto text-lg font-bold ${getScoreColor(analysisResult.tag_analysis.score)}`}>
                          {analysisResult.tag_analysis.score}分
                        </Text>
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <View className="flex flex-wrap gap-2 mb-3">
                        {analysisResult.tag_analysis.tags.map((tag, index) => (
                          <Badge key={index} variant="outline" className="px-3 py-1">
                            #{tag}
                          </Badge>
                        ))}
                      </View>
                      <View className="space-y-2">
                        {analysisResult.tag_analysis.suggestions.map((suggestion, index) => (
                          <View key={index} className="flex items-start gap-2">
                            <Info size={16} className="text-gray-400 mt-1" color="#A3A3A3" />
                            <Text className="block text-sm text-gray-600">{suggestion}</Text>
                          </View>
                        ))}
                      </View>
                    </CardContent>
                  </Card>
                </View>
              )}
            </TabsContent>

            {/* 多笔记对比 */}
            <TabsContent value="compare">
              <Card className="mb-4">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <TrendingUp size={20} color="#FF2442" />
                    <Text>对比多个笔记</Text>
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <View className="space-y-3">
                    {compareUrls.map((url, index) => (
                      <View key={index} className="bg-gray-50 rounded-xl px-4 py-3">
                        <Input
                          className="w-full bg-transparent"
                          placeholder={`笔记链接 ${index + 1}`}
                          value={url}
                          onInput={(e) => updateCompareUrl(index, e.detail.value)}
                        />
                      </View>
                    ))}
                    <Button
                      className="w-full bg-[#FF2442] text-white"
                      onClick={handleCompare}
                      disabled={isComparing}
                    >
                      {isComparing ? '对比中...' : '开始对比'}
                    </Button>
                  </View>
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </View>
      </ScrollView>
    </View>
  );
};

export default IndexPage;