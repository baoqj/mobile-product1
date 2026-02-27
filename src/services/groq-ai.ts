/**
 * Groq AI Service
 * 使用 Groq API 生成视频录制提示词
 */

const GROQ_API_KEY = process.env.GROQ_API_KEY;
const GROQ_API_URL = 'https://api.groq.com/openai/v1/chat/completions';

export interface JobOfferContext {
  jobTitle?: string;
  location?: string;
  workType?: string;
  experienceLevel?: string;
  skills?: string[];
  description?: string;
  keywords?: Record<string, string[]>;
  language?: string; // 'en' | 'fr' | 'es' | 'zh'
}

export interface CandidateProfileContext {
  name?: string;
  title?: string;
  bio?: string;
  skills?: string;
  education?: string;
  experience?: string;
  languages?: string;
  keywords?: Record<string, string[]>;
  language?: string; // 'en' | 'fr' | 'es' | 'zh'
}

export interface CompanyProfileContext {
  companyName?: string;
  companyDescription?: string;
  companyVision?: string;
  companyAddress?: string;
  companyWebsite?: string;
  keywords?: Record<string, string[]>;
  language?: string; // 'en' | 'fr' | 'es' | 'zh'
}

export interface ExtractedJobInfo {
  jobTitle?: string;
  location?: string;
  workType?: string; // 'full-time' | 'part-time' | 'contract' | 'internship'
  experienceLevel?: string; // 'entry' | 'mid' | 'senior' | 'executive'
  skills?: string[];
  benefits?: string[];
  requirements?: string[];
  description?: string;
  salary?: {
    min?: number;
    max?: number;
    currency?: string;
    period?: string; // 'hour' | 'month' | 'year'
  };
  language?: string;
}

/**
 * 为 Recruiter 生成视频录制口播稿
 * @param context 职位相关信息
 * @returns 生成的口播稿
 */
export async function generateRecruiterPrompt(context: JobOfferContext): Promise<string> {
  try {
    // 语言映射
    const languageMap: Record<string, string> = {
      'en': 'English',
      'fr': 'French',
      'es': 'Spanish',
      'zh': 'Chinese',
    };

    const targetLanguage = languageMap[context.language || 'en'] || 'English';

    // 构建关键词信息
    let keywordsInfo = '';
    if (context.keywords) {
      Object.entries(context.keywords).forEach(([category, keywords]) => {
        if (keywords.length > 0) {
          keywordsInfo += `${category}: ${keywords.join(', ')}\n`;
        }
      });
    }

    const systemPrompt = `You are a professional HR consultant helping recruiters create engaging job offer videos.
Generate a natural, conversational video script (speaking script) that the recruiter can read directly while recording.
The script should be:
- Written in ${targetLanguage} language
- 3-5 sentences long
- Natural and conversational (as if speaking to a candidate)
- Engaging and enthusiastic
- Focused on selling the opportunity
- Include specific details from the job information provided

DO NOT include stage directions or instructions. ONLY provide the actual words to speak.`;

    const userPrompt = `Generate a video recording script in ${targetLanguage} for a recruiter posting a job offer.

Job Information:
${context.jobTitle ? `Job Title: ${context.jobTitle}` : ''}
${context.location ? `Location: ${context.location}` : ''}
${context.workType ? `Work Type: ${context.workType}` : ''}
${context.experienceLevel ? `Experience Level: ${context.experienceLevel}` : ''}
${context.skills && context.skills.length > 0 ? `Required Skills: ${context.skills.join(', ')}` : ''}
${context.description ? `Description: ${context.description}` : ''}
${keywordsInfo ? `\nSelected Keywords:\n${keywordsInfo}` : ''}

Generate a natural speaking script in ${targetLanguage} that the recruiter can read directly to the camera. Make it sound natural and conversational.`;

    const response = await fetch(GROQ_API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${GROQ_API_KEY}`,
      },
      body: JSON.stringify({
        model: 'llama-3.3-70b-versatile',
        messages: [
          {
            role: 'system',
            content: systemPrompt,
          },
          {
            role: 'user',
            content: userPrompt,
          },
        ],
        temperature: 0.8,
        max_tokens: 300, // 增加 token 数量以支持更长的口播稿
      }),
    });

    if (!response.ok) {
      const errorData = await response.json();
      console.error('Groq API error:', errorData);
      throw new Error(`Groq API error: ${response.status}`);
    }

    const data = await response.json();
    const generatedPrompt = data.choices[0]?.message?.content?.trim();

    if (!generatedPrompt) {
      throw new Error('No prompt generated');
    }

    return generatedPrompt;
  } catch (error) {
    console.error('Error generating prompt:', error);

    // 根据语言返回默认口播稿
    const language = context.language || 'en';
    const defaultScripts: Record<string, string[]> = {
      'en': [
        "Hi! We're looking for a talented professional to join our team. This is an exciting opportunity to work on innovative projects and grow your career with us. If you're passionate about making an impact, we'd love to hear from you!",
        "Hello! I'm excited to share this amazing opportunity with you. We're building something special here, and we need someone like you to help us achieve our goals. Join us and be part of a dynamic team that values creativity and collaboration!",
        "Hey there! Are you ready for your next career challenge? We're offering a fantastic position with great benefits and growth opportunities. Come work with a team that's passionate about innovation and excellence!",
      ],
      'fr': [
        "Bonjour ! Nous recherchons un professionnel talentueux pour rejoindre notre équipe. C'est une opportunité passionnante de travailler sur des projets innovants et de développer votre carrière avec nous. Si vous êtes passionné par l'impact, nous aimerions vous entendre !",
        "Salut ! Je suis ravi de partager cette opportunité incroyable avec vous. Nous construisons quelque chose de spécial ici, et nous avons besoin de quelqu'un comme vous pour nous aider à atteindre nos objectifs. Rejoignez-nous et faites partie d'une équipe dynamique !",
      ],
      'es': [
        "¡Hola! Estamos buscando un profesional talentoso para unirse a nuestro equipo. Esta es una oportunidad emocionante para trabajar en proyectos innovadores y desarrollar tu carrera con nosotros. ¡Si te apasiona generar impacto, nos encantaría saber de ti!",
        "¡Hola! Estoy emocionado de compartir esta increíble oportunidad contigo. Estamos construyendo algo especial aquí, y necesitamos a alguien como tú para ayudarnos a alcanzar nuestros objetivos. ¡Únete a nosotros y sé parte de un equipo dinámico!",
      ],
      'zh': [
        "你好！我们正在寻找一位有才华的专业人士加入我们的团队。这是一个激动人心的机会，可以参与创新项目并与我们一起发展您的职业生涯。如果您热衷于创造影响力，我们很乐意听到您的声音！",
        "嗨！我很高兴与您分享这个绝佳的机会。我们正在这里打造一些特别的东西，我们需要像您这样的人来帮助我们实现目标。加入我们，成为一个充满活力的团队的一员！",
      ],
    };

    const scripts = defaultScripts[language] || defaultScripts['en'];
    return scripts[Math.floor(Math.random() * scripts.length)];
  }
}

/**
 * 为 Candidate 生成 Bio 简介
 * @param context Candidate 个人信息
 * @returns 生成的 Bio
 */
export async function generateCandidateBio(context: {
  name?: string;
  positionApplied?: string;
  skills?: string[];
  experience?: Array<{ title: string; company: string; description?: string }>;
  education?: Array<{ school: string; degree: string; field?: string }>;
  language?: string;
}): Promise<string> {
  try {
    const languageMap: Record<string, string> = {
      'en': 'English',
      'fr': 'French',
      'es': 'Spanish',
      'zh': 'Chinese',
    };
    const targetLanguage = languageMap[context.language || 'en'] || 'English';

    const skillsText = context.skills?.slice(0, 5).join(', ') || '';
    const experienceText = context.experience?.slice(0, 2).map(e => `${e.title} at ${e.company}`).join('; ') || '';
    const educationText = context.education?.slice(0, 1).map(e => `${e.degree}${e.field ? ` in ${e.field}` : ''} from ${e.school}`).join('; ') || '';

    const systemPrompt = `You are a professional career advisor helping job seekers write compelling bio summaries.
Generate a professional, concise bio (2-3 sentences) that highlights the candidate's strengths and career goals.
The bio should:
- Be written in ${targetLanguage}
- Be professional yet personable
- Highlight key skills and experience
- Mention career goals or position if applicable

Return ONLY the bio text, no explanations or formatting.`;

    const userPrompt = `Generate a professional bio for a job candidate.

Candidate Information:
${context.name ? `Name: ${context.name}` : ''}
${context.positionApplied ? `Target Position: ${context.positionApplied}` : ''}
${skillsText ? `Key Skills: ${skillsText}` : ''}
${experienceText ? `Experience: ${experienceText}` : ''}
${educationText ? `Education: ${educationText}` : ''}

Generate a professional bio in ${targetLanguage}:`;

    const response = await fetch(GROQ_API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${GROQ_API_KEY}`,
      },
      body: JSON.stringify({
        model: 'llama-3.3-70b-versatile',
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt },
        ],
        temperature: 0.7,
        max_tokens: 200,
      }),
    });

    if (!response.ok) {
      const errorData = await response.json();
      console.error('Groq API error:', errorData);
      throw new Error(`Groq API error: ${response.status}`);
    }

    const data = await response.json();
    const generatedBio = data.choices?.[0]?.message?.content || '';
    console.log('[Groq] Generated bio:', generatedBio);

    return generatedBio.trim();
  } catch (error) {
    console.error('Error generating candidate bio:', error);

    // Return a simple fallback bio
    const name = context.name || 'Professional';
    const position = context.positionApplied || 'a suitable position';
    const skills = context.skills?.slice(0, 3).join(', ') || 'varied skills';

    return `${name} is a dedicated professional seeking ${position}. With expertise in ${skills}, they bring valuable experience and a strong commitment to delivering results.`;
  }
}

/**
 * 为 Candidate 生成视频录制口播稿
 * @param context Candidate 个人信息
 * @returns 生成的口播稿
 */
export async function generateCandidatePrompt(context: CandidateProfileContext): Promise<string> {
  try {
    const languageMap: Record<string, string> = {
      'en': 'English',
      'fr': 'French',
      'es': 'Spanish',
      'zh': 'Chinese',
    };

    const targetLanguage = languageMap[context.language || 'en'] || 'English';

    // 构建关键词信息
    let keywordsInfo = '';
    if (context.keywords) {
      Object.entries(context.keywords).forEach(([category, keywords]) => {
        if (keywords.length > 0) {
          keywordsInfo += `${category}: ${keywords.join(', ')}\n`;
        }
      });
    }

    const systemPrompt = `You are a professional career coach helping job seekers create engaging self-introduction videos.
Generate a natural, conversational video script (speaking script) that the candidate can read directly while recording.
The script should be:
- Written in ${targetLanguage} language
- 3-5 sentences long
- Natural and conversational (as if introducing yourself to a potential employer)
- Confident and professional
- Highlight key skills, experience, and what makes them unique
- Include specific details from the candidate information provided

DO NOT include stage directions or instructions. ONLY provide the actual words to speak.`;

    const userPrompt = `Generate a video recording script in ${targetLanguage} for a job candidate introducing themselves.

Candidate Information:
${context.name ? `Name: ${context.name}` : ''}
${context.title ? `Professional Title: ${context.title}` : ''}
${context.bio ? `Bio: ${context.bio}` : ''}
${context.skills ? `Skills: ${context.skills}` : ''}
${context.education ? `Education: ${context.education}` : ''}
${context.experience ? `Experience: ${context.experience}` : ''}
${context.languages ? `Languages: ${context.languages}` : ''}
${keywordsInfo ? `\nSelected Keywords:\n${keywordsInfo}` : ''}

Generate a natural speaking script in ${targetLanguage} that the candidate can read directly to the camera. Make it sound confident, professional, and personable.`;

    const response = await fetch(GROQ_API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${GROQ_API_KEY}`,
      },
      body: JSON.stringify({
        model: 'llama-3.3-70b-versatile',
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt },
        ],
        temperature: 0.8,
        max_tokens: 300,
      }),
    });

    if (!response.ok) {
      const errorData = await response.json();
      console.error('Groq API error:', errorData);
      throw new Error(`Groq API error: ${response.status}`);
    }

    const data = await response.json();
    const generatedPrompt = data.choices[0]?.message?.content?.trim();

    if (!generatedPrompt) {
      throw new Error('No prompt generated');
    }

    return generatedPrompt;
  } catch (error) {
    console.error('Error generating candidate prompt:', error);

    const language = context.language || 'en';
    const defaultScripts: Record<string, string[]> = {
      'en': [
        "Hi, I'm a passionate professional looking for new opportunities to grow and contribute. With my background and skills, I'm confident I can bring value to your team. I'm eager to take on new challenges and make a real impact. Let's connect and explore how we can work together!",
        "Hello! I'm excited to introduce myself. I bring a unique combination of skills and experience that sets me apart. I'm dedicated, creative, and always ready to learn. I believe in doing work that matters, and I'd love the opportunity to contribute to your success!",
      ],
      'fr': [
        "Bonjour, je suis un professionnel passionné à la recherche de nouvelles opportunités pour évoluer et contribuer. Avec mon parcours et mes compétences, je suis confiant de pouvoir apporter de la valeur à votre équipe. Connectons-nous!",
      ],
      'es': [
        "¡Hola! Soy un profesional apasionado buscando nuevas oportunidades para crecer y contribuir. Con mi experiencia y habilidades, estoy seguro de poder aportar valor a su equipo. ¡Conectemos!",
      ],
      'zh': [
        "您好！我是一位充满热情的专业人士，正在寻找新的机会来成长和贡献。凭借我的背景和技能，我相信能为您的团队带来价值。让我们联系并探讨如何合作！",
      ],
    };

    const scripts = defaultScripts[language] || defaultScripts['en'];
    return scripts[Math.floor(Math.random() * scripts.length)];
  }
}

/**
 * 为 Company 生成视频录制口播稿
 * @param context Company 信息
 * @returns 生成的口播稿
 */
export async function generateCompanyPrompt(context: CompanyProfileContext): Promise<string> {
  try {
    const languageMap: Record<string, string> = {
      'en': 'English',
      'fr': 'French',
      'es': 'Spanish',
      'zh': 'Chinese',
    };

    const targetLanguage = languageMap[context.language || 'en'] || 'English';

    let keywordsInfo = '';
    if (context.keywords) {
      Object.entries(context.keywords).forEach(([category, keywords]) => {
        if (keywords.length > 0) {
          keywordsInfo += `${category}: ${keywords.join(', ')}\n`;
        }
      });
    }

    const systemPrompt = `You are a professional corporate communications expert helping companies create engaging introduction videos.
Generate a natural, conversational video script (speaking script) that a company representative can read directly while recording.
The script should be:
- Written in ${targetLanguage} language
- 3-5 sentences long
- Natural and conversational (as if introducing the company to potential candidates)
- Professional yet approachable
- Highlight company culture, vision, and what makes the company a great place to work
- Include specific details from the company information provided

DO NOT include stage directions or instructions. ONLY provide the actual words to speak.`;

    const userPrompt = `Generate a video recording script in ${targetLanguage} for a company introduction video.

Company Information:
${context.companyName ? `Company Name: ${context.companyName}` : ''}
${context.companyDescription ? `Description: ${context.companyDescription}` : ''}
${context.companyVision ? `Vision: ${context.companyVision}` : ''}
${context.companyAddress ? `Location: ${context.companyAddress}` : ''}
${context.companyWebsite ? `Website: ${context.companyWebsite}` : ''}
${keywordsInfo ? `\nSelected Keywords:\n${keywordsInfo}` : ''}

Generate a natural speaking script in ${targetLanguage} that a company representative can read directly to the camera. Make it sound welcoming, professional, and showcase the company culture.`;

    const response = await fetch(GROQ_API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${GROQ_API_KEY}`,
      },
      body: JSON.stringify({
        model: 'llama-3.3-70b-versatile',
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt },
        ],
        temperature: 0.8,
        max_tokens: 300,
      }),
    });

    if (!response.ok) {
      const errorData = await response.json();
      console.error('Groq API error:', errorData);
      throw new Error(`Groq API error: ${response.status}`);
    }

    const data = await response.json();
    const generatedPrompt = data.choices[0]?.message?.content?.trim();

    if (!generatedPrompt) {
      throw new Error('No prompt generated');
    }

    return generatedPrompt;
  } catch (error) {
    console.error('Error generating company prompt:', error);

    const language = context.language || 'en';
    const defaultScripts: Record<string, string[]> = {
      'en': [
        "Welcome! We're excited to tell you about our company. We're a team of passionate individuals dedicated to making a difference. Our culture is built on innovation, collaboration, and growth. Join us and be part of something special!",
        "Hello! At our company, we believe in the power of great people working together. We offer a dynamic environment where you can grow, learn, and make an impact. We're always looking for talented individuals to join our team!",
      ],
      'fr': [
        "Bienvenue! Nous sommes ravis de vous présenter notre entreprise. Nous sommes une équipe de personnes passionnées dédiées à faire la différence. Rejoignez-nous et faites partie de quelque chose de spécial!",
      ],
      'es': [
        "¡Bienvenido! Estamos emocionados de contarle sobre nuestra empresa. Somos un equipo de personas apasionadas dedicadas a marcar la diferencia. ¡Únase a nosotros y sea parte de algo especial!",
      ],
      'zh': [
        "欢迎！我们很高兴向您介绍我们的公司。我们是一个充满热情的团队，致力于创造不同。加入我们，成为特别事物的一部分！",
      ],
    };

    const scripts = defaultScripts[language] || defaultScripts['en'];
    return scripts[Math.floor(Math.random() * scripts.length)];
  }
}

/**
 * 生成多个提示词建议
 * @param context 职位相关信息
 * @param count 生成数量
 * @returns 提示词数组
 */
export async function generateMultiplePrompts(
  context: JobOfferContext,
  count: number = 3
): Promise<string[]> {
  const prompts: string[] = [];
  
  for (let i = 0; i < count; i++) {
    try {
      const prompt = await generateRecruiterPrompt(context);
      prompts.push(prompt);
      
      // 添加延迟避免 API 限流
      if (i < count - 1) {
        await new Promise(resolve => setTimeout(resolve, 500));
      }
    } catch (error) {
      console.error(`Error generating prompt ${i + 1}:`, error);
    }
  }
  
  return prompts;
}

/**
 * Extract structured job information from transcript and user input
 * @param transcript - Transcribed text from video
 * @param userInput - User-filled job information
 * @returns Extracted structured job information
 */
export async function extractJobInfo(
  transcript: string,
  userInput?: Partial<ExtractedJobInfo>
): Promise<ExtractedJobInfo> {
  console.log('🤖 [Groq] Extracting structured job information...');
  console.log(`📝 [Groq] Transcript length: ${transcript.length} characters`);
  console.log(`📋 [Groq] User input:`, userInput);

  const systemPrompt = `You are an AI assistant that extracts structured job information from text.
Extract the following information from the provided text:
- Job title
- Location (city, country)
- Work type (full-time, part-time, contract, internship)
- Experience level (entry, mid, senior, executive)
- Required skills (array of skills)
- Benefits (array of benefits)
- Requirements (array of requirements)
- Job description
- Salary information (if mentioned)
- Language of the job posting

Return the information as a JSON object with the following structure:
{
  "jobTitle": "string",
  "location": "string",
  "workType": "full-time" | "part-time" | "contract" | "internship",
  "experienceLevel": "entry" | "mid" | "senior" | "executive",
  "skills": ["skill1", "skill2"],
  "benefits": ["benefit1", "benefit2"],
  "requirements": ["req1", "req2"],
  "description": "string",
  "salary": {
    "min": number,
    "max": number,
    "currency": "USD" | "CAD" | "EUR",
    "period": "hour" | "month" | "year"
  },
  "language": "en" | "fr" | "es" | "zh"
}

Only include fields that are explicitly mentioned in the text. If a field is not mentioned, omit it from the response.
Return ONLY the JSON object, no additional text.`;

  const userPrompt = `Extract job information from the following text:

${transcript}

${userInput ? `\nUser has already provided some information:\n${JSON.stringify(userInput, null, 2)}` : ''}

Return the extracted information as a JSON object.`;

  try {
    const response = await fetch(GROQ_API_URL, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${GROQ_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'llama-3.3-70b-versatile',
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt },
        ],
        temperature: 0.3, // Lower temperature for more consistent extraction
        max_tokens: 2000,
      }),
    });

    if (!response.ok) {
      const error = await response.text();
      console.error('❌ [Groq] API request failed:', response.status, error);
      throw new Error(`Groq API request failed: ${response.status}`);
    }

    const data = await response.json();
    const content = data.choices[0]?.message?.content;

    if (!content) {
      throw new Error('No content in Groq response');
    }

    console.log('📄 [Groq] Raw response:', content);

    // Parse JSON response - clean up any markdown or non-JSON content
    let jsonMatch = content.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
      throw new Error('No JSON found in response');
    }

    let jsonStr = jsonMatch[0];

    // Clean up common JSON issues from AI responses
    // Remove markdown-style type annotations like "full-time" | "part-time"
    jsonStr = jsonStr.replace(/:\s*"[^"]*"\s*\|\s*"[^"]*"(\s*\|\s*"[^"]*")*/g, ': null');

    // Remove any control characters
    jsonStr = jsonStr.replace(/[\x00-\x1F\x7F]/g, ' ');

    // Try to parse the cleaned JSON
    let extracted: ExtractedJobInfo;
    try {
      extracted = JSON.parse(jsonStr);
    } catch (parseError) {
      console.error('❌ [Groq] JSON parse error, attempting to fix:', parseError);

      // Try more aggressive cleaning - remove all pipe characters within values
      jsonStr = jsonMatch[0].replace(/\|/g, ' or ');
      jsonStr = jsonStr.replace(/[\x00-\x1F\x7F]/g, ' ');

      try {
        extracted = JSON.parse(jsonStr);
      } catch (secondError) {
        console.error('❌ [Groq] Second JSON parse attempt failed:', secondError);
        console.log('📄 [Groq] Problematic JSON string:', jsonStr);
        throw new Error('Failed to parse job info JSON');
      }
    }

    console.log('✅ [Groq] Extracted job info:', extracted);

    return extracted;
  } catch (error) {
    console.error('❌ [Groq] Failed to extract job info:', error);
    throw error;
  }
}

// ============================================================================
// AI Chat Message Generation (for Recruiter-Candidate communication)
// ============================================================================

// Message intent types
export type MessageIntent =
  | 'interview_invitation'
  | 'rejection'
  | 'offer_discussion'
  | 'follow_up'
  | 'request_info'
  | 'encouragement'
  | 'shortlisted'
  | 'hired';

// Tone types
export type MessageTone = 'professional' | 'friendly' | 'formal' | 'brief';

// Context for AI message generation
export interface AIChatMessageContext {
  job: {
    title: string;
    department?: string;
    location?: string;
    salary?: string;
  };
  company: {
    name: string;
  };
  candidate: {
    name: string;
    experienceSummary?: string;
  };
  applicationStatus?: string;
  intent: MessageIntent;
  tone: MessageTone;
  customNote?: string;
  language?: string; // 'en' | 'fr' | 'es' | 'zh'
}

// Response from AI generation
export interface AIChatMessageResponse {
  message: string;
  intent: MessageIntent;
  tone: MessageTone;
}

// Intent display labels (for UI)
export const MESSAGE_INTENT_LABELS: Record<MessageIntent, { en: string; zh: string }> = {
  interview_invitation: { en: 'Interview Invitation', zh: '面试邀请' },
  rejection: { en: 'Rejection Notice', zh: '拒绝通知' },
  offer_discussion: { en: 'Offer Discussion', zh: '录用讨论' },
  follow_up: { en: 'Follow-up Reminder', zh: '跟进提醒' },
  request_info: { en: 'Request Information', zh: '请求信息' },
  encouragement: { en: 'General Encouragement', zh: '一般鼓励' },
  shortlisted: { en: 'Shortlisted Notice', zh: '入围通知' },
  hired: { en: 'Hired Congratulations', zh: '录用祝贺' },
};

// Tone display labels (for UI)
export const MESSAGE_TONE_LABELS: Record<MessageTone, { en: string; zh: string }> = {
  professional: { en: 'Professional', zh: '专业的' },
  friendly: { en: 'Friendly', zh: '友好的' },
  formal: { en: 'Formal', zh: '正式的' },
  brief: { en: 'Brief', zh: '简洁的' },
};

/**
 * Build system prompt for chat message generation
 */
function buildChatSystemPrompt(tone: MessageTone, language: string): string {
  const toneDescriptions: Record<MessageTone, string> = {
    professional: 'professional, polished, and business-appropriate',
    friendly: 'warm, approachable, and conversational while maintaining professionalism',
    formal: 'formal, respectful, and traditional business language',
    brief: 'concise, clear, and to the point while remaining polite',
  };

  const languageMap: Record<string, string> = {
    en: 'English',
    fr: 'French',
    es: 'Spanish',
    zh: 'Chinese',
  };

  const targetLanguage = languageMap[language] || 'English';

  return `You are an expert HR communication assistant helping recruiters write personalized messages to job candidates.

Your messages must:
- Be written in ${targetLanguage}
- Be ${toneDescriptions[tone]}
- Reference the job title and company name naturally
- Be tailored to the candidate's experience level
- Sound human-like and avoid generic or robotic phrasing
- Never expose internal system states or AI terminology
- Respect sensitivity when delivering rejections
- Be 2-4 sentences for most intents, up to 5 sentences for offers

Return ONLY the message text, no explanations or formatting.`;
}

/**
 * Build user prompt based on intent and context
 */
function buildChatUserPrompt(context: AIChatMessageContext): string {
  const intentDescriptions: Record<MessageIntent, string> = {
    interview_invitation: 'invite the candidate to an interview',
    rejection: 'politely inform the candidate they were not selected',
    offer_discussion: 'discuss a job offer with the candidate',
    follow_up: 'follow up with the candidate about their application',
    request_info: 'request additional information from the candidate',
    encouragement: 'encourage the candidate and express interest',
    shortlisted: 'inform the candidate they have been shortlisted',
    hired: 'congratulate the candidate on being hired',
  };

  let prompt = `Generate a ${context.tone} message to ${intentDescriptions[context.intent]}.

Job Information:
- Job Title: ${context.job.title}
- Company: ${context.company.name}`;

  if (context.job.department) {
    prompt += `\n- Department: ${context.job.department}`;
  }
  if (context.job.location) {
    prompt += `\n- Location: ${context.job.location}`;
  }

  prompt += `\n\nCandidate Information:
- Name: ${context.candidate.name}`;

  if (context.candidate.experienceSummary) {
    prompt += `\n- Experience: ${context.candidate.experienceSummary}`;
  }

  if (context.customNote) {
    prompt += `\n\nAdditional Notes from Recruiter: ${context.customNote}`;
  }

  prompt += `\n\nGenerate a personalized message:`;

  return prompt;
}

/**
 * Generate AI-assisted chat message for recruiter
 * Can use local Groq API or backend API
 * @param context - Message generation context
 * @param useBackend - If true, use backend API; if false, use local Groq
 * @returns Generated message
 */
export async function generateChatMessage(
  context: AIChatMessageContext,
  useBackend: boolean = false
): Promise<AIChatMessageResponse> {
  const language = context.language || 'en';

  // If using backend API, delegate to backend
  if (useBackend) {
    // This will be handled by the API service
    throw new Error('Backend API call should be handled by api service');
  }

  // Local Groq API call
  try {
    const systemPrompt = buildChatSystemPrompt(context.tone, language);
    const userPrompt = buildChatUserPrompt(context);

    const response = await fetch(GROQ_API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${GROQ_API_KEY}`,
      },
      body: JSON.stringify({
        model: 'llama-3.3-70b-versatile',
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt },
        ],
        temperature: 0.7,
        max_tokens: 300,
      }),
    });

    if (!response.ok) {
      const errorData = await response.json();
      console.error('Groq API error:', errorData);
      throw new Error(`Groq API error: ${response.status}`);
    }

    const data = await response.json();
    const generatedMessage = data.choices[0]?.message?.content?.trim();

    if (!generatedMessage) {
      throw new Error('No message generated');
    }

    console.log('✅ [Groq] Generated chat message:', generatedMessage.substring(0, 50) + '...');

    return {
      message: generatedMessage,
      intent: context.intent,
      tone: context.tone,
    };
  } catch (error) {
    console.error('❌ [Groq] Failed to generate chat message:', error);

    // Return a fallback message
    const fallbackMessages: Record<MessageIntent, Record<string, string>> = {
      interview_invitation: {
        en: `Hi ${context.candidate.name}, we were impressed by your application for the ${context.job.title} position at ${context.company.name}. We would love to invite you to interview with our team. Please let us know your availability.`,
        zh: `您好 ${context.candidate.name}，我们对您申请 ${context.company.name} ${context.job.title} 职位的表现印象深刻。我们诚邀您参加面试，请告知您的方便时间。`,
      },
      rejection: {
        en: `Dear ${context.candidate.name}, thank you for your interest in the ${context.job.title} position at ${context.company.name}. After careful consideration, we have decided to move forward with other candidates. We wish you the best in your job search.`,
        zh: `尊敬的 ${context.candidate.name}，感谢您对 ${context.company.name} ${context.job.title} 职位的兴趣。经过慎重考虑，我们决定与其他候选人继续推进。祝您求职顺利。`,
      },
      offer_discussion: {
        en: `Hi ${context.candidate.name}, we are excited to let you know that we would like to extend an offer for the ${context.job.title} position at ${context.company.name}. Let's schedule a time to discuss the details.`,
        zh: `您好 ${context.candidate.name}，我们很高兴通知您，${context.company.name} 希望为您提供 ${context.job.title} 职位的录用机会。让我们安排时间详细讨论。`,
      },
      follow_up: {
        en: `Hi ${context.candidate.name}, we wanted to follow up on your application for the ${context.job.title} position at ${context.company.name}. We're still reviewing candidates and will be in touch soon.`,
        zh: `您好 ${context.candidate.name}，关于您申请 ${context.company.name} ${context.job.title} 职位一事，我们正在审核中，稍后会与您联系。`,
      },
      request_info: {
        en: `Hi ${context.candidate.name}, thank you for applying to the ${context.job.title} position at ${context.company.name}. Could you please provide additional information about your experience?`,
        zh: `您好 ${context.candidate.name}，感谢您申请 ${context.company.name} ${context.job.title} 职位。能否请您提供更多关于您经验的信息？`,
      },
      encouragement: {
        en: `Hi ${context.candidate.name}, we're excited about your application for the ${context.job.title} position at ${context.company.name}. Your background looks promising and we look forward to learning more about you.`,
        zh: `您好 ${context.candidate.name}，我们对您申请 ${context.company.name} ${context.job.title} 职位感到很兴奋。您的背景很有潜力，期待更多了解您。`,
      },
      shortlisted: {
        en: `Congratulations ${context.candidate.name}! You have been shortlisted for the ${context.job.title} position at ${context.company.name}. We will be in touch soon regarding next steps.`,
        zh: `恭喜 ${context.candidate.name}！您已入围 ${context.company.name} ${context.job.title} 职位候选名单。我们将尽快联系您安排后续步骤。`,
      },
      hired: {
        en: `Congratulations ${context.candidate.name}! We are thrilled to welcome you to ${context.company.name} as our new ${context.job.title}. We look forward to having you on our team!`,
        zh: `恭喜 ${context.candidate.name}！我们非常高兴欢迎您加入 ${context.company.name} 担任 ${context.job.title}。期待与您共事！`,
      },
    };

    const fallback = fallbackMessages[context.intent]?.[language]
      || fallbackMessages[context.intent]?.['en']
      || 'Thank you for your interest. We will be in touch soon.';

    return {
      message: fallback,
      intent: context.intent,
      tone: context.tone,
    };
  }
}
