import { GoogleGenAI } from "@google/genai";

let aiClient: GoogleGenAI | null = null;

function getAiClient() {
  if (!aiClient) {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      throw new Error('Missing GEMINI_API_KEY environment variable');
    }
    aiClient = new GoogleGenAI({ apiKey });
  }
  return aiClient;
}

export async function getMentorTip(levelTitle: string, ruleTitle: string, ruleContent: string, description: string): Promise<string> {
  try {
    const ai = getAiClient();
    const prompt = `
      你是“芽芽”，一个亲切、耐心的围棋启蒙老师。
      当前关卡：${levelTitle}
      教学重点：${ruleTitle} - ${ruleContent}
      任务描述：${description}

      请为正在学习这一关的小朋友提供一句简短而有启发性的“芽芽小贴士”。
      要求：
      1. 语气亲切、鼓励。
      2. 解释为什么要走这一步，或者提示观察棋盘的技巧。
      3. 长度在30-60字左右。
      4. 直接输出内容，不要包含“好的”、“这是贴士”等前缀。
    `;

    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: prompt,
    });

    return response.text || "加油！仔细观察棋盘，你一定能找到答案的！";
  } catch (error) {
    console.error("Gemini API Error:", error);
    return "芽芽在思考中... 先试着自己挑战一下吧！";
  }
}
