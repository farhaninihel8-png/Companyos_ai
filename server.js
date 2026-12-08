import express from 'express';
import OpenAI from 'openai';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

dotenv.config();
const app = express();
const port = process.env.PORT || 3000;
const __dirname = path.dirname(fileURLToPath(import.meta.url));
app.use(express.json({ limit: '1mb' }));
app.use(express.static(path.join(__dirname, 'public')));
app.get('/', (_req, res) => {
  res.sendFile(path.join(__dirname, 'index.html'));
});
const client = process.env.OPENAI_API_KEY ? new OpenAI({ apiKey: process.env.OPENAI_API_KEY }) : null;
app.post('/api/chat', async (req, res) => {
  try {
    const message = typeof req.body?.message === 'string' ? req.body.message.trim() : '';
    if (!message) return res.status(400).json({ error: 'السؤال فارغ.' });
    if (message.length > 12000) return res.status(413).json({ error: 'السؤال طويل جدًا؛ اختصريه.' });
    if (!client) return res.status(503).json({ error: 'لم يتم إعداد OPENAI_API_KEY في ملف .env.' });
    const response = await client.responses.create({
      model: process.env.OPENAI_MODEL || 'gpt-5.5',
      instructions: 'أنت CompanyOS، مساعد ذكي للشركات. أجب بلغة المستخدم وبشكل واضح وعملي. لا تدّعِ أنك قرأت ملفات أو بيانات غير مرفقة في الطلب. إذا كانت المعلومات ناقصة فاذكر ما تحتاجه. لا تخترع أرقامًا أو حقائق. عند تحليل الأعمال، نظّم الإجابة إلى: فهم المشكلة، التحليل، الإجراءات المقترحة، الأولوية، والمعلومات الناقصة.',
      input: message
    });
    res.json({ reply: response.output_text || 'لم أتمكن من إنشاء إجابة نصية.' });
  } catch (error) {
    console.error('AI request failed:', error?.status || '', error?.message || error);
    res.status(500).json({ error: 'حدث خطأ أثناء طلب المساعد. تحققي من إعدادات API والاتصال ثم حاولي مجددًا.' });
  }
});
app.get('/api/health', (_req, res) => res.json({ ok: true, aiConfigured: Boolean(client) }));
app.listen(port, () => console.log(`CompanyOS running on http://localhost:${port}`));
